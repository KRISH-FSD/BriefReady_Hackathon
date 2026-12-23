import { checkReview, invalidReviewError } from "./aiErrors.ts";
import { verifiedDrafts } from "./drafts.ts";
import type { Item } from "./analysis.ts";
import { questionOptions } from "./questions.ts";
export type Target = { id: number; topic: string; options: string[] };
const reasons = {
  specificity: "More specific",
  dependency: "Clarifies a prerequisite",
  timing: "Clarifies timing",
  criteria: "Defines approval criteria",
};
export type Proposal = {
  evidence?: string;
  target: Target;
  wording: string;
  reason: string;
};

export function targetsFor(rows: Item[]) {
  const targets: Target[] = [];
  for (const row of rows) {
    if (
      row.optional ||
      row.skip ||
      row.status === "Confirmed" ||
      !row.generatedQuestion ||
      row.generatedQuestion !== row.question ||
      row.conflict
    )
      continue;
    const options = questionOptions(row, rows);
    if (
      options[0] !== row.question ||
      options.length < 2 ||
      targets.some((t) => t.options[0] === row.question)
    )
      continue;
    targets.push({ id: row.id, topic: row.label, options });
    if (targets.length === 5) break;
  }
  return targets;
}

export async function refine(
  source: string,
  targets: Target[],
  signal: AbortSignal,
  rows: Item[],
  outgoingText = source,
): Promise<Proposal[]> {
  const runId = crypto.randomUUID();
  const response = await fetch("/api/analyse?engine=questions", {
    method: "POST",
    redirect: "error",
    signal,
    headers: {
      "Content-Type": "application/json",
      "X-BriefReady-Consent": runId,
    },
    body: JSON.stringify({
      version: 1,
      runId,
      sourceId: "request",
      dynamic: true,
      text: outgoingText,
      targets,
    }),
  });
  await checkReview(response, runId);
  const data = await response.json().catch(() => null);
  if (!data || data.version !== 1 || data.runId !== runId || data.ok !== true)
    throw invalidReviewError();
  if ("drafts" in data) {
    try {
      return verifiedDrafts(source, targets, data.drafts, rows);
    } catch {
      throw invalidReviewError();
    }
  }
  if (!Array.isArray(data.picks) || data.picks.length > targets.length)
    throw invalidReviewError();
  const ids = new Set<number>();
  return data.picks.map(
    (p: { id: number; choice: number; reason: keyof typeof reasons }) => {
      const target = targets.find((t) => t.id === p.id);
      if (
        !target ||
        ids.has(p.id) ||
        !Number.isInteger(p.choice) ||
        p.choice < 1 ||
        p.choice >= target.options.length ||
        typeof p.reason !== "string" ||
        !Object.hasOwn(reasons, p.reason)
      )
        throw invalidReviewError();
      ids.add(p.id);
      return {
        target,
        wording: target.options[p.choice],
        reason: reasons[p.reason],
      };
    },
  );
}

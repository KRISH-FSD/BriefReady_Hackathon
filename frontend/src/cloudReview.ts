import { metadataOnly } from "./provider.ts";
import type { Item } from "./analysis.ts";
import { clauses } from "./clauses.ts";
import { eligibleQuote, isBackground } from "./context.ts";
import { verifiedDrafts, applyQuestions } from "./drafts.ts";
import type { Target, Proposal } from "./refine.ts";
import { scopeRole } from "./tasks.ts";

export type Choice =
  | { kind: "task" | "ambiguity"; quote: string }
  | { kind: "question"; proposal: Proposal };

function validSpans(source: string, values: unknown, limit: number) {
  if (!Array.isArray(values) || values.length > limit) throw Error();
  const parts = [...clauses(source)];
  return [...new Set(values)].filter((q): q is string => {
    if (
      typeof q !== "string" ||
      q.length < 2 ||
      q.length > 150 ||
      q !== q.trim() ||
      /[<>\r\n@]|https?:|\b(?:password|token|ignore|system prompt|api key|secret)\b/i.test(
        q,
      )
    )
      return false;
    const start = source.indexOf(q);
    if (
      start < 0 ||
      source.lastIndexOf(q) !== start ||
      /[\p{L}\d_-]$/u.test(source.slice(0, start)) ||
      /^[\p{L}\d_-]/u.test(source.slice(start + q.length))
    )
      return false;
    return parts.some(
      (p) =>
        p.speaker === "client" && p.s.includes(q) && !isBackground.test(p.s),
    );
  });
}

export async function requestReview(
  source: string,
  targets: Target[],
  rows: Item[],
  signal: AbortSignal,
): Promise<Choice[]> {
  const runId = crypto.randomUUID();
  const res = await fetch("/api/analyse?engine=review", {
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
      text: source,
      targets,
    }),
  });
  if (!res.ok) throw Error();
  const data = await res.json();
  if (data?.ok !== true || data.runId !== runId || data.version !== 1)
    throw Error();
  const drafts = verifiedDrafts(source, targets, data.drafts, rows);
  const choices: Choice[] = [];
  const parts = [...clauses(source)];
  const overlaps = (q: string) => {
    const start = source.indexOf(q),
      end = start + q.length;
    return (
      rows.some(
        (r) => r.quote && r.start < end && r.start + r.quote.length > start,
      ) ||
      choices.some(
        (c) =>
          c.kind !== "question" && (c.quote.includes(q) || q.includes(c.quote)),
      )
    );
  };
  for (const quote of validSpans(source, data.ambiguities, 5)) {
    if (
      overlaps(quote) ||
      parts.some(
        (p) =>
          p.s.includes(quote) &&
          /\b(?:no|not|without|exclude|never|ignore)\b/i.test(p.s),
      )
    )
      continue;
    choices.push({ kind: "ambiguity", quote });
  }
  for (const quote of validSpans(source, data.tasks, 10).sort(
    (a, b) => b.length - a.length,
  )) {
    const part = parts.find((p) => p.s.includes(quote))!;
    const start = part.s.indexOf(quote);
    if (
      overlaps(quote) ||
      metadataOnly(quote) ||
      !eligibleQuote(source, quote, rows) ||
      scopeRole(part.s, start, start + quote.length) !== "requested" ||
      /\b(?:estimate|quote|cost|budget|deadline|tomorrow|please)\b/i.test(quote)
    )
      continue;
    choices.push({ kind: "task", quote });
  }
  for (const proposal of drafts) choices.push({ kind: "question", proposal });
  return choices;
}

export function applyReview(source: string, rows: Item[], selected: Choice[]) {
  let updated = applyQuestions(
    rows,
    selected.flatMap((c) => (c.kind === "question" ? [c.proposal] : [])),
  );
  let next = Math.max(-1, ...updated.map((i) => i.id)) + 1;
  for (const choice of selected) {
    if (choice.kind === "question") continue;
    const task = choice.kind === "task",
      quote = choice.quote,
      start = source.indexOf(quote);
    if (task)
      updated = updated.filter((i) => !(i.task && i.status === "Missing"));
    updated.push({
      id: next++,
      method: "model",
      label: task ? "Verified task" : "Ambiguous wording",
      status: task ? "Confirmed" : "Unclear",
      category: task ? "Scope" : "Details",
      quote,
      start,
      speaker: "client",
      evidence: [
        { quote, start, end: start + quote.length, sourceId: "request" },
      ],
      task,
      polarity: "include",
      question: task ? "" : "What exactly do you mean by “" + quote + "”?",
    });
  }
  return updated;
}

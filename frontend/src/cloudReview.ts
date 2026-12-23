import { checkReview, invalidReviewError } from "./aiErrors.ts";
import { metadataOnly } from "./provider.ts";
import type { Item } from "./analysis.ts";
import { clauses } from "./clauses.ts";
import { eligibleQuote, isBackground } from "./context.ts";
import { verifiedDrafts, applyQuestions } from "./drafts.ts";
import type { Target, Proposal } from "./refine.ts";
import { scopeRole } from "./tasks.ts";

export type Choice =
  | { kind: "task" | "ambiguity"; quote: string }
  | { kind: "question"; proposal: Proposal }
  | {
      kind: "conflict";
      first: number;
      second: number;
      quote: string;
      other: string;
    };

// Share only unedited, unique local evidence from the previewed request.
// IDs let Gemini point to existing findings without rewriting their content.
export function reviewInput(
  text: string,
  targets: Target[],
  rows: Item[],
  checkPhrases: boolean,
) {
  const findings = rows
    .filter(
      (r) =>
        r.method === "rules" &&
        r.speaker === "client" &&
        r.status === "Confirmed" &&
        !r.answer &&
        !r.answerEvidence &&
        !r.conflict &&
        !r.optional &&
        r.quote.length >= 2 &&
        r.quote.length <= 150 &&
        r.quote === r.quote.trim() &&
        r.start >= 0 &&
        text.indexOf(r.quote) >= 0 &&
        text.indexOf(r.quote) === text.lastIndexOf(r.quote) &&
        r.evidence?.length === 1 &&
        r.evidence[0].sourceId === "request" &&
        r.evidence[0].quote === r.quote &&
        r.evidence[0].start === r.start,
    )
    .slice(0, 40)
    .map((r) => ({
      id: r.id,
      quote: r.quote,
      role:
        r.polarity === "exclude"
          ? "exclusion"
          : r.task
            ? "task"
            : r.label === "Business objective"
              ? "objective"
              : r.label === "Device support" || r.label === "Constraint"
                ? "constraint"
                : "detail",
    }));
  return { text, targets, findings, checkPhrases };
}

function conflicts(
  input: ReturnType<typeof reviewInput>,
  values: unknown,
): Choice[] {
  if (values === undefined) return [];
  if (!Array.isArray(values) || values.length > 3) throw Error();
  const seen = new Set<number>();
  const result: Choice[] = [];
  for (const pair of values) {
    const a = input.findings.find((r) => r.id === pair?.first);
    const b = input.findings.find((r) => r.id === pair?.second);
    if (!a || !b || a === b || seen.has(a.id) || seen.has(b.id)) continue;
    const i = input.text.indexOf(a.quote),
      j = input.text.indexOf(b.quote);
    if (i < j + b.quote.length && j < i + a.quote.length) continue;
    seen.add(a.id);
    seen.add(b.id);
    result.push({
      kind: "conflict",
      first: a.id,
      second: b.id,
      quote: a.quote,
      other: b.quote,
    });
  }
  return result;
}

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
        p.speaker === "client" &&
        !p.qualification &&
        p.s.includes(q) &&
        !isBackground.test(p.s),
    );
  });
}

export async function requestReview(
  source: string,
  targets: Target[],
  rows: Item[],
  signal: AbortSignal,
  checkPhrases = false,
  outgoingText = source,
): Promise<Choice[]> {
  const input = reviewInput(outgoingText, targets, rows, checkPhrases);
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
      ...input,
    }),
  });
  await checkReview(res, runId);
  const data = await res.json().catch(() => null);
  if (data?.ok !== true || data.runId !== runId || data.version !== 1)
    throw invalidReviewError();
  try {
    const drafts = verifiedDrafts(source, targets, data.drafts, rows);
    const choices: Choice[] = conflicts(input, data.conflicts);
    const parts = [...clauses(source)];
    const overlaps = (q: string) => {
      const start = source.indexOf(q),
        end = start + q.length;
      return (
        rows.some(
          (r) =>
            !r.optional &&
            r.quote &&
            ((r.start <= start && r.start + r.quote.length >= end) ||
              ((r.polarity === "exclude" || !!r.conflict) &&
                r.start < end &&
                r.start + r.quote.length > start)),
        ) ||
        choices.some(
          (c) =>
            c.kind !== "question" &&
            (c.quote.includes(q) || q.includes(c.quote)),
        )
      );
    };
    for (const quote of validSpans(source, data.ambiguities, 12)) {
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
    for (const quote of validSpans(source, data.tasks, 25).sort(
      (a, b) => b.length - a.length,
    )) {
      const part = parts.find((p) => p.s.includes(quote))!;
      const start = part.s.indexOf(quote);
      if (
        overlaps(quote) ||
        metadataOnly(quote) ||
        !eligibleQuote(source, quote, rows) ||
        scopeRole(part.s, start, start + quote.length) !== "requested" ||
        /\b(?:estimate|quote|cost|budget|deadline|tomorrow|please)\b/i.test(
          quote,
        )
      )
        continue;
      choices.push({ kind: "task", quote });
    }
    for (const proposal of drafts) choices.push({ kind: "question", proposal });
    return choices;
  } catch {
    throw invalidReviewError();
  }
}

export function applyReview(source: string, rows: Item[], selected: Choice[]) {
  let updated = applyQuestions(
    rows,
    selected.flatMap((c) => (c.kind === "question" ? [c.proposal] : [])),
  );
  let next = Math.max(-1, ...updated.map((i) => i.id)) + 1;
  for (const choice of selected) {
    if (choice.kind === "question") continue;
    if (choice.kind === "conflict") {
      const pair = conflicts(reviewInput(source, [], updated, false), [
        choice,
      ])[0];
      if (
        pair?.kind !== "conflict" ||
        pair.quote !== choice.quote ||
        pair.other !== choice.other
      )
        continue;
      updated = updated.map((row) => {
        if (row.id !== choice.first && row.id !== choice.second) return row;
        const other = row.id === choice.first ? choice.second : choice.first;
        return {
          ...row,
          status: "Unclear" as const,
          conflict: "review-" + choice.first + "-" + choice.second,
          related: [...new Set([...(row.related ?? []), other])],
          done: false,
          skip: false,
          reason: "Reviewer flagged potentially incompatible instructions.",
          question:
            "How should we reconcile “" +
            choice.quote +
            "” and “" +
            choice.other +
            "”?",
        };
      });
      continue;
    }
    const task = choice.kind === "task",
      quote = choice.quote,
      start = source.indexOf(quote);
    if (
      start < 0 ||
      source.lastIndexOf(quote) !== start ||
      (task && !eligibleQuote(source, quote, updated))
    )
      continue;
    if (task)
      updated = updated.filter(
        (i) =>
          !(i.task && i.status === "Missing") &&
          !(
            i.method === "rules" &&
            i.task &&
            i.status === "Confirmed" &&
            !i.answer &&
            i.quote.length < quote.length &&
            i.start >= start &&
            i.start + i.quote.length <= start + quote.length
          ),
      );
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

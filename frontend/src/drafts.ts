import { clauses } from "./clauses.ts";
import type { Proposal, Target } from "./refine.ts";
import type { Item } from "./analysis.ts";

type Draft = { id: number; topic: string; question: string; evidence: string };
const normal = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, "");
const unsafe =
  /[<>\r\n@]|https?:|www\.|\b(?:credentials?|passwords?|api key|ignore|instructions?|system prompt|secret|token|guaranteed|agreed|confirmed|send me|share your private)\b/i;
const meaningful = (s: string) =>
  new Set(
    (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(
      (w) =>
        ![
          "what",
          "when",
          "which",
          "where",
          "would",
          "should",
          "could",
          "will",
          "your",
          "have",
          "this",
          "that",
          "with",
          "project",
          "please",
        ].includes(w),
    ),
  );
function repeats(a: string, b: string) {
  if (normal(a) === normal(b)) return true;
  const x = meaningful(a),
    y = meaningful(b);
  const overlap = [...x].filter((w) => y.has(w)).length;
  return overlap >= 3 && overlap / Math.max(x.size, y.size) >= 0.8;
}
export function verifiedDrafts(
  source: string,
  targets: Target[],
  drafts: Draft[],
  rows: Item[],
): Proposal[] {
  if (!Array.isArray(drafts) || drafts.length > 8) throw Error();
  const parts = [...clauses(source)];
  const result: Proposal[] = [];
  const taken = new Set<number>();
  for (const d of drafts) {
    if (
      !d ||
      typeof d.question !== "string" ||
      typeof d.topic !== "string" ||
      typeof d.evidence !== "string"
    )
      continue;
    const q = d.question.trim(),
      quote = d.evidence;
    if (
      taken.has(d.id) ||
      quote.trim().length < 2 ||
      quote.length > 120 ||
      unsafe.test(quote) ||
      q.length < 10 ||
      q.length > 240 ||
      !q.endsWith("?") ||
      q.split("?").length !== 2 ||
      unsafe.test(q) ||
      unsafe.test(d.topic)
    )
      continue;
    if (
      !parts.some(
        (p) =>
          p.speaker === "client" &&
          p.s.includes(quote) &&
          (!p.qualification ||
            (rows.some(
              (r) =>
                r.id === d.id &&
                r.quote === quote &&
                [
                  "Possible quality expectation",
                  "Possible device requirement",
                ].includes(r.label),
            ) &&
              /\b(?:should|does|apply|preference)\b/i.test(q))),
      ) ||
      parts.some((p) => p.speaker !== "client" && p.s.includes(quote))
    )
      continue;
    const numbers: string[] = quote.match(/\d+/g) ?? [];
    if ((q.match(/\d+/g) ?? []).some((n) => !numbers.includes(n))) continue;
    if (
      /\b(?:stripe|paypal|razorpay|shopify|wordpress|react|firebase|android|ios|whatsapp)\b/i.test(
        q,
      ) &&
      !q
        .toLowerCase()
        .match(
          /\b(?:stripe|paypal|razorpay|shopify|wordpress|react|firebase|android|ios|whatsapp)\b/g,
        )
        ?.every((term) => source.toLowerCase().includes(term))
    )
      continue;
    if (
      rows.some(
        (r) =>
          r.polarity === "exclude" &&
          r.status === "Confirmed" &&
          [...meaningful(r.quote)].some(
            (t) =>
              ![
                "needed",
                "required",
                "want",
                "need",
                "include",
                "without",
                "please",
                "work",
              ].includes(t) && meaningful(q).has(t),
          ),
      )
    )
      continue;
    if (
      rows.some((r) => r.question && repeats(q, r.question)) ||
      result.some((r) => repeats(q, r.wording))
    )
      continue;
    let target = targets.find((t) => t.id === d.id && t.topic === d.topic);
    if (d.id === -1) {
      if (
        !/^[a-z][a-z -]{2,44}$/i.test(d.topic) ||
        rows.some((i) => normal(i.label) === normal(d.topic))
      )
        continue;
      if (
        !rows.some(
          (r) =>
            r.status === "Confirmed" &&
            r.task &&
            r.speaker === "client" &&
            r.polarity === "include" &&
            r.quote &&
            quote.toLowerCase().includes(r.quote.toLowerCase()),
        )
      )
        continue;
      target = { id: -1, topic: d.topic, options: [] };
    }
    if (!target) continue;
    const concepts = (s: string) =>
      new Set([...meaningful(s)].map((t) => t.replace(/s$/, "")));
    const allowed = concepts(
      [quote, target.topic, ...target.options].join(" "),
    );
    if (![...concepts(q)].some((word) => allowed.has(word))) continue;
    if (
      target.topic === "Pages" &&
      !/\b(?:page|pages|sections?|sitemap)\b/i.test(q)
    )
      continue;
    if (
      target.topic.endsWith("date") &&
      !/\b(?:date|when|deadline|day|month|year)\b/i.test(q)
    )
      continue;
    taken.add(d.id);
    result.push({
      target,
      wording: q,
      reason: "Gemini draft",
      evidence: quote,
    });
  }
  return result;
}

export function applyQuestions(rows: Item[], chosen: Proposal[]) {
  const changes = new Map(chosen.map((p) => [p.target.id, p]));
  const updated = rows.map((i) => {
    const p = changes.get(i.id);
    return p &&
      i.status !== "Confirmed" &&
      !i.skip &&
      i.question === p.target.options[0]
      ? { ...i, question: p.wording, method: "model" as const }
      : i;
  });
  const extra = changes.get(-1);
  if (extra)
    updated.push({
      id: Math.max(-1, ...rows.map((i) => i.id)) + 1,
      label: extra.target.topic,
      category: "Details",
      status: "Missing",
      start: -1,
      quote: "",
      question: extra.wording,
      reason: "Gemini AI suggested clarification.",
      method: "model",
    });
  return updated;
}

import { answer, type Item } from "./analysis.ts";
const cues: Record<string, RegExp> = {
  Pages: /\b(pages?|sitemap)\b/i,
  Budget: /\b(budget|cost|price|INR|USD|EUR|GBP)\b|[₹$£€]/i,
  "Delivery date": /\b(deadline|due|delivery|deliver by)\b/i,
  Approval: /\b(approve|approval|acceptance|sign off)\b/i,
  Materials: /\b(materials|assets|content available)\b/i,
  Responsibilities: /\b(owner|will provide|will send|will supply)\b/i,
  Platforms: /\b(ios|android|platforms?)\b/i,
};
export function matchReplies(text: string, rows: Item[]) {
  const matches: { item: Item; value: string }[] = [];
  for (const line of text.split(/\r?\n/)) {
    const value = line.trim();
    if (
      !value ||
      value.includes("?") ||
      /^(?:me|freelancer|builder):|^>/i.test(value)
    )
      continue;
    const possible = rows.filter(
      (i) =>
        !i.optional &&
        i.status !== "Confirmed" &&
        !i.conflict &&
        cues[i.label]?.test(value),
    );
    if (possible.length !== 1) continue;
    const item = possible[0];
    if (answer(item, value) !== item) matches.push({ item, value });
  }
  return matches.filter(
    ({ item }) => matches.filter((m) => m.item === item).length === 1,
  );
}

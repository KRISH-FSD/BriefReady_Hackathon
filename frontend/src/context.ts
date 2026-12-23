import { scopeRole } from "./tasks.ts";
import type { Item } from "./analysis.ts";
import { clauses } from "./clauses.ts";
import lexicon from "./lexicon.json" with { type: "json" };

const words = (list: string[]) =>
  new RegExp("\\b(?:" + list.join("|") + ")\\b", "i");
export const isBackground = words(lexicon.background);
export const hedged = words(lexicon.hedges);
export const mixedLanguage =
  /\p{Script=Tamil}|\b(?:venum|vendam|vendaam|thevai|pannunga|pannanum)\b/iu;
export const revisionCue =
  /\b(?:actually|scratch that|on second thought|instead|change of plans)\b/i;

// The nearest client clause provides context, never permission to add work.
export function linkContext(source: string, items: Item[]) {
  const positioned = items
    .filter((i) => i.quote)
    .sort((a, b) => a.start - b.start);
  let at = 0,
    previous: Item[] = [];
  for (const { offset, s, speaker } of clauses(source)) {
    const current: Item[] = [];
    while (at < positioned.length && positioned[at].start < offset + s.length)
      current.push(positioned[at++]);
    if (speaker !== "client") {
      previous = [];
      continue;
    }
    const subjects = previous.filter(
      (i) =>
        i.task ||
        i.label === "Context or possible work" ||
        i.label === "Possible scope",
    );
    const reference = current.find((i) => i.label === "Reference");
    if (reference && subjects.length > 1 && /\b(it|that|this)\b/i.test(s)) {
      reference.question =
        "Which earlier requirement does “" + s + "” refer to?";
    }
    if (reference && subjects.length === 1 && /\b(it|that|this)\b/i.test(s)) {
      reference.related = [subjects[0].id];
      reference.question =
        "Does “" +
        s +
        "” refer to “" +
        subjects[0].quote +
        "”? What exactly should be included?";
    }
    // An explicit exclusion followed by a different positive instruction
    // is compatible. Keep actual contradictory pairs open for review.
    const alternative =
      /\binstead$/i.test(s) &&
      /^(?:please )?(?:add|enable|build|include|use|create|implement)\b/i.test(
        s,
      ) &&
      previous.length > 0 &&
      previous.every(
        (i) => i.polarity === "exclude" && i.status === "Confirmed",
      ) &&
      current.some((i) => i.task) &&
      current.every((i) => !i.conflict && i.status === "Confirmed");
    if (revisionCue.test(s) && previous.length && !alternative) {
      const affected = previous.filter(
        (i) =>
          i.task ||
          i.label === "Budget" ||
          i.category === "Deadline" ||
          i.polarity === "exclude",
      );
      const replacements = current.filter(
        (i) =>
          i.task ||
          i.label === "Budget" ||
          i.category === "Deadline" ||
          i.polarity === "exclude" ||
          i.label === "Revision",
      );
      for (const i of [...affected, ...replacements]) {
        if (i.conflict || !affected.length || !replacements.length) continue;
        i.status = "Unclear";
        i.conflict = "revision";
        i.question =
          "The later message says “" +
          s +
          "”. Which instructions should apply?";
        i.related = (affected.includes(i) ? replacements : affected).map(
          (r) => r.id,
        );
      }
    }
    previous = current;
  }
}

export function riskReason(item: Item) {
  if (item.status === "Confirmed") return "";
  if (item.conflict)
    return "These instructions may conflict. Confirm which one applies before committing to the work.";
  if (item.speaker && item.speaker !== "client")
    return "The speaker may be someone other than the client.";
  if (item.label === "Language review")
    return "Mixed-language wording may change the meaning or negate a request.";
  switch (item.category) {
    case "Deadline":
      return "An unclear date can lead to a missed delivery.";
    case "Inputs":
      return "Missing content or assets could delay the start.";
    case "Responsibility":
      return "Unassigned work can block handoff.";
    case "Acceptance":
      return "Without approval criteria, the number of revisions is uncertain.";
    case "Scope":
      return "An unresolved deliverable can change the estimate.";
    default:
      return "This decision can change the work or the estimate.";
  }
}

// Verify both boundaries and context for manually supplied and provider quotes.
export function eligibleQuote(
  source: string,
  quote: string,
  rows: Item[],
  at?: number,
) {
  const start = at ?? source.indexOf(quote);
  if (
    !quote.trim() ||
    start < 0 ||
    source.slice(start, start + quote.length) !== quote ||
    (at === undefined && source.lastIndexOf(quote) !== start)
  )
    return false;
  const end = start + quote.length;
  if (
    /[\p{L}\d_]$/u.test(source.slice(0, start)) ||
    /^[\p{L}\d_]/u.test(source.slice(end))
  )
    return false;
  const part = [...clauses(source)].find(
    (c) => c.offset <= start && c.offset + c.s.length >= end,
  );
  if (
    !part ||
    part.speaker !== "client" ||
    part.question ||
    part.qualification ||
    /\b(?:applicants?|candidates?|bidders?|freelancers?|developers?|contractors?|designers?) (?:must|should|shall|need to)\b/i.test(
      part.s,
    ) ||
    scopeRole(part.s, start - part.offset, end - part.offset) === "context" ||
    mixedLanguage.test(part.s) ||
    isBackground.test(part.s) ||
    hedged.test(part.s) ||
    revisionCue.test(part.s)
  )
    return false;
  if (
    /\b(dont|doesnt|wont|cant|shouldnt|mustnt|no|not|never|without|avoid|remove|exclude|skip|except|unless|if|later|might|optional|or|may|ignore)\b|n['’]t\b/i.test(
      part.s,
    )
  )
    return false;
  const obligation = part.s.match(
    /^(?:[\w-]+ ){1,4}(?:must|should|shall) be able to ([\w-]+(?: [\w-]+){1,8})$/i,
  );
  if (obligation && quote !== part.s && quote !== obligation[1]) return false;
  return !rows.some((i) =>
    (i.evidence?.length ? i.evidence : [i]).some(
      (e) =>
        e.start < end &&
        e.start + e.quote.length > start &&
        !(
          i.method === "rules" &&
          i.task &&
          i.status === "Confirmed" &&
          !i.answer &&
          start <= e.start &&
          end >= e.start + e.quote.length &&
          quote.length > e.quote.length
        ) &&
        (i.task ||
          ["Fields", "Field", "Business objective", "Device support"].includes(
            i.label,
          ) ||
          i.polarity === "exclude" ||
          i.status === "Unclear" ||
          i.category === "Inputs"),
    ),
  );
}

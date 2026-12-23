import { vagueTerms } from "./clauses.ts";
import { hedged, isBackground } from "./context.ts";
import { negative, modality, type Add } from "./predicates.ts";

// A goal describes why work is commissioned. It does not authorize a new feature.
const goalCue =
  /\b(?:main |business |primary |single |overall |key |project )?(?:goal|objective|purpose|aim)(?: (?:of|for) (?:this |the |our )?(?:[\w-]+ ){1,5})?\s*(?:is |:\s*)(?:to )?(.+)/i;
const purpose =
  /\b(?:to (?:facilitate|encourage|attract|boost|improve|reduce|increase|promote|generate|drive|convert|grow|streamline)|in order to|so that (?:visitors|users|customers|clients|people|we) can) [^,;]+/i;
const standalone =
  /^(?:["“]?(?:(?:our|my|the|its|this) )?(?:(?:main|business|primary|single|overall|key|project) )?(?:goal|objective|purpose|aim))\b/i;
const product =
  /\b(?:web(?:site)?s?|sites?|pages?|layouts?|interfaces?|designs?|screens?|apps?|applications?|portals?|forms?|navigation|platforms?|dashboards?|products?|systems?|software|tools?|workflows?|UI|UX|content|performance)\b/i;
const device =
  /\b(?:(?:mobile|fully)[- ])?(?:responsiv(?:e|eness)|mobile[- ]friendly|mobile[- ]first|cross[- ]browser)\b/gi;
const rejected =
  /\b(?:not|never|without|unless|instead|except|exclude|avoid|no|dont|doesnt|wont|mustnt|shouldnt|cant)\b|n['’]t\b/i;

export function readIntent(
  s: string,
  offset: number,
  qualification: boolean,
  add: Add,
  covered: number[],
) {
  if (
    negative.test(s) ||
    rejected.test(s) ||
    hedged.test(s) ||
    isBackground.test(s) ||
    modality.test(s)
  )
    return false;
  if (qualification && !product.test(s)) return false;
  const goal = goalCue.exec(s);
  const outcome = goal?.[1]?.split(/,\s*(?:so|and|but)\b/i)[0]?.trim();
  const linked = !goal && product.test(s) ? purpose.exec(s) : null;
  if (!qualification && goal && outcome) {
    const unknown =
      /^(?:unknown|undecided|tbd|unclear|unspecified|pending|(?:to )?be (?:decided|defined|determined|confirmed))\b/i.test(
        outcome,
      );
    add(
      "Details",
      "Business objective",
      outcome,
      offset + s.indexOf(outcome, goal.index + goal[0].length - goal[1].length),
      unknown ? "What result should the finished work achieve?" : "",
    );
  } else if (!qualification && linked) {
    add("Details", "Business objective", linked[0], offset + linked.index);
  }

  // Run before any structural parser consumes the clause, including list items.
  for (const hit of s.matchAll(vagueTerms)) {
    if (
      covered.includes(hit.index) ||
      /^\p{Lu}[\p{L}-]+ \p{Lu}[\p{L}-]+ \p{Lu}/u.test(s.slice(hit.index))
    )
      continue;
    if (
      qualification &&
      !/\b(?:user[- ]friendly|intuitive|visually appealing|accessible|secure|scalable|reliable|easy to use|performant|seamless|lightweight|seo friendly)\b/i.test(
        hit[0],
      ) &&
      !/\b(?:design|interface|layout|page|website|app|screen|form)s?\b/i.test(
        s.slice(hit.index + hit[0].length, hit.index + hit[0].length + 32),
      )
    )
      continue;
    add(
      "Details",
      qualification ? "Possible quality expectation" : "Design or quality",
      hit[0],
      offset + hit.index,
      qualification
        ? "Is “" +
            hit[0] +
            "” also a requirement for this project, and how should we check it?"
        : "What would “" + hit[0] + "” look like? Can you share an example?",
    );
  }
  for (const hit of s.matchAll(device)) {
    if (!product.test(s) && !/^(?:mobile|fully|responsive|cross)/i.test(s))
      continue;
    if (
      /\b(?:team|developer|designer|applicant|freelancer|support|communication)\b/i.test(
        s.slice(hit.index + hit[0].length, hit.index + hit[0].length + 18),
      )
    )
      continue;
    if (qualification)
      add(
        "Details",
        "Possible device requirement",
        hit[0],
        offset + hit.index,
        "Does “" +
          hit[0] +
          "” apply to this project, and which devices should we test?",
      );
    else if (
      /\b(?:need|want|require|build|design|create|develop|ensure|should|must|shall|has to|needs to|make|deliver|implement|provide|looking for)\b/i.test(
        s,
      ) ||
      hit[0].length === s.length
    )
      add("Details", "Device support", hit[0], offset + hit.index);
    else
      add(
        "Details",
        "Device support",
        hit[0],
        offset + hit.index,
        "Which devices or screen sizes should we support?",
      );
  }
  if (s.replace(device, "").trim() === "") return true;
  // Do not turn a quality-only sentence about a known product into another task.
  const attribute =
    /^(?:(?:the|this|our|your) )?(?:[\w-]+ ){0,3}(?:page|site|website|form|layout|interface|design|app|application|dashboard|portal|system|navigation|screen) (?:must|should|shall|needs? to|has to) (?:be|look|feel) (.+)$/i.exec(
      s,
    );
  if (attribute) {
    const words = attribute[1]
      .replace(vagueTerms, "")
      .replace(device, "")
      .replace(/\b(?:and|very|fully|both|also)\b|[,\s]/gi, "");
    if (!words) return true;
  }
  return (
    !!outcome &&
    standalone.test(s) &&
    !/\b(?:must|shall|should|we need|i need|please)\b/i.test(s)
  );
}

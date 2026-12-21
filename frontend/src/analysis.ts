import {
  isBackground,
  hedged,
  mixedLanguage,
  revisionCue,
  linkContext,
} from "./context.ts";
import { checkConflicts, consolidate } from "./decisions.ts";
import { clauses, vagueTerms, type Speaker } from "./clauses.ts";
export type Status = "Confirmed" | "Unclear" | "Missing";
export type Item = {
  id: number;
  key?: string;
  polarity?: "include" | "exclude";
  reason?: string;
  speaker?: "client" | "reviewer" | "unknown";
  method?: "rules" | "spacy" | "model" | "reviewer";
  rule?: string;
  conflict?: string;
  related?: number[];
  evidence?: { sourceId: string; start: number; end: number; quote: string }[];
  optional?: boolean;
  category: string;
  label: string;
  quote: string;
  start: number;
  status: Status;
  question: string;
  answer?: string;
  answerEvidence?: {
    sourceId: string;
    quote: string;
    start: number;
    end: number;
  };
  task?: boolean;
  done?: boolean;
  skip?: boolean;
};
export const categories = [
  "Scope",
  "Details",
  "Inputs",
  "Responsibility",
  "Deadline",
  "Acceptance",
];
export function analyse(text: string) {
  const items: Item[] = [];
  let owner: Speaker = "client";
  const occurrences = new Map<string, number>();
  function add(
    category: string,
    label: string,
    quote = "",
    start = -1,
    question = "",
    task = false,
  ) {
    const identity = JSON.stringify([category, label, quote.toLowerCase()]);
    const order = occurrences.get(identity) ?? 0;
    occurrences.set(identity, order + 1);
    if (quote && text.slice(start, start + quote.length) !== quote)
      throw Error("Invalid evidence");
    items.push({
      key: identity + ":" + order,
      polarity: label === "Exclusion" ? "exclude" : "include",
      reason: question || undefined,
      speaker: quote ? owner : undefined,
      method: "rules",
      rule: label,
      evidence: quote
        ? [{ sourceId: "request", quote, start, end: start + quote.length }]
        : [],
      id: items.length,
      category,
      label,
      quote,
      start,
      status: !quote ? "Missing" : question ? "Unclear" : "Confirmed",
      question,
      task,
    });
  }
  for (const { s, offset, speaker, question } of clauses(text)) {
    owner = speaker;
    if (owner !== "client") {
      add(
        "Details",
        "Speaker",
        s,
        offset,
        "Did the client confirm this statement?",
      );
      continue;
    }
    if (mixedLanguage.test(s)) {
      add(
        "Details",
        "Language review",
        s,
        offset,
        "Can you confirm the intended meaning of this wording in English?",
      );
      continue;
    }
    if (/\b(?:scratch that|on second thought|change of plans)\b/i.test(s)) {
      add(
        "Details",
        "Revision",
        s,
        offset,
        "Which earlier instruction should change?",
      );
      continue;
    }
    if (
      question &&
      !/\b(?:can|could|would) (?:you|u) (?:please |pls )?(?:add|build|create|include|provide|design|make)\b/i.test(
        s,
      )
    ) {
      add(
        "Details",
        "Possible request",
        s,
        offset,
        "Should this be part of the agreed scope?",
      );
      continue;
    }
    if (
      /\b(?:unlimited revisions?|as many (?:changes|revisions) as|whenever needed|anything else|ongoing changes|just like)\b/i.test(
        s,
      )
    ) {
      add(
        "Details",
        "Scope limits",
        s,
        offset,
        "What limits or acceptance criteria should apply to this work?",
      );
    }
    if (
      isBackground.test(s) ||
      /\b(?:our competitor|the old|we have|we use|we run|we own|we currently|our current|already|previously|used to|for reference|for example|we might|we may|would consider|nice to have)\b/i.test(
        s,
      )
    ) {
      add(
        "Details",
        "Context or possible work",
        s,
        offset,
        "Which parts of this are new work for this project?",
      );
      continue;
    }
    const conditional =
      /\b(?:if|unless|provided that|assuming|as long as|depending on|only if|subject to|if possible|once)\b/i.test(
        s,
      );
    if (
      /^(?:send|show|notify|display|redirect|disable|enable)\b.+\b(?:if|when)\b/i.test(
        s,
      ) &&
      !/\b(?:possible|budget|time allows)\b/i.test(s)
    ) {
      add("Scope", "Feature", s, offset, "", true);
      continue;
    }
    const hesitant =
      /\b(?:maybe|might|possibly|optional|either|could consider|thinking about|not sure|tbd|perhaps|phase 2|eventually|later(?! than)|probably|would like to consider)\b/i.test(
        s,
      );
    const uncertain = conditional || hesitant || hedged.test(s);
    if (
      /\b(?:don['’]t|do not|doesn['’]t) have\b.*\b(?:content|domain|logo|copy|photos)\b/i.test(
        s,
      )
    ) {
      add(
        "Responsibility",
        "Missing asset",
        s,
        offset,
        "Who should create or obtain this asset?",
      );
      continue;
    }
    const neutral = s.replace(
      /\b(?:no problem|no worries|not only|don['’]t forget to|why don['’]t we|can['’]t wait|no later than|no more than|no rush|not sure|not looking to break the bank)\b/gi,
      "",
    );
    const negative =
      /\b(?:no|not|never|without|except|exclude|excluding|avoid|skip|remove|drop|leave out|instead of|rather than)\b|n['’]t\b/i.test(
        neutral,
      );
    if (negative) {
      const mixed =
        uncertain ||
        /\b(?:instead of|rather than|not decided|no idea|no preference|not yet sure)\b/i.test(
          s,
        );
      add(
        "Scope",
        mixed ? "Scope boundary" : "Exclusion",
        s,
        offset,
        mixed ? "Which parts are in scope?" : "",
      );
      continue;
    }
    const money =
      /[$₹€£]\s*\d|\b(?:rs\.?|inr|usd|eur|gbp|budget|lakhs?|crores?)\b/i.test(
        s,
      );
    const vagueMoney =
      /affordable|cheap|tight budget|break the bank|not too expensive|budget-friendly/i.test(
        s,
      );
    if (money || vagueMoney) {
      const clear =
        !uncertain &&
        !vagueMoney &&
        !/\b(?:around|about|roughly|approx\w*)\b/i.test(s) &&
        /[$₹€£]|\b(?:rs|inr|usd|eur|gbp)\b/i.test(s) &&
        /\d/.test(s);
      add(
        "Details",
        "Budget",
        s,
        offset,
        clear ? "" : "What amount and currency should we plan for?",
      );
    }
    for (const date of s.matchAll(
      /\b(?:no rush|before diwali|\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?: \d{4})?|asap|a\.s\.a\.p|soon|today|tonight|eod|immediately|shortly|(?:mon|tues|wednes|thurs|fri|satur|sun)day|quickly|urgent(?:ly)?|tomorrow|next (?:week|month|\w+day)|(?:by |before |within |in )?\d+ (?:days?|weeks?|months?)|\d{4}-\d\d-\d\d|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:by )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}(?:st|nd|rd|th)?(?:,? \d{4})?)\b/gi,
    )) {
      const d = date[0];
      const milestone = [
        ...s
          .slice(0, date.index)
          .matchAll(
            /\b(launch|draft|prototype|design|beta|final delivery|release)\b/gi,
          ),
      ]
        .at(-1)?.[0]
        ?.toLowerCase();
      const explicit =
        /^\d{1,2} [a-z]+ \d{4}$/i.test(d) ||
        /^\d{4}-\d\d-\d\d$|[a-z] \d{1,2},? \d{4}$/i.test(d);
      const parsed = new Date(
        d.replace(/^by /i, "") + (/^\d{4}-/.test(d) ? "T00:00Z" : " 00:00 UTC"),
      );
      const day = Number(
        d.match(/^(\d{1,2}) [a-z]/i)?.[1] ??
          d
            .match(/^\d{4}-\d\d-(\d\d)|(\d{1,2}),? \d{4}$/)
            ?.slice(1)
            .find(Boolean),
      );
      const valid = explicit && parsed.getUTCDate() === day;
      add(
        "Deadline",
        milestone
          ? milestone[0].toUpperCase() + milestone.slice(1) + " date"
          : "Delivery date",
        d,
        offset + date.index,
        valid && !uncertain
          ? ""
          : "What exact delivery date, including the year, do you have in mind?",
      );
    }

    if (
      uncertain ||
      (/\b(?:or|and\/or)\b/i.test(s) && !/\b(?:visa|mastercard)\b/i.test(s))
    ) {
      if (!money || conditional || /\b(?:add|need|want)\b/i.test(s))
        add(
          "Details",
          conditional ? "Conditional work" : "Possible scope",
          s,
          offset,
          "Is this included in the current scope?",
        );
      continue;
    }
    if (
      /\b(?:like |similar to |same thing|last time|as discussed|as before|add (?:it|this|that)|do that|include (?:this|it|that)|build it|usual|works well|looks good|bug free|perfect)\b/i.test(
        s,
      )
    ) {
      add(
        "Details",
        "Reference",
        s,
        offset,
        "Which specific features or acceptance criteria do you mean?",
      );
      continue;
    }
    if (
      /\b(?:provide|supply|send|write|share|handle|prepare)\b/i.test(s) &&
      /\b(?:logo|copy|content|images|assets|photos|text|graphics|domain)\b/i.test(
        s,
      )
    ) {
      add("Inputs", "Content", s, offset);
      add(
        "Responsibility",
        "Content provider",
        s,
        offset,
        /^(we|i|the client|client|you)\b/i.test(s)
          ? ""
          : "Who will supply the content?",
      );
      continue;
    }
    if (/^pages?:/i.test(s)) {
      for (const match of s.matchAll(/[^,:]+/g)) {
        const page = match[0].replace(/\betc\b.*$/i, "").trim();
        if (match.index && page)
          add(
            "Details",
            "Page",
            page,
            offset + match.index + match[0].indexOf(page),
          );
      }
      if (/\betc\b/i.test(s))
        add(
          "Details",
          "Page list",
          s,
          offset,
          "What is the complete list of pages?",
        );
      continue;
    }
    if (
      /\b(?:no more than|at least|up to|roughly|around|about)?\s*(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten) pages?\b/i.test(
        s,
      )
    ) {
      add(
        "Details",
        "Page count",
        s,
        offset,
        /\b(?:around|roughly|about)\b/i.test(s)
          ? "How many pages are required?"
          : "",
      );
    }
    if (/\b(?:visa|mastercard)\b/i.test(s))
      add("Scope", "Feature", s, offset, "", true);
    if (/\bstatic (?:website|site)\b/i.test(s))
      add("Details", "Constraint", s, offset);
    const work = s.matchAll(
      /\b(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[ -]page\s+)?(?:e-?commerce |portfolio |business |mobile |web |landing |booking |brand |online |marketing )?(?:about us page|website|site|app(?:lication)?|store|logo|dashboard|portal|platform|page|identity|brochure|flyer|blog|shop|chatbot|video|poster|API|newsletter|web app)\b(?: redesign)?/gi,
    );
    const occupied = new Set<number>();
    for (const hit of work) {
      for (let j = hit.index; j < hit.index + hit[0].length; j++)
        occupied.add(j);
      const prefix = s.slice(0, hit.index);
      if (
        /\b(?:our|the|your|my) $/i.test(prefix) &&
        /\b(?:on|from|for|in|to) (?:our|the|your|my) $/i.test(prefix)
      )
        continue;
      const redesign =
        /redesign/i.test(hit[0]) ||
        /redesign (?:our |the |my |a )?$/i.test(prefix);
      add(
        "Scope",
        redesign ? "Redesign" : "Deliverable",
        hit[0],
        offset + hit.index,
        "",
        true,
      );
    }
    for (const feature of s.matchAll(
      /\b(?:admin panel|live booking|paid orders|user profiles?|my orders|customer accounts?|saas|automation|ui\/ux|prototype|gallery|mobile responsive|live chat|SMS alerts|(?:online |card )?payments?(?: integration| gateway)?|(?:csv|pdf|excel|data) exports?|password (?:reset|recovery)|offline (?:access|mode)|(?:weekly|daily|monthly) reports?|appointment scheduling|two-factor authentication|email notifications?|file uploads?|social login|product filters?|multi-factor authentication|inventory management|order history|contact form|user login|login|registration|shopping cart|checkout|push notifications|pickup (?:time )?slots?|search|order tracking|dark mode|social media kit|style guide|bookings?|reservations?|online orders?|SEO)\b/gi,
    )) {
      if (occupied.has(feature.index)) continue;
      add("Scope", "Feature", feature[0], offset + feature.index, "", true);
    }
    for (const vague of s.matchAll(vagueTerms)) {
      add(
        "Details",
        "Design or quality",
        vague[0],
        offset + vague.index,
        "What would “" + vague[0] + "” look like? Can you share an example?",
      );
    }
    if (/must use|built (?:in|with)|using /i.test(s))
      add("Details", "Constraint", s, offset);
    if (
      /signed off|approved when|complete when|done when|acceptance criteria/i.test(
        s,
      )
    )
      add("Acceptance", "Approval", s, offset);
  }
  checkConflicts(items);
  linkContext(text, items);
  if (!items.some((i) => i.task))
    add("Scope", "Deliverable", "", -1, "What should we deliver?", true);
  const site = items.find(
    (i) => i.task && /\b(?:website|site)\b/i.test(i.quote),
  );
  if (
    site &&
    !items.some((i) => i.label === "Feature") &&
    !/[- ]page\b/i.test(site.quote)
  )
    add(
      "Details",
      "Functionality",
      "",
      -1,
      "What should visitors be able to do on the site?",
    );
  if (site && !/\b(home|about)\b/i.test(text))
    add("Details", "Pages", "", -1, "Which pages should the site include?");
  if (!items.some((i) => i.category === "Details"))
    add(
      "Details",
      "Requirements",
      "",
      -1,
      "Which features or formats are essential?",
    );
  for (const [category, label, question] of [
    ["Deadline", "Delivery date", "When do you need the finished work?"],
    ["Inputs", "Materials", "What content or assets are available?"],
    ["Responsibility", "Responsibilities", "Who will supply the materials?"],
    [
      "Acceptance",
      "Approval",
      "What will you check before approving the work?",
    ],
  ]) {
    if (!items.some((i) => i.category === category))
      add(category, label, "", -1, question);
  }

  if (
    ((site && !/[- ]page\b/i.test(site.quote)) ||
      /break the bank|affordable|cheap/i.test(text)) &&
    !items.some((i) => i.label === "Budget" && i.status === "Confirmed")
  ) {
    add(
      "Details",
      "Budget",
      "",
      -1,
      "Is there a target budget or spending limit?",
    );
    items[items.length - 1].optional = true;
  }
  const result = consolidate(items);
  for (const i of result) {
    if (i.status === "Missing" && !i.reason) i.reason = i.question;
  }
  return result;
}
export function resolved(items: Item[]) {
  return categories.filter(
    (c) =>
      items.some((i) => !i.optional && i.category === c) &&
      items.every(
        (i) => i.optional || i.category !== c || i.status === "Confirmed",
      ) &&
      (c !== "Scope" || items.some((i) => i.task && i.status === "Confirmed")),
  );
}
export function answer(item: Item, value: string): Item {
  if (
    !value.trim() ||
    /^(unsure|still deciding|tbd|maybe|unknown|not sure|to be confirmed)\b/i.test(
      value.trim(),
    )
  )
    return item;
  const quote = value.trim();
  if (
    mixedLanguage.test(quote) ||
    hedged.test(quote) ||
    revisionCue.test(quote)
  )
    return item;
  if (
    /\b(?:soon|maybe|later|tbd|probably|asap|not sure|still deciding|depends|if possible|not decided)\b/i.test(
      quote,
    )
  )
    return item;
  if (item.category === "Deadline") {
    const candidate =
      /^\d{4}$/.test(quote) && item.quote ? item.quote + " " + quote : quote;
    const dates = analyse(candidate).filter((i) => i.category === "Deadline");
    if (dates.length !== 1 || dates[0].status !== "Confirmed") return item;
  }
  if (
    item.label === "Budget" &&
    (!/\d/.test(quote) ||
      !/(?:₹|\$|€|£|\b(?:USD|EUR|INR|Rs|GBP)\b)/i.test(quote))
  )
    return item;
  const answerEvidence = {
    sourceId: "answer-" + item.id,
    quote,
    start: 0,
    end: quote.length,
  };
  if (
    item.task &&
    /^(no\b|exclude\b|do not\b|don[’\x27]t\b)/i.test(value.trim())
  )
    return {
      ...item,
      status: "Confirmed",
      label: "Exclusion",
      polarity: "exclude",
      answerEvidence,
      task: false,
      answer: value.trim(),
    };
  return { ...item, status: "Confirmed", answerEvidence, answer: quote };
}

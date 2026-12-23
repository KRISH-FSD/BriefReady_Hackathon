import { readSection, readProse } from "./sections.ts";
import { readExtended, refineWork } from "./workUnits.ts";
import { readRequirement, alternativeQuestion } from "./meaning.ts";
import { bulletScope } from "./scopeLists.ts";
import { decisionGaps, connectRequirements } from "./requirementLinks.ts";
import { qualityIssues } from "./quality.ts";
import { personalise } from "./questions.ts";
import { taskMentions } from "./tasks.ts";
import {
  isBackground,
  hedged,
  mixedLanguage,
  revisionCue,
  linkContext,
} from "./context.ts";
import { checkConflicts, consolidate } from "./decisions.ts";
import { readIntent } from "./intent.ts";
import { clauses, type Speaker } from "./clauses.ts";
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
  generatedQuestion?: string;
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
  const retail: string[] = [];
  const clientClauses: string[] = [];
  const designFormats = /\b(?:svg|png|pdf|eps|psd|figma|file formats?)\b/i;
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
  for (const { s, offset, speaker, question, qualification } of clauses(text)) {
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
    if (qualification) {
      if (!question && !mixedLanguage.test(s))
        readIntent(s, offset, true, add, []);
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
      !/\b(?:can|could|would) (?:you|u) (?:(?:please|pls|also|kindly) ){0,2}(?:add|build|create|include|provide|design|make|set up|develop|implement|enable|integrate)\b/i.test(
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
    if (!question) clientClauses.push(s);
    // Structural extractors may consume a whole clause. Check quality independently.
    const issues =
      !question && !isBackground.test(s) && !hedged.test(s)
        ? [...qualityIssues(s)]
        : [];
    for (const issue of issues)
      add(
        "Details",
        issue.label,
        issue.quote,
        offset + issue.index,
        issue.question,
      );
    if (
      !question &&
      readIntent(
        s,
        offset,
        false,
        add,
        issues.map((i) => i.index),
      )
    )
      continue;
    // Keep informal negation out of all affirmative fast paths.
    if (/\b(?:dont|doesnt|wont|cant|shouldnt|mustnt)\b/i.test(s)) {
      const clear =
        /^(?:(?:i|we) )?dont (?:need|want|include|add|build|provide|use|require) /i.test(
          s,
        ) &&
        !/\b(?:if|or|unless|yet|maybe|later|except|and|not|without)\b/i.test(s);
      add(
        "Scope",
        clear ? "Exclusion" : "Scope boundary",
        s,
        offset,
        clear ? "" : "Which parts of this request should we leave out?",
      );
      continue;
    }
    if (
      !question &&
      (readSection(s, offset, text, add) ||
        (!/[\u2022*-]\s*$/.test(text.slice(0, offset)) &&
          readProse(s, offset, add)) ||
        readExtended(s, offset, text, items, add) ||
        bulletScope(s, offset, text, add) ||
        readRequirement(s, offset, items, add))
    ) {
      if (/\b(?:products?|product catalog(?:ue)?)\b/i.test(s)) retail.push(s);
      continue;
    }
    // A current destination does not cancel an explicit change to it.
    const context = s.replace(
      /\b(to|in|on|for|into)\s+(?:our |my |the )?(?:existing|current|old)\s+(?=\w)/gi,
      "$1 ",
    );
    if (
      (isBackground.test(context) &&
        !/^redesign (?:our |the |my )?existing /i.test(context)) ||
      /\b(?:we might|we may|would consider|nice to have)\b/i.test(s)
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
      const exclusion = s.match(/\((no |without )[^()]+\)$/i);
      if (
        exclusion &&
        !uncertain &&
        /\b(?:must|should|are to|is to)\b/i.test(s) &&
        !/\b(?:not|never|without|no|except|exclude)\b/i.test(
          s.slice(0, exclusion.index),
        )
      ) {
        add("Scope", "Exclusion", exclusion[0], offset + exclusion.index!);
        add(
          "Scope",
          "Feature",
          s.slice(0, exclusion.index).trimEnd(),
          offset,
          "",
          true,
        );
        continue;
      }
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
      /[$₹€£]\s*\d|\b(?:rs\.?|inr|usd|eur|gbp|budget(?! [a-z-]+(?:ing|tion|ment|ics|ers?)\b)|lakhs?|crores?)\b/i.test(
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
      if (
        /^(?:quickly|immediately)$/i.test(d) &&
        /\b(?:load|render|open|respond|sync|refresh|run|work|process)\s*$/i.test(
          s.slice(0, date.index),
        )
      ) {
        add(
          "Acceptance",
          "Performance target",
          d,
          offset + date.index,
          "What response time should we test for?",
        );
        continue;
      }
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

    if (!uncertain && /\bor\b/i.test(s)) {
      const choice = alternativeQuestion(s);
      if (choice) {
        add("Details", "Alternative", s, offset, choice);
        continue;
      }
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
      /\b(?:(?<!would |[\x27’]d )like |similar to |same thing|last time|as discussed|as before|add (?:it|this|that)|do that|include (?:this|it|that)|build it|usual|works well|looks good|bug free|perfect)\b/i.test(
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
    if (
      designFormats.test(s) &&
      /\b(?:deliver|format|export|in|as|files?)\b/i.test(s)
    ) {
      add("Details", "File format", s, offset);
    }
    // Match aliases without rewriting the source or changing any evidence offsets.
    if (
      /\b(?:e[- ]?comm?er[cs]e|ecommers|online store|online shop|product catalog(?:ue)?|products?)\b/i.test(
        s,
      )
    )
      retail.push(s);
    const images = s.match(
      /\b(?:images|photos|pictures) of (?:the |our )?products\b|\bproduct (?:photos|pictures|images)\b/i,
    );
    if (images)
      add("Inputs", "Product images", images[0], offset + images.index!);
    const inventory = s.match(
      /\b(?:up\s*to |around |about )?\d[\d,]* (?:products|items|SKUs)\b/i,
    );
    if (inventory)
      add(
        "Details",
        "Product quantity",
        inventory[0],
        offset + inventory.index!,
      );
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
      /\b(?:no more than|at least|up\s*to|roughly|around|about)?\s*(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten) pages?\b/i.test(
        s,
      )
    ) {
      const limit = s.match(
        /\b(?:up\s*to|no more than|at most)\s+\d+ pages?\b/i,
      );
      add(
        "Details",
        "Page count",
        limit?.[0] ?? s,
        offset + (limit?.index ?? 0),
        /\b(?:around|roughly|about)\b/i.test(s)
          ? "How many pages are required?"
          : "",
      );
    }
    if (/\b(?:accept|allow|support)\b.+\b(?:visa|mastercard)\b/i.test(s))
      add("Scope", "Feature", s, offset, "", true);
    if (/\bstatic (?:website|site)\b/i.test(s))
      add("Details", "Constraint", s, offset);
    for (const mention of taskMentions(s)) {
      // A distribution destination can contain ordinary product names.
      const destination = [
        ...s.matchAll(
          /\b(?:on |to |via |in |both |and )?(?:the )?(?:ios |apple |google |android |windows |microsoft )?(?:app|play) store\b/gi,
        ),
      ].some(
        (m) =>
          mention.start >= m.index &&
          mention.start + mention.quote.length <= m.index + m[0].length,
      );
      if (
        destination &&
        /\b(?:publish(?:ed|ing)?|release|distribution|download|submit|deploy)\b/i.test(
          s,
        )
      ) {
        if (
          !items.some((i) => i.label === "Distribution" && i.start === offset)
        )
          add("Details", "Distribution", s, offset);
        continue;
      }
      // A compatibility adjective alone does not commission the underlying service.
      if (
        /^-(?:ready|compatible|friendly|enabled|like)\b/i.test(
          s.slice(mention.start + mention.quote.length),
        )
      ) {
        if (!items.some((r) => r.start === offset && r.label === "Constraint"))
          add("Details", "Compatibility requirement", s, offset);
        continue;
      }
      const explicit = mention.role === "requested";
      add(
        "Scope",
        explicit ? mention.label : "Possible request",
        mention.quote,
        offset + mention.start,
        explicit ? "" : "Should this be part of the agreed scope?",
        explicit,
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
  refineWork(items, add);
  connectRequirements(items, add);
  checkConflicts(items);
  linkContext(text, items);
  decisionGaps(items, clientClauses.join("\n"), add);
  if (!items.some((i) => i.task))
    add("Scope", "Deliverable", "", -1, "What should we deliver?", true);
  const site = items.find(
    (i) =>
      i.task &&
      i.label !== "User action" &&
      /\b(?:website|site)\b/i.test(i.quote),
  );
  const productSite =
    retail.length > 0 &&
    items.some(
      (i) =>
        i.task &&
        i.status === "Confirmed" &&
        /\b(?:website|site|store|shop)\b/i.test(i.quote),
    );
  if (productSite) {
    if (!items.some((i) => i.label === "Product quantity"))
      add(
        "Details",
        "Product count",
        "",
        -1,
        "How many products should be listed at launch?",
      );
    if (
      !items.some(
        (i) =>
          i.task &&
          /checkout|orders?|enquiry form|inquiry form|request quot|complete purchases|add items to/i.test(
            i.quote,
          ),
      ) &&
      !retail.some((s) =>
        /\b(?:browse only|catalog(?:ue)? only|display only|view only)\b/i.test(
          s,
        ),
      ) &&
      !items.some(
        (i) => i.polarity === "exclude" && /\borders?\b/i.test(i.quote),
      )
    )
      add(
        "Details",
        "Product journey",
        "",
        -1,
        "Should visitors only browse products, or should they also be able to enquire or place an order?",
      );
    if (
      !items.some(
        (i) =>
          i.label === "Content provider" &&
          /product|images|photos|pictures|content/i.test(i.quote),
      )
    )
      add(
        "Responsibility",
        "Product assets",
        "",
        -1,
        "Who will supply the product images, descriptions and prices, where applicable?",
      );
    if (!retail.some((s) => /manage|updates?|maintain/i.test(s)))
      add(
        "Details",
        "Catalogue updates",
        "",
        -1,
        "Who should update the product listings after launch?",
      );
  }
  if (
    site &&
    !productSite &&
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
  if (
    site &&
    !clientClauses.some((s) =>
      /\b(?:homepage|home page|about us|pages?(?=:)|home(?:,| and| &))\b/i.test(
        s,
      ),
    )
  )
    add("Details", "Pages", "", -1, "Which pages should the site include?");
  if (
    !items.some(
      (i) =>
        i.category === "Details" &&
        !["Speaker", "Visual references", "Context or possible work"].includes(
          i.label,
        ),
    )
  )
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
  // A derived task still needs verifiable evidence in the immutable request.
  for (const item of result) {
    if (item.status === "Missing") {
      if (item.quote || !item.reason || item.evidence?.length)
        throw Error("Invalid missing decision");
      continue;
    }
    if (
      !item.quote ||
      !item.evidence?.length ||
      item.evidence.some(
        (e) =>
          e.sourceId !== "request" ||
          !e.quote ||
          e.start < 0 ||
          e.end !== e.start + e.quote.length ||
          text.slice(e.start, e.end) !== e.quote,
      )
    )
      throw Error("Invalid linked evidence");
    if (
      item.task &&
      item.status === "Confirmed" &&
      (item.speaker !== "client" ||
        item.conflict ||
        item.polarity !== "include")
    ) {
      item.status = "Unclear";
      item.question = "Can the client confirm this work is in scope?";
      item.reason = item.question;
    }
  }
  return personalise(result);
}
export function applicableCategories(
  excluded: Record<string, string> = {},
) {
  return categories.filter((c) => c === "Scope" || !excluded[c]?.trim());
}
export function resolved(
  items: Item[],
  excluded: Record<string, string> = {},
) {
  return applicableCategories(excluded).filter(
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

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
  evidence?: { sourceId: string; start: number; end: number; quote: string }[];
  optional?: boolean;
  category: string;
  label: string;
  quote: string;
  start: number;
  status: Status;
  question: string;
  answer?: string;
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
      speaker: "client",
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
  const sentences =
    typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter("en", { granularity: "sentence" }).segment(text)
      : [{ segment: text, index: 0 }];
  for (const sentence of sentences) {
    for (const part of sentence.segment.matchAll(/[^.!?;\n]+/g)) {
      const line = part[0];
      let cursor = 0;
      for (const clause of line.split(
        /(?:,\s*|\s+)(?:but|however|with(?= no\b)|and(?= (?:no\b|we\b|I\b|don't|do not)))\s+/i,
      )) {
        const s = clause.trim();
        if (!s) continue;
        const offset =
          sentence.index +
          part.index +
          line.indexOf(clause, cursor) +
          clause.indexOf(s);
        cursor = line.indexOf(clause, cursor) + clause.length;
        if (sentence.segment[part.index + line.length] === "?") {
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
          /\b(?:we have|we use|we run|we own|we currently|our current|already|previously|used to|for reference|for example|we might|we may|would consider|nice to have)\b/i.test(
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
        if (
          /\b(maybe|might|later|possibly|if|optional|either|or|could consider|already have|existing|currently have|used to|thinking about)\b/i.test(
            s,
          )
        ) {
          add(
            "Details",
            "Possible scope",
            s,
            offset,
            "Is this included in the current scope?",
          );
          continue;
        }
        if (
          /\b(no|not|without|never|exclude|avoid|except)\b|n['’]t\b/i.test(s)
        ) {
          const mixed =
            /\b(?:not required until|not decided|not yet sure|no idea|no preference)\b/i.test(
              s,
            ) ||
            /\b(without|except|not only|no later|not sure|no more)\b/i.test(
              s,
            ) ||
            /^(?!no\b).+\bwith no\b/i.test(s);
          add(
            "Scope",
            mixed ? "Scope boundary" : "Exclusion",
            s,
            offset,
            mixed ? "What exactly should be included or excluded?" : "",
          );
          continue;
        }
        const work = s.matchAll(
          /\b(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[ -]page\s+)?(?:e-?commerce |portfolio |business |mobile |web |landing |booking |brand |online |marketing )?(?:website|site|app(?:lication)?|store|logo|dashboard|portal|platform|page|identity|brochure|flyer|blog|shop|chatbot|video|poster|API|newsletter|web app)\b(?: redesign)?/gi,
        );
        for (const hit of work) {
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
          /\b(?:(?:online |card )?payments?(?: integration| gateway)?|(?:csv|pdf|excel|data) exports?|password (?:reset|recovery)|offline (?:access|mode)|(?:weekly|daily|monthly) reports?|appointment scheduling|two-factor authentication|email notifications?|file uploads?|social login|product filters?|multi-factor authentication|inventory management|order history|contact form|user login|login|registration|shopping cart|checkout|push notifications|pickup (?:time )?slots?|search|order tracking|dark mode|social media kit|style guide|bookings?|reservations?|online orders?|SEO)\b/gi,
        )) {
          add("Scope", "Feature", feature[0], offset + feature.index, "", true);
        }
        for (const vague of s.matchAll(
          /\b(modern|simple|clean|beautiful|professional|intuitive|sleek|easy|user-friendly|premium|fast|responsive design|minimalist|elegant)\b/gi,
        )) {
          add(
            "Details",
            "Design or quality",
            vague[0],
            offset + vague.index,
            "What would “" +
              vague[0] +
              "” look like? Can you share an example?",
          );
        }
        for (const date of s.matchAll(
          /\b(?:asap|soon|quickly|urgent(?:ly)?|tomorrow|next (?:week|month|\w+day)|(?:by |before |within |in )?\d+ (?:days?|weeks?|months?)|\d{4}-\d\d-\d\d|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:by )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}(?:st|nd|rd|th)?(?:,? \d{4})?)\b/gi,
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
          const explicit = /^\d{4}-\d\d-\d\d$|[a-z] \d{1,2},? \d{4}$/i.test(d);
          const parsed = new Date(
            d.replace(/^by /i, "") +
              (/^\d{4}-/.test(d) ? "T00:00Z" : " 00:00 UTC"),
          );
          const day = Number(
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
            valid
              ? ""
              : "What exact delivery date, including the year, do you have in mind?",
          );
        }
        if (
          /\b(provide|supply|send|write|share|handle|prepare)\b/i.test(s) &&
          /\b(copy|content|images|assets|photos|text|graphics)\b/i.test(s)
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
        }
        if (
          /[$₹€£]\s*\d|\bbudget|must use|built (?:in|with)|\busing\b/i.test(s)
        )
          add(
            "Details",
            "Constraint",
            s,
            offset,
            /\bbudget\b/i.test(s) && !/\d/.test(s)
              ? "What budget is available?"
              : "",
          );
        if (
          /signed off|approved when|complete when|done when|acceptance criteria/i.test(
            s,
          )
        )
          add("Acceptance", "Approval", s, offset);
      }
    }
  }
  for (const item of items) {
    if (!item.task) continue;
    const conflict = items.find(
      (other) =>
        other.label === "Exclusion" &&
        other.quote.toLowerCase().includes(
          item.quote
            .toLowerCase()
            .replace(/^(online |user |card )/, "")
            .replace(/payments$/, "payment"),
        ),
    );
    if (conflict) {
      for (const point of [item, conflict]) {
        point.status = "Unclear";
        point.question = "Should “" + item.quote + "” be included or excluded?";
      }
    }
  }
  const dates = items.filter((i) => i.category === "Deadline");
  for (const date of dates) {
    if (
      dates.some(
        (other) =>
          other.label === date.label &&
          other.quote.toLowerCase() !== date.quote.toLowerCase(),
      )
    ) {
      date.question = "Which date applies to this milestone?";
      date.status = "Unclear";
    }
  }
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
  return items.sort(
    (a, b) =>
      Number(a.label === "Design or quality") -
      Number(b.label === "Design or quality"),
  );
}
export function resolved(items: Item[]) {
  return categories.filter(
    (c) =>
      items.some((i) => i.category === c) &&
      items.every((i) => i.category !== c || i.status === "Confirmed") &&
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
  if (
    item.task &&
    /^(no\b|exclude\b|do not\b|don[’\x27]t\b)/i.test(value.trim())
  )
    return {
      ...item,
      status: "Confirmed",
      label: "Exclusion",
      task: false,
      answer: value.trim(),
    };
  return { ...item, status: "Confirmed", answer: value.trim() };
}

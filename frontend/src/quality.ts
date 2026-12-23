import terms from "./qualityTerms.json" with { type: "json" };
const match = (words: string[], tail: string) =>
  new RegExp("\\b(?:" + words.join("|") + ") " + tail + "\\b", "gi");
const targets =
  "(?:response times?|loading times?|performance|security|resolution|storage|bandwidth|capacity|availability|accuracy|coverage|reliability|speed|latency|quality|throughput|support)";
const rules = [
  [
    match(terms.comparison, targets),
    "Comparison baseline",
    "What baseline and measurable improvement should we use for",
  ],
  [
    match(terms.superlative, targets),
    "Quality target",
    "What measurable target would meet your expectation for",
  ],
  [
    match(
      terms.extent,
      "(?:access|coverage|compatibility|support|integration)",
    ),
    "Scope limits",
    "Which specific capabilities are included in",
  ],
  [
    match(
      terms.criteria,
      "(?:access|capacity|protection|quality|performance|security|speed|storage|support|response time|level of detail)",
    ),
    "Acceptance threshold",
    "How should we verify",
  ],
  [
    match(
      terms.quantity,
      "(?:different )?(?:pages|users|products|files|reports|screens|languages|formats|locations|devices|images|roles|accounts|records|requests|transactions|categories|options|templates|items|orders|documents|fields|versions|revisions|entries|channels|steps|modules)",
    ),
    "Unspecified quantity",
    "What exact number or range do you need for",
  ],
  [
    match(
      terms.frequency,
      "(?:refresh|update|sync|send|notify|check|back up|export|upload|import|run|generate|review|process|display|show|receive|publish|deliver|change|use|need|require)",
    ),
    "Unspecified frequency",
    "What schedule should replace",
  ],
  [
    match(terms.quality, "(?:protection|results?|" + targets + ")"),
    "Quality target",
    "What measurable acceptance criterion should define",
  ],
] as const;
export function* qualityIssues(text: string) {
  if (
    new RegExp(
      "\\b(?:" +
        terms.negation.join("|") +
        "|without|exclude|avoid|dont|doesnt|mustnt)\\b|n['’]t\\b",
      "i",
    ).test(text)
  )
    return;
  for (const [pattern, label, prompt] of rules)
    for (const hit of text.matchAll(pattern)) {
      if (
        /\d+\s*(?:ms|gb|seconds?|%)\s*$/i.test(text.slice(0, hit.index)) ||
        /\b(?:at least|at most|within|under|exactly|defined as|i\.e\.)\s*\d|\d+\s*(?:ms|GB|seconds?|%)/i.test(
          text
            .slice(hit.index + hit[0].length, hit.index + hit[0].length + 55)
            .split(/\b(?:and|but|while)\b/i)[0],
        )
      )
        continue;
      yield {
        label,
        quote: hit[0],
        index: hit.index,
        question: prompt + " “" + hit[0] + "”?",
      };
    }
}

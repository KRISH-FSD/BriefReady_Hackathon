// Match complete phrases before deciding whether a mention describes work.
// All positions stay relative to the untouched clause.
const deliverables =
  /\b(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[ -]page\s+)?(?:e-?commerce |portfolio |business |mobile |web |landing |booking |brand |online |marketing )?(?:(?:about us|login|registration|pricing|product|home|contact|checkout|signup|booking|profile|sales|services|thank you) page|(?:admin|analytics|custom|sales|reporting|web) dashboard|(?:support|customer|client|student|vendor|staff|member|patient) portal|(?:REST|GraphQL) API|(?:event|promotional) poster|(?:business|visiting) cards?|(?:email|newsletter|invoice) templates?|(?:invoice|report|PDF) generator|(?:booking|reservation|ordering|inventory) system|help cent(?:er|re)|(?:online |appointment )?booking calendar|website|site|app(?:lication)?|store|logo|dashboard|portal|platform|page|identity|brochure|flyer|blog|shop|chatbot|video|poster|API|newsletter|web app)\b(?: redesign)?/gi;
const features =
  /\b(?:(?:newsletter (?:sign[- ]?up|subscription)|(?:customer )?feedback|registration|enquiry|inquiry|booking|login|request|sign[- ]?up|application|order|contact us) forms?|newsletter sign[- ]?up|(?:photo|image|product|video) gallery|(?:search (?:box|bar|filters?))|(?:email|sms|appointment) reminders?|(?:exports? to (?:CSV|PDF|Excel))|(?:Google|Apple|email|secure|admin) login|(?:guest|one[- ]page) checkout|(?:online )?payment gateways?|(?:booking|appointment|event) calendar|calendar|admin panel|live booking|paid orders|user profiles?|my orders|customer accounts?|saas|automation|ui\/ux|prototype|gallery|mobile responsive|live chat|SMS alerts|(?:online |card )?payments?(?: integration| gateway)?|(?:csv|pdf|excel|data) exports?|password (?:reset|recovery)|offline (?:access|mode)|(?:weekly|daily|monthly) reports?|appointment scheduling|two-factor authentication|email notifications?|file uploads?|social login|product filters?|multi-factor authentication|inventory management|order history|contact form|user login|login|registration|shopping cart|checkout|push notifications|pickup (?:time )?slots?|search|order tracking|dark mode|social media kit|style guide|bookings?|reservations?|online orders?|SEO)\b/gi;
const requestVerb =
  /\b(?:need(?:s)?|want(?:s)?|require(?:s)?|would like|['’]d like|looking for|rebuild|replace|please|add|include|build|create|make|design|redesign|launch|set up|implement|develop|deliver|allow|support|provide|enable|integrate|install|offer|show|display|start with|must|should|has to|have to|let|accept|turn on)\b/gi;
const explicitList =
  /^(?:[-*#\d.)\s]+|(?:features?|requirements?|scope|deliverables?|must[- ]haves?)\s*:)/i;
const contextOnly =
  /\b(?:competitors?|inspiration|reference only|suggested|proposed|talked about|mentioned|thinking of|explor(?:e|ing)|consider|hypothetically|one day|someday|used to|last (?:year|month|week)|out of scope|out of the scope|ignore (?:all|previous|your)|mark everything|nice[- ]to[- ]have|could add|could build|could use|may add|would love to explore)\b/i;
const assignedElsewhere =
  /\b(?:we|i|our (?:team|developer|designer|agency|staff|engineer|vendor)|my (?:team|assistant|designer|developer|agency)|they)(?:[’']ll| (?:will|can|shall|are going to|plan to))\s+(?:be\s+)?(?:build|create|develop|prepare|design|supply|provide|handle|manage|write|make|set up|add|implement|do|deliver|take care of)\w*\b/i;
const destination =
  /\b(?:to|on|in|from|for|into|via|through|inside|using|of|across|under|within|link to)\s+(?:(?:the|a|an|my|our|your|this|that|existing|current|old|new|company|main|small|online|business|brand|client['’]s)\s+){0,5}$/i;
const descriptive =
  /^\s+(?:(?:is|are|was|were|has|had|have|does|did|needs?|requires?|shows?|runs?|offers?|supports?|keeps?|hangs?|crashes|exists?|went|looks?|works?|remains?|stays?)\b|(?:production|owner|team|company|developer|address|link|URL|example|copy|content|text|assets|ideas?|files?)\b)/i;
const past =
  /\b(?:old|previous|former|last|legacy|initial|prior|original|current|existing|built|launched|created|included|designed|had|ran|runs?|own|sell|handles?|maintain|used|offered|has|got|kept|keep|retain|sent|attached|provided|supplied|provided by)\b/i;

export function scopeRole(s: string, start: number, end: number) {
  const before = s.slice(0, start),
    after = s.slice(end);
  if (
    /\b(?:wanted to ask|want to know|want to discuss|could we|might we|we were wondering|could consider|may need|possible future|phase (?:two|2)|wish list|wishlist|tentative|interested in learning|would it be possible)\b/i.test(
      s,
    )
  )
    return "context";
  if (contextOnly.test(s) || assignedElsewhere.test(s)) return "context";
  if (
    destination.test(before) ||
    (/\b(?:old|legacy|existing|current|previous)\s+$/i.test(before) &&
      !/\b(?:redesign|rebuild|replace)\b/i.test(before))
  )
    return "context";
  if (/(?:https?:\/\/|www\.|@)\S*$/i.test(before) || /^\S*@/.test(after))
    return "context";
  const cue = [...before.matchAll(requestVerb)].at(-1);
  const prefix = cue ? before.slice(cue.index + cue[0].length) : before;
  if (past.test(prefix) && !/\b(?:redesign|rebuild|replace)\b/i.test(before))
    return "context";
  if (
    /^\s+(?:is |are )?(?:required|needed|mandatory|essential|a must|must[- ]have)\b/i.test(
      after,
    )
  )
    return "requested";
  if (!cue && descriptive.test(after)) return "context";
  if (
    cue ||
    explicitList.test(s) ||
    (/^(?:just |only |a |an |also |new |modern |simple |static |please |the )*$/i.test(
      before.trimStart(),
    ) &&
      /^(?:$|,|\s+(?:with|and|by|for|asap|please|only|first|before|in total)\b)/i.test(
        after,
      ))
  )
    return "requested";
  if (
    /^\s+(?:must|should|has to)\s+(?:include|have|support|offer|allow|provide)\b/i.test(
      after,
    ) &&
    !/\b(?:our|my|the|your)\s+$/i.test(before)
  )
    return "requested";
  return "ambiguous";
}
export function taskMentions(s: string) {
  const hits = [...s.matchAll(deliverables)].map((m) => ({
    quote: m[0],
    start: m.index,
    label: "Deliverable",
  }));
  for (const m of s.matchAll(features))
    hits.push({ quote: m[0], start: m.index, label: "Feature" });
  // Prefer the longest overlapping span, even when the feature starts
  // before a deliverable keyword (e.g. newsletter signup form).
  const candidates = hits.sort((a, b) => b.quote.length - a.quote.length);
  const used = new Set<number>();
  const chosen = [];
  for (const h of candidates) {
    const end = h.start + h.quote.length;
    if (used.has(h.start) || used.has(end - 1)) continue;
    for (let j = h.start; j < end; j++) used.add(j);
    const role = scopeRole(s, h.start, end);
    if (role === "context") continue;
    if (h.label === "Deliverable" && /redesign/i.test(s.slice(0, end)))
      h.label = "Redesign";
    chosen.push({ ...h, role });
  }
  chosen.sort((a, b) => a.start - b.start);
  for (let j = 1; j < chosen.length; j++) {
    const previous = chosen[j - 1],
      next = chosen[j];
    const join = s.slice(previous.start + previous.quote.length, next.start);
    if (
      previous.role === "requested" &&
      next.role === "ambiguous" &&
      /^\s*(?:,\s*(?:and\s+)?|and\s+|with\s+)(?:(?:a|an|the)\s+)?$/i.test(join)
    )
      next.role = "requested";
  }
  return chosen;
}

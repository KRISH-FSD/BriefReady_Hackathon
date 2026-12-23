// Match complete phrases before deciding whether a mention describes work.
// All positions stay relative to the untouched clause.
const deliverables =
  /\b(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[ -]page\s+)?(?:e-?commerce |portfolio |business |mobile |web |landing |booking |brand |online |marketing )?(?:(?:about us|login|registration|pricing|product|home|contact|checkout|signup|booking|profile|sales|services|thank you) page|(?:admin|analytics|custom|sales|reporting|web) dashboard|(?:support|customer|client|student|vendor|staff|member|patient) portal|(?:REST|GraphQL) API|(?:event|promotional) poster|(?:business|visiting) cards?|(?:email|newsletter|invoice) templates?|(?:invoice|report|PDF) generator|(?:booking|reservation|ordering|inventory) system|help cent(?:er|re)|(?:online |appointment )?booking calendar|website|site|app(?:lication)?|store|logo|dashboard|portal|platform|page|identity|brochure|flyer|blog|shop|chatbot|video|poster|API|newsletter|web app)\b(?: redesign)?/gi;
const features =
  /\b(?:(?:newsletter (?:sign[- ]?up|subscription)|(?:customer )?feedback|registration|enquiry|inquiry|booking|login|request|sign[- ]?up|application|order|contact us) forms?|newsletter sign[- ]?up|(?:photo|image|product|video) gallery|(?:search (?:box|bar|filters?))|(?:email|sms|appointment) reminders?|(?:exports? to (?:CSV|PDF|Excel))|(?:Google|Apple|email|secure|admin) login|(?:guest|one[- ]page) checkout|(?:online )?payment gateways?|(?:booking|appointment|event) calendar|calendar|admin panel|live booking|paid orders|user profiles?|my orders|customer accounts?|saas|automation|ui\/ux|prototype|gallery|mobile responsive|live chat|SMS alerts|(?:online |card )?payments?(?: integration| gateway)?|(?:csv|pdf|excel|data) exports?|password (?:reset|recovery)|offline (?:access|mode)|(?:weekly|daily|monthly) reports?|appointment scheduling|two-factor authentication|email notifications?|file uploads?|social login|product filters?|multi-factor authentication|inventory management|order history|contact form|user login|login|registration|shopping cart|checkout|push notifications|pickup (?:time )?slots?|search|order tracking|dark mode|social media kit|style guide|bookings?|reservations?|online orders?|SEO)\b/gi;
// Preserve the scope of named artifacts. A prototype of an app, for
// example, is a single design deliverable.
const artifacts = [
  /\b(?:order history|account settings|billing history|transaction history|purchase history|user profile|payment history) pages?\b/gi,
  /\b(?:warranty|course|class|workshop|conference|product|club|school|online event) registration(?: forms?)?\b/gi,
  /\b(?:pickup|delivery|availability|staff|school|class|shift|training|leave|holiday) calendars?\b/gi,
  /\b(?:equipment|table|room|seat|vehicle|hotel|class|desk|ticket) (?:reservations?|availability|bookings?)\b/gi,
  /\b(?:warehouse|progress|training|course|attendance|operations|compliance|staff|fleet|logistics|membership|billing|service|patient|employee) dashboards?\b/gi,
  /\b(?:course|training|conference|event|community|consulting|construction|healthcare|classifieds|listing|directory|university) (?:website|site)s?\b/gi,
  // Keep the object, its audience and any limiting modifier in the evidence.
  /\b(?:B2B|B2C|D2C|WordPress|Shopify|WooCommerce|Magento|Drupal|Webflow|Wix) (?:website|site|store|portal|shop)s?\b/gi,
  /\b(?:training|volunteer|supplier|partner|employee|teacher|parent|alumni|donor|merchant|agent|dealer|resident|tenant|learning|recruitment|self-service) portals?\b/gi,
  /\b(?:driver|biometric|staff|employee|student|member|vendor|customer|patient|manager|teacher|passwordless|OTP|SSO|phone|fingerprint) login\b/gi,
  /\b(?:full|partial|automatic|instant|manual|proportional) refunds?\b/gi,
  /\b(?:low|out[- ]of|high|critical|reorder) stock alerts?\b/gi,
  /\b(?:product|event|course|site|catalogue?|keyword|advanced|full-text|location|property|job|customer) search(?: bar| box| filters?)?\b/gi,
  /\b(?:video|audio|interactive|online|recorded) (?:lessons?|tutorials?|classes?|courses?)\b/gi,
  /\b(?:course |training |digital )?(?:completion|participation|attendance) certificates?\b/gi,
  /\b(?:homepage|home page|countdown timers?|(?:price|pricing|comparison|data|product) tables?|(?:secure|private|instant|in-app) messaging|print-ready artwork)\b/gi,
  /\b(?:brand|branding|visual identity|style) (?:guides?|guidelines?|manuals?)\b/gi,
  /\b(?:poster|flyer|banner|logo|brochure|design|cover|label|ad) (?:versions?|variants?|concepts?|variations?)\b/gi,
  /\b(?:invoice|payment|order|transaction|record) (?:matching|reconciliation|validation|processing)\b/gi,
  /\b(?:automated|automatic|digital|email) receipts?\b/gi,
  /\b(?:delivery|shipment|subscription|attendance|event) (?:confirmation|reminder) (?:emails?|messages?|texts?|SMS)\b/gi,
  /\b(?:route|parcel|package|vehicle|asset|fleet) tracking\b/gi,
  /\b(?:clinic|hospital|university|club|gym|church) (?:website|site)s?\b/gi,
  /\b(?:supplier|vendor|department|region|product type|availability) filters?\b/gi,
  /\b(?:ticket|request|call|order|lead|email|message|case) routing\b/gi,
  /\b(?:editable|source|print-ready|design|project|vector|original) files?\b/gi,
  /\b(?:approval|review|onboarding|payment|order|booking|registration|publishing|refund|sign[- ]?off|checkout) workflows?\b/gi,
  // Match the whole object, including the type of content being transferred.
  /\b(?:(?:course|student|project|team|class|group|weekly|graded|written|final|online) )?(?:assignment|homework|coursework|essay|thesis|submission|worksheet|lesson|lecture|project|portfolio|certificate|transcript|answer sheet|course material|report|presentation|audio|recording|spreadsheet|evidence|signature|scan|receipt|document|photo|video|resume|invoice|attachment|bulk|CSV|product|PDF|file|image) (?:uploads?|downloads?)\b/gi,
  /\b(?:bar |line |pie |trend )?(?:chart|graph)s? of (?:(?:open|closed|pending|new|resolved|active|unpaid|monthly|daily|weekly|total|completed|overdue|outstanding) )?(?:tickets|orders|sales|revenue|costs|expenses|bookings|payments|invoices|enrolments|assignments|submissions|attendance|registrations|requests|users|signups)\b/gi,
  /\b(?:notifications?|settings|control|management|moderation|reporting|analytics|billing|activity|filters?) panels?\b/gi,
  /\b(?:RSVP|attendance|contact request|consent|medical history|enrollment|enrolment|cancellation|waitlist|return|refund|request for quote|membership|event signup|volunteer signup) forms?\b/gi,
  /\b(?:price|pricing|rate|stock|guest|attendee|vendor|waiting|mailing|inventory|product|service) lists?\b/gi,
  /\b(?:donation|donate|booking|registration|checkout|referral|unsubscribe|invitation|invite|reset|calendar|sign[- ]?up) (?:links?|buttons?)\b/gi,
  /\b(?:RSS|Atom|news|activity|product|event|social media|data) feeds?\b/gi,
  /\b(?:progress|attendance|expense|time|shipment|delivery|inventory|conversion|goal|application|task|status|project|payment|sales|mileage|location) tracking\b/gi,
  /\b(?:customer|user|client|staff|manager|operations|finance|inventory|performance|project|student|vendor|revenue|business|marketing|team|order|support) dashboards?\b/gi,
  /\b(?:real estate|restaurant|school|company|corporate|nonprofit|personal|photography|travel|hotel|agency|wedding|educational|membership|charity|medical|fitness|news) (?:website|site)s?\b/gi,
  /\b(?:volunteer|event|member|online|user|student|participant|vendor|team|guest|attendee) registration(?: forms?)?\b/gi,
  /\b(?:API|technical|integration|user|developer|product) (?:documentation|guides?|manuals?)\b/gi,
  /\b(?:results?|search results|confirmation|success|donor|careers?|contact us|events?|news|resources|polic(?:y|ies)|reviews?|features?|membership|donate|help|support|shipping|pricing|legal|blog|testimonials) pages?\b/gi,
  /\b(?:(?:automatic|automated) )?(?:(?:order|booking|registration|payment|appointment) )?(?:confirmation|welcome|follow[- ]up|reminder|verification|receipt) (?:emails?|messages?|texts?|SMS)\b/gi,
  /\b(?:phone|telephone|WhatsApp|email|social media|contact|download|tracking|payment|social|click[- ]to[- ]call) (?:links?|buttons?)\b/gi,
  /\b(?:date(?: range)?|price|status|category|location|brand|size|rating|availability|time|range|advanced) filters?\b/gi,
  /\b(?:(?:interactive|location|embedded|Google|route|store|campus) maps?|(?:restaurant|food|digital|navigation|dropdown|mobile) menus?|(?:product|service|course|digital) catalog(?:ue)?s?)\b/gi,
  /\b(?:posters?|flyers?|brochures?|leaflets?|booklets?|menus?|maps?|logos?|illustrations?|icons?|stickers?|postcards?|labels?|presentations?|catalog(?:ue)?s?)\b/gi,
  /\b(?:(?:mobile|web|desktop|native|iOS|Android) )?(?:app|application|site|website|dashboard|portal|platform|store|shop|landing page) (?:prototype|mockups?|wireframes?|redesign|design|audit|migration)\b/gi,
  /\b(?:delivery|food delivery|fitness|shopping|learning|booking|travel|finance|banking|desktop|native|iOS|Android|e-?commerce|dating|rental|ride sharing) app\b/gi,
  /\b(?:product|sales|digital|company|corporate|marketing|travel|event|print|tri[- ]fold) (?:brochure|catalogue?|flyer|poster|video|leaflet|presentation|banner)s?\b/gi,
  /\b(?:event|returns?|refund|privacy|terms|faq|support|donation|payment|confirmation|account|booking|details|team|category|cart|tracking|order|portfolio|services?|subscription|check[- ]?out|log[- ]?in|sign[- ]?in) pages?\b/gi,
  /\b(?:donation|subscription|quote request|request a quote|intake|payment|sign[- ]?in|contact|survey|lead capture|support|reservation|appointment|checkout|delivery|upload) forms?\b/gi,
  /\b(?:QR|bar ?code) (?:codes?|scanners?|scanning|generators?|readers?)\b/gi,
  /\b(?:audit|activity|transaction|access|error|change) logs?\b/gi,
  /\b(?:packaging|label|invitation|banner|menu|business card|poster|logo|flyer|brochure|catalogue?|email|icon) designs?\b/gi,
  /\b(?:banners?|invitations?|letterheads?|schedules?|wireframes?|mockups?|business cards?|infographics?|catalogues?|testimonials?|wish ?lists?|product reviews?|coupon codes?|discount codes?|stock alerts?|payment links?|reminders?|invoices?|user accounts?|guest accounts?|file downloads?|image uploads?|role[- ]based access|refunds?|analytics|order confirmation|shipping calculator|map integration|subscription plans?|contact information|customer reviews?)\b/gi,
];
const quantity =
  /\b(?:[1-9]\d*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+$/i;

const requestVerb =
  /\b(?:need(?:s)?|want(?:s)?|require(?:s)?|would like|['’]d like|looking for|rebuild|replace|please|add|include|build|create|make|design|redesign|launch|set up|implement|develop|deliver|prepare|allow|support|provide|enable|integrate|install|offer|show|display|start with|must|should|has to|have to|let|accept|turn on)\b/gi;
const explicitList =
  /^(?:[-*#\d.)\s]+|(?:features?|requirements?|scope|deliverables?|must[- ]haves?)\s*:)/i;
const contextOnly =
  /\b(?:competitors?|inspiration|reference only|suggested|proposed|talked about|mentioned|thinking of|explor(?:e|ing)|consider|hypothetically|one day|someday|used to|last (?:year|month|week)|out of scope|out of the scope|ignore (?:all|previous|your)|mark everything|nice[- ]to[- ]have|could add|could build|could use|may add|would love to explore)\b/i;
const assignedElsewhere =
  /\b(?:we|i|our (?:team|developer|designer|agency|staff|engineer|vendor)|my (?:team|assistant|designer|developer|agency)|they)(?:[’']ll| (?:will|can|shall|are going to|plan to))\s+(?:be\s+)?(?:build|create|develop|prepare|design|supply|provide|handle|manage|write|make|set up|add|implement|do|deliver|take care of)\w*\b/i;
const destination =
  /\b(?:to|on|in|from|for|into|via|through|inside|using|of|across|under|within)\s+(?:(?:the|a|an|my|our|your|this|that|existing|current|old|new|company|main|small|online|business|brand|client['’]s)\s+){1,4}(?:(?!and\b|with\b|include\b|need\b|want\b|add\b|please\b|build\b|design\b|deliver\b|create\b|support\b|enable\b)[\w'-]+\s+){0,2}$/i;
const descriptive =
  /^\s+(?:(?:is|are|was|were|has|had|have|does|did|needs?|requires?|shows?|runs?|offers?|supports?|keeps?|hangs?|crashes|exists?|went|looks?|works?|remains?|stays?)\b|(?:production|owner|team|company|developer|address|link|URL|example|copy|content|text|assets|ideas?|files?)\b)/i;
const past =
  /\b(?:old|previous|former|last|legacy|initial|prior|original|current|existing|built|launched|created|included|designed|had|ran|runs?|own|sell|handles?|maintain|used|offered|has|got|kept|keep|retain|sent|attached|provided|supplied|provided by)\b/i;

export function scopeRole(s: string, start: number, end: number) {
  const before = s.slice(0, start),
    after = s.slice(end);
  if (
    /\b(?:wanted to ask|like to know|want to know|want to understand|plan to consider|might want|please advise|please quote|need a quote|need an estimate|quote for|estimate for|how much|interested in learning|want to discuss|could we|might we|we were wondering|could consider|may need|possible future|phase (?:two|2)|tentative|interested in learning|would it be possible)\b/i.test(
      s,
    )
  )
    return "context";
  if (
    /\b(?:last|previous|original|former|prior) (?:developer|team|agency|designer|contractor|vendor)\b/i.test(
      before,
    ) &&
    !/\b(?:now|please|need|want)\b/i.test(before)
  )
    return "context";
  if (
    /\b(?:on (?:our|the|my) wish ?list|wish ?list\s*:|wish ?list (?:ideas?|items?)|future wish ?list)\b/i.test(
      s,
    )
  )
    return "context";
  if (
    /^(?:map|menu)$/i.test(s.slice(start, end)) &&
    (/^\s+(?:out|the|our|of|to|integration|design|items?|content)\b/i.test(
      after,
    ) ||
      /\b(?:send|share|supply|attach|provide|use|using)\s+(?:(?:the|a|our) )?$/i.test(
        before,
      ))
  )
    return "context";
  if (
    /\b(?:our|my|the|their) (?:[\p{L}-]+ ){0,3}(?:agency|team|department|contractor|consultant|vendor|developer|designer|partner|staff|assistant|engineers?|supplier|coordinator|manager)(?:['’]ll| (?:will|can|shall|is going to|are going to|plans? to))\s+(?:be )?(?:build|develop|implement|handle|create|produce|provide|supply|add|design|make|manage|deliver|set up|write|prepare)\w*\b/iu.test(
      s,
    )
  )
    return "context";
  // A future commitment by a named supplier remains theirs even for
  // verbs outside the task vocabulary (e.g. update, polish, refresh).
  if (
    /\b(?:our|my|the|their) (?:[\p{L}-]+ ){0,3}(?:agency|team|department|contractor|consultant|vendor|developer|designer|partner|staff|assistant|engineers?|supplier|coordinator|manager)(?:['’]ll| (?:will|shall|is going to|are going to|plans? to))\s+/iu.test(
      before,
    )
  )
    return "context";
  // Only the indefinite dashboard view is requested alongside the chart.
  const chartView =
    /^dashboard$/i.test(s.slice(start, end)) &&
    /\b(?:need|want|build|create|design|require)\s+(?:a |an )?(?:(?:bar|line|pie|trend) )?(?:chart|graph)s? of (?:\w+ ){1,2}(?:on|in) a (?:new )?$/i.test(
      before,
    );
  if (
    /^(?:(?:please|kindly) )?(?:discuss|consider|evaluate|explore|estimate|quote|advise|compare|explain)\b/i.test(
      s,
    ) ||
    /^(?:we|i) (?:supply|provide|handle|manage|prepare|own)\b/i.test(s)
  )
    return "context";
  if (contextOnly.test(s) || assignedElsewhere.test(s)) return "context";
  if (
    /^(?:(?:allow|enable) (?:\w+ ){1,4}to |(?:\w+ ){1,4}(?:must|should|need to) be able to )$/i.test(
      before,
    ) &&
    /^(?:download|request|submit) /i.test(s.slice(start, end))
  )
    return "requested";
  // Let the reviewer inspect a whole role predicate. An object fragment
  // inside it still fails the destination check below. This never auto-confirms.
  if (
    /^(?:[\w-]+ ){1,4}(?:must|should|shall) be able to $/i.test(before) &&
    !/\b(?:you|we|i|team|agency|designer|developer|freelancer|candidate|vendor|applicant|bidder|contractor|supplier|partner|consultant|company|provider|they|it|project)\b/i.test(
      before,
    ) &&
    /^[a-z][\w-]*(?: [\w-]+){1,8}$/i.test(s.slice(start, end)) &&
    !after.trim()
  )
    return "ambiguous";
  if (
    /^(?:please )?supply $/i.test(before) &&
    /files?$/i.test(s.slice(start, end))
  )
    return "requested";
  if (
    /^(?:please )?send $/i.test(before) &&
    /(?:emails?|messages?|SMS)$/i.test(s.slice(start, end))
  )
    return "requested";
  if (
    (!chartView &&
      destination.test(before) &&
      !/\b(?:looking for|need to|want to) (?:(?:a|an|the) )?(?:(?!to\b|for\b|on\b|in\b|from\b|existing\b|current\b|old\b)[\w'-]+ ){0,3}$/i.test(
        before,
      )) ||
    (/\b(?:for|on|into|via|from|using|in|to) $/i.test(before) &&
      !/\blooking for $/i.test(before)) ||
    (/\b(?:old|legacy|existing|current|previous)\s+$/i.test(before) &&
      !/\b(?:redesign|rebuild|replace)\b/i.test(before))
  )
    return "context";
  if (/(?:https?:\/\/|www\.|@)\S*$/i.test(before) || /^\S*@/.test(after))
    return "context";
  if (
    /^(?:calendar|business)$/i.test(s.slice(start, end)) &&
    /^\s+(days?|weeks?|months?)\b/i.test(after)
  )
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
  for (const pattern of artifacts) {
    for (const match of s.matchAll(pattern))
      hits.push({ quote: match[0], start: match.index, label: "Deliverable" });
  }
  // Explicit role capabilities can coordinate multiple actions in one sentence.
  if (
    /^(?:allow|let|enable)\s+(?:\w+ ){1,4}(?:to )?|^(?:\w+ ){1,4}(?:must|should|need to) be able to /i.test(
      s,
    )
  ) {
    for (const m of s.matchAll(
      /\b(?:download (?:their |the )?(?:payslips?|certificates?|transcripts?|invoices?|receipts?|reports?|statements?|documents?)|request (?:annual |paid |sick )?leave|submit (?:assignments?|expenses?|claims?|applications?))\b/gi,
    ))
      hits.push({ quote: m[0], start: m.index, label: "Feature" });
  }
  for (const h of hits) {
    const count = s.slice(0, h.start).match(quantity);
    if (
      count &&
      /s$/i.test(h.quote) &&
      !/\b(?:payments|notifications|alerts|access|reports|analytics|accounts|orders|slots)$/i.test(
        h.quote,
      )
    ) {
      h.start -= count[0].length;
      h.quote = count[0] + h.quote;
    }
  }
  // Preserve a noun modifier between a creation verb and a named artifact.
  // Only extend when the artifact closes the object, never across a clause.
  for (const h of hits) {
    if (
      !/\b(?:pages?|forms?|booklets?|guides?|manuals?|brochures?|posters?|reports?|dashboards?|portals?|banners?|templates?)$/i.test(
        h.quote,
      )
    )
      continue;
    const before = s.slice(0, h.start);
    const prefix = before.match(
      /\b(?:create|design|prepare|build|add|include|deliver|need|want|with) (?:a|an) ([a-z][\w-]+) $/i,
    );
    if (
      !prefix ||
      /^(?:new|clean|modern|basic|simple|fresh|small|large|fast|custom|responsive|secure|good|beautiful|premium|professional|quick|nice|single|separate|static|dynamic|interactive|mobile-friendly|user-friendly|branded|standard|working|updated|additional|existing|current|old|optional|redesigned|different|better|full|free)$/i.test(
        prefix[1],
      )
    )
      continue;
    if (
      !/^(?:$|,| (?:and|with|for|by|to|on|in|from)\b)/i.test(
        s.slice(h.start + h.quote.length),
      )
    )
      continue;
    h.start -= prefix[1].length + 1;
    h.quote = prefix[1] + " " + h.quote;
  }
  // A single known keyword inside a parallel noun phrase can change meaning.
  // Defer fragments to the parser instead of confirming a partial task.
  const listing = s.match(
    /^(?:please |kindly )?(?:implement|enable|configure|support|include|add|integrate|introduce|develop) (.+)$/i,
  );
  if (listing && / and /i.test(listing[1])) {
    const groups = listing[1].split(/,\s*(?:and )?| and /i);
    if (
      groups.every(
        (g) =>
          /^(?:[\w-]+ ){1,4}[\w-]+$/i.test(g) &&
          !/\b(?:with|for|to|via|by|on|in|from|before|after|using|add|build|create|send|show|include|provide|enable|support)\b/i.test(
            g,
          ),
      )
    ) {
      let offset = s.length - listing[1].length;
      for (const g of groups) {
        const start = s.indexOf(g, offset);
        offset = start + g.length;
        const words = g.split(" ");
        if (
          !/(?:ing|tion|sion|ment|ance|ence|ers|als|ings|ity|ism|ics|sis|ments|ions)$/i.test(
            words.at(-1)!,
          ) ||
          /^(?:a|an|the|our|your|their|new|simple|modern|basic|secure|custom|fast|some|all|\d+) /i.test(
            g,
          )
        )
          continue;
        for (let i = hits.length - 1; i >= 0; i--) {
          const h = hits[i];
          if (
            h.start >= start &&
            h.start + h.quote.length <= offset &&
            !h.quote.includes(" ") &&
            h.quote.length < g.length
          )
            hits.splice(i, 1);
        }
      }
    }
  }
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

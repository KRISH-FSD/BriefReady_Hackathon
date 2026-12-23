import { hedged, isBackground } from "./context.ts";
import { action, modality, negative, type Add } from "./predicates.ts";

// Flattened project postings may contain fields, section numbers, lists and
// headings in one line. A title sets context only up to the next section.
const titles =
  /\b((?:(?:main|key|functional|core|project|system|essential|mandatory|required) )?(?:requirements|features|functionality|scope|deliverables|outputs)(?: required)?|tech stack|(?:ideal|required) skills|optional features|examples|previous work|background|experience|project description|objectives?|additional notes|acceptance criteria|deadline|budget)\b(?=\s*(?::|\d+[.)]|[A-Z]|\r?\n|$))/gi;
const candidate =
  /^(?:(?:the|a|an|our|your) )?(?:candidate|freelancer|applicant|bidder|designer|developer|you|we|i|client|team|company|staff|owner)\b/i;
const unsafe =
  /\b(?:examples?|optional|proposal|candidate|future|might|previous|existing|used to|legacy|suggested|previously|later|already|currently|ideas?|wishlist|preferred|nice to have|maybe|after approval|proficiency)\b/i;
function split(s: string) {
  return s.split(/,\s*(?:and\s+)?|\s+(?:and|along with|plus)\s+/i);
}
export function readSection(
  s: string,
  offset: number,
  source: string,
  add: Add,
) {
  if (
    hedged.test(s) ||
    negative.test(s) ||
    isBackground.test(s) ||
    unsafe.test(s) ||
    /\b(?:unless|if|maybe|could|would|may|only when|instead|once|avoid)\b/i.test(
      s,
    )
  )
    return false;
  const before = source.slice(0, offset);
  const spans = (parts: string[], label = "Feature", from = 0) => {
    const prepared = [];
    for (const item of parts) {
      const value = item.trim().replace(/^(?:a|an|the)\s+/i, "");
      const index = s.indexOf(value, from);
      if (
        !value ||
        index < 0 ||
        value.length > 155 ||
        (label !== "Page" && candidate.test(value))
      )
        return false;
      prepared.push({ value, index });
      from = index + value.length;
    }
    for (const { value, index } of prepared)
      add("Scope", label, value, offset + index, "", true);
    return prepared.length > 0;
  };
  const page = s.match(
    /^(?:(?:requirements|scope|features)\s*:\s*-\s*)?(?:(?:required|main|website|site|key) )?pages\s*:\s*([^-:]+?)\s*$/i,
  );
  if (page && /^(.+?)\s*-/.test(s) && !/\bor\b/i.test(page[1])) {
    const parts = split(page[1]);
    if (parts.length > 1 && parts.every((p) => p.length < 50))
      return spans(parts, "Page", page[0].length - page[1].length);
  }
  const named = s.match(
    /^(?:what (?:i|we) (?:need|want|require)(?: now)? is|(?:i|we) (?:need|want) you to design)\s+(.+?)\s+(?:that|which|to)\s+/i,
  );
  if (named && !/\bor\b/i.test(s)) {
    const parts = named[1].split(/\s+and\s+/i);
    if (
      parts.every((p) =>
        /\b(?:design|label|mark|packaging|box|logo|card|flyer|poster|brochure|artwork|graphic|illustration|report|app|platform|system|site|website|dashboard|tool|guide|document|file)s?$/i.test(
          p,
        ),
      ) &&
      spans(parts, "Deliverable")
    ) {
      add("Details", "Feature context", s, offset);
      return true;
    }
  }
  const responsibility = s.match(
    /^(?:after [^,]{1,75},\s*)?you(?:['’]ll| will| must| should)?\s+(.+)$/i,
  );
  if (
    responsibility &&
    !/\b(?:portfolio|examples|samples|bid|proposal|work history|past projects|estimate|rate|cost)\b/i.test(
      s,
    )
  ) {
    const send = responsibility[1].match(
      /\b(?:supply|send|deliver|provide|share)\s+(.+)$/i,
    );
    if (send) {
      const parts = split(
        send[1]
          .replace(/\s*\([^()]+\)$/, "")
          .replace(/\s+for (?:review|approval|feedback)$/i, ""),
      );
      if (
        parts.every((p) =>
          /\b(?:PDF|files?|drafts?|concepts?|guides?|documents?|reports?|assets?|artwork|versions?|layouts?|designs?|mock-?ups?|prototypes?|presentations?|proofs?)$/i.test(
            p,
          ),
        ) &&
        spans(parts, "Deliverable")
      ) {
        add("Details", "Handover", s, offset);
        return true;
      }
    }
  }

  // Mandatory operations in a specification. Keep the governing predicate
  // as role context for noun lists. Preserve complete conditions and ranges.
  const required = s.match(
    /^(?:the |our )?[\w-]+(?: [\w-]+){0,2} (?:must|shall|should) (?:efficiently |securely |automatically )?(?:handle|support|manage|process|provide|offer|include)\s+(.+)$/i,
  );
  if (
    required &&
    !modality.test(s) &&
    !/\b(?:or|except|excluding|only|without|and\/or|such as)\b/i.test(s)
  ) {
    const parts = split(required[1].split(/,?\s+along with\b/i)[0]).map((v) =>
      v.replace(/^along with /i, ""),
    );
    if (
      parts.length >= 4 &&
      parts.every(
        (p) =>
          p &&
          p.length < 55 &&
          !candidate.test(p) &&
          !/^(?:daily|monthly|yearly|weekly|annual|and|for|in|of|by)\b/i.test(
            p,
          ),
      )
    ) {
      if (spans(parts, "Feature")) {
        add("Details", "Feature context", s, offset);
        return true;
      }
    }
  }

  // In a specification a numbered or labelled section must precede fragments.
  const block = before
    .split(/\n\s*\n|(?:^|\n)\s*(?:me|freelancer|client|customer):/i)
    .at(-1)!;
  if (
    !block ||
    !/\b(?:\d+[.)]\s+[A-Z]|(?:key|main|project) (?:features|requirements|scope)\b)/i.test(
      block,
    ) ||
    /[\u2022*-]\s*$/.test(before)
  )
    return false;
  const title = [...block.matchAll(titles)].at(-1);
  if (
    !title ||
    !/(?:requirements|features|functionality|scope|deliverables|outputs)/i.test(
      title[0],
    )
  )
    return false;
  const prefix = block
    .slice(0, title.index)
    .split(/[.!?\n]/)
    .at(-1)!;
  const region = block.slice(title.index);
  if (
    unsafe.test(prefix) ||
    negative.test(prefix) ||
    unsafe.test(title[0]) ||
    candidate.test(s) ||
    modality.test(s) ||
    !/^(?:[^:]*:|\D{0,44}\d+[.)])/.test(region) ||
    /\b(?:optional|proposed|experience|such as|examples|excluded|ideas|not required|future|wish list)\b/i.test(
      region,
    )
  )
    return false;
  const phrase = s.replace(/\s+\d{1,2}$/, "").trim();
  if (
    !phrase ||
    phrase.length > 185 ||
    /\b(?:price|cost|budget|deadline|deliver by|due by|asap|minimum|training required)\b/i.test(
      phrase,
    )
  )
    return false;
  if (
    /^\w+(?:[ /-]\w+){0,5} (?:dashboard|panel|report|screen|portal|app|form|page|guide|files?|credentials|settings|notification|alert|storage|database|code|module|access control|test data)$/i.test(
      phrase,
    ) ||
    /^(?:dashboard|reports?|analytics|authentication|notifications?|registration|publishing|inventory|billing)$/i.test(
      phrase,
    )
  ) {
    return spans([phrase]);
  }
  if (
    /^(?:ability to |support for )?(?:adjust|calculate|validate|filter|track|export|save|print|send|show|generate|download|upload|sync|import|retrieve)\s+/i.test(
      phrase,
    ) &&
    !/\bor\b/i.test(phrase)
  ) {
    return spans([phrase]);
  }
  const exportAction = phrase.match(
    /^(?:export|print|send|share) (.+?) (?:in|as|to) (.+)$/i,
  );
  if (
    exportAction &&
    /\bor\b/i.test(exportAction[2]) &&
    !/\bor\b/i.test(exportAction[1])
  ) {
    const options = exportAction[2];
    add(
      "Details",
      "Alternative",
      options,
      offset + phrase.length - options.length,
      "Which format should we use for this output?",
    );
    return spans([phrase.split(/\s+(?:in|as|to)\s+/i)[0]]);
  }
  const task = phrase.match(
    /\b(?:filter|sort|group|search|organize|organise) [\w -]{1,40} by [^:]+$/i,
  );
  if (task && !/\bor\b/i.test(task[0].split(/\s+by\s+/i)[0]))
    return spans([task[0]]);
  const noun = phrase.split(/\s+(?:with|for|including|showing)\s+|\s+\(/i)[0];
  if (
    /^(?:[\w/-]+ ){0,6}(?:documentation|setup file|guide|credentials|manual|test data|source code|training|charts|graphs|login and logout system|settings)$/i.test(
      noun,
    ) &&
    !/\bor\b/i.test(noun)
  )
    return spans([noun]);
  const cluster = phrase.match(/(?:^| )((?:\w+,\s*)+(?:and )?\w+)\s+(.+)/i);
  if (
    cluster &&
    split(cluster[1]).every((v) => action.test(v)) &&
    !/\bor\b/i.test(s)
  ) {
    const obj = cluster[2].split(/\s+(?:with|using|via)\b/i)[0];
    if (obj.length < 60 && spans([cluster[1] + " " + obj], "User action")) {
      add("Details", "Feature context", s, offset);
      return true;
    }
  }
  if (
    /^(?:[\w/-]+ ){0,4}(?:access control|notifications?|alerts?|reports?|graphs?|charts?|hashing|file|storage|dashboard|settings|test data|logs?)\s+(?:for|showing|with|using|on|in)\s+/i.test(
      phrase,
    ) &&
    !/\bor\b/i.test(phrase.split(/\s+for\s+/i)[0])
  ) {
    return spans([phrase]);
  }
  return false;
}

// Some requests contain a narrative walkthrough rather than an imperative
// list. Use explicit sequencing and a user subject, excluding current behaviour.
function walkthrough(s: string, offset: number, add: Add) {
  const start = s.match(
    /^(?:the |our )?(?:(?:main|intended|new|core|typical|expected|desired|target) )?(?:user |customer |client )?(?:journey|flow|workflow|process|sequence|scenario|experience)(?: is [\w -]{1,25})?:\s+(?:a |the |an )?[\w-]+\s+/i,
  );
  if (
    !start ||
    isBackground.test(s) ||
    hedged.test(s) ||
    modality.test(s) ||
    negative.test(s) ||
    /\b(?:now|today|example|currently|already|previously|or|used to|at present)\b/i.test(
      s,
    )
  )
    return false;
  const verbs =
    /^(?:selects|chooses|picks|sends|receives|books|adds|places|confirms|submits|updates|edits|downloads|uploads|reviews|logs in|pays|registers|reserves|approves|rejects|creates|shares|views|saves|tracks|cancels|searches|filters|scans|compares)\b/i;
  const parts = s
    .slice(start[0].length)
    .split(/,\s*(?:and )?| and (?=[a-z]+s )/i);
  const steps = parts.filter((p) => verbs.test(p) && p.length < 120);
  if (
    steps.length < 2 ||
    parts.some(
      (p) =>
        !verbs.test(p) && !/^(?:opens|visits|navigates to|lands on)\b/i.test(p),
    )
  )
    return false;
  let at = start[0].length;
  for (const step of steps) {
    const pos = s.indexOf(step, at);
    at = pos + step.length;
    add("Scope", "User action", step, offset + pos, "", true);
  }
  add("Details", "User role", s, offset);
  return true;
}

export function readProse(s: string, offset: number, add: Add) {
  if (
    negative.test(s) ||
    modality.test(s) ||
    hedged.test(s) ||
    isBackground.test(s) ||
    /\b(?:or|unless|might|example|proposed|sample|optional|already|previous|not yet|portfolio|bid|proposal)\b/i.test(
      s,
    )
  )
    return false;
  if (walkthrough(s, offset, add)) return true;
  const imperative = s.replace(
    /^(?:(?:please|kindly|also|professionally|carefully|thoroughly) )+/i,
    "",
  );
  if (
    /^(?:format|proofread|translate|illustrate|transcribe|compress|spell-check|validate|optimise|optimize|verify|inspect|repair)\s+/i.test(
      imperative,
    ) ||
    /^(?:check|confirm|ensure) (?:that )?.+\b(?:works?|pass|passes|loads?|functions?|displays?) (?:as intended|properly|correctly|as expected)\b/i.test(
      imperative,
    ) ||
    /^(?:add|insert|place) (?:an?|one|\d+|the supplied|the provided) (?:images?|photographs?|photos?|files?|illustrations?|icons?|buttons?|links?)(?=,|$)/i.test(
      imperative,
    )
  ) {
    const parts = imperative.split(
      /(?:,\s*|\s+)and (?=(?:add|insert|create|generate|upload|supply|deliver|export|provide)\b)/i,
    );
    if (
      parts.some(
        (p) =>
          p.length > 145 ||
          /\b(?:estimate|price|quote|hours?|days?|[a-z]+ experience)\b/i.test(
            p,
          ),
      )
    )
      return false;
    let at = 0;
    for (const p of parts) {
      const pos = s.indexOf(p, at);
      at = pos + p.length;
      add("Scope", "Feature", p, offset + pos, "", true);
    }
    return true;
  }
  // A feature inventory can be a set of dash-delimited mini-lists.
  const header = s.match(
    /^(?:(?:key|core|main|required|essential) )?(?:features|modules|capabilities|requirements|screens|pages|deliverables) (?:must|should|shall|will) (?:include|cover|support|contain):\s*-\s*/i,
  );
  if (!header) return false;
  const sections = s.slice(header[0].length).split(/\s+-\s+/);
  if (
    sections.length < 2 ||
    sections.some(
      (p) =>
        p.length > 180 ||
        /^(?:i|we|they|you|customers?|clients?) (?:must|will|are|provide|send|supply|should)\b/i.test(
          p,
        ),
    )
  )
    return false;
  const units = sections.flatMap((p) =>
    /\b(?:for|by|with|including|such as|using|where|like|per)\b/i.test(p)
      ? [p]
      : p.split(/,\s*(?:and\s+)?/i),
  );
  if (
    units.some(
      (p) =>
        !p ||
        p.length < 2 ||
        /^(?:if|where|when|and|with|except|without)\b/i.test(p),
    )
  )
    return false;
  let at = header[0].length;
  for (const p of units) {
    const pos = s.indexOf(p, at);
    at = pos + p.length;
    add("Scope", "Feature", p, offset + pos, "", true);
  }
  return true;
}

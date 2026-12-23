import { hedged } from "./context.ts";
import { type Add, action, modality, negative, pieces } from "./predicates.ts";
// Recognise structurally marked deliverables. Descriptive lists and examples
// stay out of the checklist unless a client actually introduces them as work.
export function listedScope(s: string, offset: number, add: Add) {
  const head = s.match(
    /^(?:the )?(?:scope|deliverables?|required features|project requirements|key requirements|key features)(?:\s+(?:includes?|consists of))?\s*[:–-]?\s+/i,
  );
  if (
    !head ||
    negative.test(s) ||
    hedged.test(s) ||
    modality.test(s) ||
    /\b(?:or|such as|example|previous|existing|sample|suggestion|discuss|ideas?|candidate|optional|excluded)\b/i.test(
      s,
    )
  )
    return false;
  const raw = s
    .slice(head[0].length)
    .split(
      /\s+(?:ideal skills|ideal candidate|candidate requirements|preferred skills|required experience|[a-z]+ versions needed):?\s/i,
    )[0];
  const bullets = /\s-\s/.test(raw);
  const values = raw
    .replace(/^-\s*/, "")
    .split(bullets ? /\s+-\s+/ : /,\s*(?:and\s+)?/i);
  if (
    values.length < 2 ||
    values.some(
      (v) =>
        !v.trim() || v.length > 125 || /^(?:you|we|i|they|our team)\b/i.test(v),
    )
  )
    return false;
  let at = head[0].length;
  for (const v of values) {
    const value = v.trim(),
      start = s.indexOf(value, at);
    if (start < 0) continue;
    at = start + value.length;
    if (
      /\b(?:where applicable|where required|as needed|as appropriate|if required)\b/i.test(
        value,
      )
    ) {
      add(
        "Details",
        "Conditional work",
        value,
        offset + start,
        "Under what conditions should we include “" + value + "”?",
      );
    } else if (
      /^(?:ensure|make sure|verify) (?:the |that )?.*(?:friendly|usable|reliable|efficient|secure|responsive|accessible|fast|intuitive)\b/i.test(
        value,
      )
    ) {
      add(
        "Acceptance",
        "Quality criteria",
        value,
        offset + start,
        "What test would demonstrate that the work meets this standard?",
      );
    } else add("Scope", "Deliverable", value, offset + start, "", true);
  }
  return true;
}

// Carry an explicit heading only inside the current bullet list.
export function bulletScope(s: string, offset: number, text: string, add: Add) {
  const list = listHeader(text, offset);
  if (!list) return numberedScope(s, offset, text, add);
  const { header, intro } = list;
  if (/qualifications|skills|experience/i.test(header)) return true;
  if (
    /qualifications|skills|experience|optional|examples/i.test(header) ||
    negative.test(intro) ||
    modality.test(intro) ||
    hedged.test(intro) ||
    /\b(?:examples?|old|existing|proposed|previous|excluded|out of scope|not required|nice to have|future)\b/i.test(
      intro,
    )
  ) {
    // A noun under a tentative or excluded heading cannot authorise work.
    add(
      "Details",
      "List context",
      s,
      offset,
      "How should this item be treated given the list heading?",
    );
    return true;
  }
  if (
    /^(?:add|configure|set up|enable|activate|connect|deploy|integrate|install|migrate|implement|update|build|design|create)\s/i.test(
      s,
    ) &&
    !/acceptance/i.test(header) &&
    !negative.test(s) &&
    !hedged.test(s) &&
    !modality.test(s) &&
    !/\bor\b/i.test(s)
  ) {
    const what = s.split(
      /,\s+(?:complete with|using|including)\b|\s+so (?:that )?(?:[\w-]+ ){1,3}can\b/i,
    )[0];
    if (what.length < 145) {
      add("Scope", "Feature", what, offset, "", true);
      if (what !== s) add("Details", "Feature context", s, offset);
      return true;
    }
  }
  // When numbered sections have been flattened, the next section number
  // can be attached to the last bullet before the sentence boundary.
  if (/\s\d+$/.test(s) && /^\.\s+[A-Z]/.test(text.slice(offset + s.length))) {
    const number = Number(s.slice(s.lastIndexOf(" ") + 1));
    if (number > 1 && text.slice(0, offset).includes(" " + (number - 1) + ". "))
      s = s.slice(0, s.lastIndexOf(" "));
  }
  const raw = s.split(
    /\s+(?:key requirements|core structure|project scope|deliverables|acceptance criteria|qualifications|ideal skills|experience)\b/i,
  )[0];
  // Stop at an explanatory purpose. Conditions on the work itself stay intact.
  const item = raw.split(
    /\s+(?:so (?:that )?(?:\w+ ){1,3}can |to help (?:us|me|them) )/i,
  )[0];
  if (
    /^(?:our |my |the )?(?:client|customer|we|i|owner|team) (?:will |shall |must |should )?(?:supply|send|share|provide|own|have|handle|give)\b/i.test(
      item,
    ) &&
    !negative.test(item) &&
    !modality.test(item) &&
    !hedged.test(item)
  ) {
    add("Responsibility", "Content provider", item, offset);
    return true;
  }
  if (
    /^(?:our |my |the )?(?:existing|previous|current|past|old)\b/i.test(item) ||
    /^(?:our |my |the )?(?:developer|applicant|freelancer|candidate|designer|you)\b/i.test(
      item,
    )
  ) {
    add(
      "Details",
      "List context",
      item,
      offset,
      "Which changes, if any, are requested here?",
    );
    return true;
  }
  if (
    (/^(?:[\w-]+ )?(?:fields|attributes|columns|properties) (?:including|include|are):/i.test(
      item,
    ) ||
      /\b(?:fields|attributes|columns|properties)(?: (?:including|include|are|for))?:$/i.test(
        item,
      )) &&
    !negative.test(item) &&
    !modality.test(item)
  ) {
    add("Details", "Fields", item, offset);
    return true;
  }
  const priorBullets = text
    .slice(0, offset)
    .split(/\n\s*\n/)
    .at(-1)!
    .split(/\r?\n/);
  let prev = priorBullets.length - 1;
  while (
    prev >= 0 &&
    /^\s*(?:[-*]|\d+[.)])\s+/.test(priorBullets[prev]) &&
    !/:$/.test(priorBullets[prev].trim()) &&
    priorBullets[prev]
      .replace(/^\s*(?:[-*]|\d+[.)])\s+/, "")
      .trim()
      .split(/\s+/).length <= 4
  )
    prev--;
  const subFieldIntro =
    prev >= 0 &&
    /^\s*(?:[-*]|\d+[.)])\s+.*?\b(?:fields|attributes|columns|properties)(?: (?:including|include|are|for))?:$/i.test(
      priorBullets[prev].trim(),
    );
  if (
    subFieldIntro &&
    !negative.test(item) &&
    !modality.test(item) &&
    !hedged.test(item) &&
    !/^(?:add|build|create|implement|design|enable|support|include|integrate|should|must)\b/i.test(
      item,
    ) &&
    item.split(/\s+/).length <= 4
  ) {
    add("Details", "Field", item, offset);
    return true;
  }
  const editable = item.match(
    /^(.{2,55}?) where (?:i|we|users|admins|staff) can (.+)$/i,
  );
  if (
    editable &&
    !negative.test(item) &&
    !hedged.test(item) &&
    !modality.test(item) &&
    !/\bor\b/i.test(editable[1]) &&
    !/acceptance/i.test(header)
  ) {
    const actions = pieces(editable[2]);
    if (
      actions.every(
        (p) =>
          action.test(p) &&
          p.length < 95 &&
          !/\bor\b/.test(p.replace(/, or /g, ", ")),
      )
    ) {
      add("Scope", "Feature", editable[1], offset, "", true);
      let cursor = item.length - editable[2].length;
      for (const p of actions) {
        const pos = item.indexOf(p, cursor);
        add("Scope", "User action", p, offset + pos, "", true);
        cursor = pos + p.length;
      }
      add("Details", "User role", item, offset);
      return true;
    }
  }
  if (
    !item ||
    negative.test(item) ||
    hedged.test(item) ||
    modality.test(item) ||
    /\b(?:or|already|will supply|our existing|current|we have|as needed|where applicable)\b/i.test(
      item.replace(/\([^()]*\bor similar\)/gi, ""),
    ) ||
    item.length > 180
  )
    return false;
  if (/acceptance/i.test(header)) add("Acceptance", "Approval", item, offset);
  else if (/structure|pages/i.test(header))
    add("Scope", "Page", item, offset, "", true);
  else if (
    /^(?:clean|modern|simple|easy|fast|professional|responsive|mobile-first|user-friendly)\b/i.test(
      item,
    ) &&
    !/\b(?:editing|forms?|login|payments?|checkout|search|registration|menus?|documentation|source code|sheets?|guides?|tutorials?|websites?|dashboards?|apps?|portals?|reports?|pages?)\b/i.test(
      item,
    )
  )
    add(
      "Details",
      "Presentation",
      item,
      offset,
      "What example or measurable standard should we use for “" + item + "”?",
    );
  else add("Scope", "Feature", item, offset, "", true);
  return true;
}

// Work described as a purpose or a runtime condition keeps its subject.
// The alternative describes the audience's choices, not necessarily a build decision.
export function explicitPurpose(s: string, offset: number, add: Add) {
  const request = s.match(
    /^(?:(?:i|we) (?:need|want|require)|(?:i['’]?m|we['’]?re) in need of|please (?:create|develop|build))\s+(?:an? )?(?:(?:simple|modern|clean|professional|new|complete) )?((?:[a-z0-9-]+ )?(?:website|site|portal|app|application|store|platform|dashboard))\b(?=,|\s+(?:focused on|designed for|intended for|to help|for both)\b)/i,
  );
  if (
    !request ||
    negative.test(s) ||
    hedged.test(s) ||
    modality.test(s) ||
    !/\bor\b/i.test(s)
  )
    return false;
  const tail = s.slice(request[0].length);
  if (
    !/^(?:,| (?:focused on|designed for|intended for|to help|for both)\b)/i.test(
      tail,
    ) ||
    /^\s*,?\s*or\b|\bor (?:an? )?(?:app|site|website|dashboard|portal|store)\b/i.test(
      tail,
    )
  )
    return false;
  add(
    "Scope",
    "Deliverable",
    request[1],
    offset + request[0].length - request[1].length,
    "",
    true,
  );
  add(
    "Details",
    "Purpose",
    tail.trim(),
    offset + s.indexOf(tail.trim(), request[0].length),
    "Which parts of this workflow should the first release support?",
  );
  return true;
}

function numberedScope(s: string, offset: number, source: string, add: Add) {
  const before = source.slice(0, offset);
  if (!/\d+[.)]\s*$/.test(before)) return false;
  const block = before.split(/\n\s*\n/).at(-1)!;
  const marker = block.match(
    /\b(?:deliverables|scope|requirements)\s*:?\s*1[.)]\s/i,
  );
  if (
    !marker ||
    negative.test(
      block
        .slice(0, marker.index)
        .split(/[.!?;]/)
        .at(-1)!,
    ) ||
    /\b(?:optional|candidate|examples|if|proposed|existing|excluded|previous|future)\b/i.test(
      block.slice(0, marker.index),
    ) ||
    /(?:acceptance criteria|(?:me|freelancer):)/i.test(
      block.slice(marker.index),
    )
  )
    return false;
  const number = Number(before.match(/(\d+)[.)]\s*$/)?.[1]);
  // A sentence boundary after a number may be the next list marker.
  const following = source.slice(offset + s.length);
  const value =
    /^\.\s+\S/.test(following) && s.endsWith(" " + (number + 1))
      ? s.slice(0, s.lastIndexOf(" "))
      : s;
  const phrase = value.split(
    /\s+(?:acceptance criteria|qualifications|budget|timeline)\b/i,
  )[0];
  if (
    !phrase ||
    phrase.length > 150 ||
    negative.test(phrase) ||
    hedged.test(phrase) ||
    modality.test(phrase) ||
    /\bor\b/i.test(phrase)
  )
    return false;
  const sublist = phrase.match(/^(?:[a-z-]+ ){0,3}[a-z-]+:\s+(.+)$/i);
  if (sublist && !/[()]/.test(phrase)) {
    const entries = sublist[1].split(/,\s*(?:and\s+)?|\s+and\s+/i);
    if (
      entries.length > 1 &&
      entries.every(
        (e) =>
          e &&
          e.length < 55 &&
          !/\b(?:each|including|with|plus|such as|using)\b/i.test(e),
      )
    ) {
      let cursor = phrase.length - sublist[1].length;
      for (const entry of entries) {
        const pos = phrase.indexOf(entry, cursor);
        add("Scope", "Deliverable", entry, offset + pos, "", true);
        cursor = pos + entry.length;
      }
      return true;
    }
  }
  add("Scope", "Deliverable", phrase, offset, "", true);
  return true;
}

// Read marked lists and relative clauses before falling back to keyword matches.
// Keep the full span when the members share an object or a qualification.
export function statedWork(s: string, offset: number, add: Add) {
  const scope = s.split(
    /\s+(?:ideal skills(?: and experience)?|qualifications|candidate requirements|experience required):/i,
  )[0];
  if (
    negative.test(scope) ||
    modality.test(scope) ||
    hedged.test(scope) ||
    /\b(?:or|sample|examples?|existing|previous|currently|competitors?|used to|already|as needed)\b/i.test(
      scope,
    )
  )
    return false;
  const task = (value: string, position: number, label = "Feature") =>
    add("Scope", label, value, offset + position, "", true);
  if (
    /^(?:his|her|their|example|sample|proposed|current|previous|old|possible|future) /i.test(
      scope,
    )
  )
    return false;
  const named = scope.match(
    /^(?:the |our |key |required |main )?(?:[a-z-]+ ){0,2}(?:pages|screens|sections|features|reports?|workbooks?|dashboards?|deliverables|requirements|modules|app|platform|system|website|site|portal) (?:must|should|will|shall) (?:include|contain|cover|have|support|show):\s*/i,
  );
  const goal = scope.match(
    /\b(?:i|we) (?:also )?(?:want|need|require) to (?:introduce|implement|add|integrate|develop|build)\s+/i,
  );
  if (named || goal) {
    const start = named?.[0].length ?? goal!.index! + goal![0].length;
    if (
      !named &&
      !/^(?:\s*|(?:besides|beyond|in addition to|additionally)\b[^,]{0,60},\s*)$/i.test(
        scope.slice(0, goal!.index),
      )
    )
      return false;
    const body = scope
      .slice(start)
      .split(/\s+(?:so (?:that )?|they then |we then |i then )/i)[0];
    const parts = body
      .replace(
        /\s+(?:to|on|in|into) (?:our|my|the) (?:[a-z-]+ )?(?:shop|site|website|app|system|portal|store|dashboard)$/i,
        "",
      )
      .replace(/^-\s*/, "")
      .split(/ - /.test(body) ? /\s+-\s+/ : /,\s*(?:and\s+)?|\s+and\s+/i);
    if (
      parts.length < 2 ||
      parts.some(
        (p) =>
          p.length > 108 ||
          !p.trim() ||
          /^(?:such as|where|we|i|you|with|must|should|that|which|each|by|using|includes?|in|on)\b/i.test(
            p,
          ) ||
          /[()]/.test(p),
      )
    )
      return false;
    if (!named && parts.some((p) => p.trim().split(/\s+/).length < 2))
      return false;
    let at = start;
    for (const part of parts) {
      const value = part.trim().replace(/^(?:a|an|the) /i, "");
      const pos = scope.indexOf(value, at);
      task(value, pos);
      at = pos + value.length;
    }
    return true;
  }
  const object = scope.match(
    /^(?:i|we) (?:need|want|require) (?:an? )?([^,]{2,58} (?:file|template|spreadsheet|workbook|script|tool|macro)) to (?:automate|generate|convert|calculate|track|process|manage|export|combine|import)\b/i,
  );
  if (object && scope.length < 160) {
    const start = object[0].indexOf(object[1]);
    task(scope.slice(start), start, "Deliverable");
    return true;
  }
  const capability = scope.match(
    /^(?:i|we) (?:need|want|require) (?:an? )?((?:[\w-]+ ){0,4}(?:app|application|directory|menu|website|site|dashboard|portal|platform|system|tool)) that (?:lets?|allows?|enables?) (?:[\w-]+ ){1,3}?(?:to )?(?=(?:\w+) )/i,
  );
  if (!capability) return false;
  const actions = scope.slice(capability[0].length).replace(/^to /i, "");
  if (!action.test(actions)) return false;
  const parts = pieces(actions);
  if (parts.some((p) => !action.test(p) || p.length > 155 || !p.includes(" ")))
    return false;
  task(capability[1], scope.indexOf(capability[1]), "Deliverable");
  let at = capability[0].length;
  for (const part of parts) {
    const pos = scope.indexOf(part, at);
    task(part, pos, "User action");
    at = pos + part.length;
  }
  add("Details", "User role", scope, offset);
  return true;
}

// Reuse the nearest list heading across line breaks, stopping at blank lines,
// speaker changes or prose. Whitespace is only normalised in this heading view.
export function listHeader(text: string, offset: number) {
  const before = text.slice(0, offset);
  const marker = before.match(
    /(?:\u2022|(?:^|\n)[ \t]*(?:[-*]|\d+[.)]))[ \t]*$/,
  );
  if (!marker) return;
  const lines = before.slice(0, marker.index).trimEnd().split(/\r?\n/);
  let index = lines.length - 1;
  while (index >= 0 && /^\s*(?:[-*\u2022]|\d+[.)])\s+/.test(lines[index]))
    index--;
  if (index < 0 || !lines[index].trim()) return;
  const raw = lines[index];
  // A new application or bidding section ends any earlier scope heading.
  const nearestSection = raw
    .split(/\u2022/)
    .reverse()
    .find((segment) => /:\s*$/.test(segment));
  if (
    nearestSection &&
    /\b(?:proposal|bid|portfolio|application instructions|applying|your reply|you reply|your response|when responding|submit your|your qualifications)\b/i.test(
      nearestSection.split(/[.!?;]/).at(-1)!,
    )
  )
    return { header: "qualifications", intro: "" };
  // A client can introduce a list with a relative clause rather than a
  // noun heading. Keep the prefix for the same exclusion and hedge checks.
  const conversational = nearestSection
    ?.split(/[.!?;]/)
    .at(-1)
    ?.trim();
  if (
    conversational &&
    !/\b(?:if|might|could|optional|instead|consider|example|later|maybe|not|no|avoid|without|would like to discuss|experience|skills|portfolio|proposal|bid|candidate|suggest|discuss|already)\b/i.test(
      conversational,
    )
  ) {
    const intro = conversational.match(
      /^(?:(?:here(?: is|['’]s) )?what (?:i|we)(?:['’]m|['’]re| am| are) looking for|what (?:i|we) (?:need|want|expect) (?:you |the developer )?to (?:build|create|design|deliver|implement|add|develop)(?: (?:in|into|for|on|to) [\w -]{1,50})?)\s*:$/i,
    );
    if (intro) return { header: "deliverables", intro: "" };
  }
  const headings = [
    ...raw.matchAll(
      /\b((?:key |main |core |required |project |essential |primary )?(?:structure|pages|features|modules|functionality|requirements|scope(?: of work)?|objectives|goals|tasks|work items|deliverables|outputs|milestones|needs|qualifications|skills|experience|optional|examples)|acceptance criteria|must[- ]haves?|(?:i|we) (?:need|want|expect) (?:delivered|provided|included|built|completed|designed|created|implemented|developed|produced)|what (?:i|we) need|what you(?:[\x27\u2019]ll| will) (?:build|deliver|do))(?:\s+\([^()]{1,35}\))?(?:\s+(?:are|are clear|i expect|we expect|must include|should include|include|includes))?\s*:?[\t ]*(?=\u2022|$)/gi,
    ),
  ];
  const heading = headings.at(-1);
  if (!heading) return;
  const intro = raw
    .slice(0, heading.index)
    .split(/[.!?;\u2022]/)
    .at(-1)!;
  return { header: heading[1], intro };
}

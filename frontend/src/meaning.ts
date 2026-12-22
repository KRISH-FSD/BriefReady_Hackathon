import type { Item } from "./analysis.ts";
import { taskMentions } from "./tasks.ts";
import { hedged, isBackground } from "./context.ts";

import {
  type Add,
  action,
  modality,
  negative,
  pieces,
  surface,
  people,
} from "./predicates.ts";
import { listedScope, statedWork, explicitPurpose } from "./scopeLists.ts";
export function readRequirement(
  s: string,
  offset: number,
  rows: Item[],
  add: Add,
) {
  if (
    /\b(?:bid|proposal|application) (?:submission )?deadline\b/i.test(s) &&
    !/\b(?:completion|delivery|launch) date\b/i.test(s)
  ) {
    add("Details", "Project metadata", s, offset);
    return true;
  }
  // A printed field, address or placeholder names information, not a new product.
  if (
    /^(?:please )?(?:include|leave|allow|reserve|provide) (?:room|space|a placeholder|a field|fields) for\b/i.test(
      s,
    ) &&
    /\b(?:e-?mail|phone|address|contact|url|fax|telephone)\b/i.test(s) &&
    !negative.test(s) &&
    !modality.test(s) &&
    !hedged.test(s) &&
    !/\b(?:or|build|create|develop|integrate|implement|deploy|launch)\b/i.test(
      s,
    )
  ) {
    add("Details", "Contact fields", s, offset);
    return true;
  }
  if (roleList(s, offset, add)) return true;
  // Candidate qualifications and bid instructions are not project scope.
  if (
    /^(?:(?:the |an )?ideal (?:candidate|freelancer|skills)|(?:required|preferred) (?:skills|experience|qualifications)|when (?:applying|you reply)|(?:please )?(?:send|share|provide) (?:us )?(?:your (?:portfolio|proposal)|examples of (?:similar|past|previous)))/i.test(
      s,
    )
  )
    return true;
  if (
    /^(?:if you(?:['\u2019]ve| have) (?:built|designed|created|worked)|please (?:outline|share|describe|include) (?:your |a )?(?:preferred |recommended |proposed )?(?:tech(?:nology)? stack|development approach|estimated timeline|portfolio|experience|past projects))\b/i.test(
      s,
    ) &&
    !/\b(?:also|deliver|implement|add|create|build|deadline|due by)\b/i.test(s)
  )
    return true;
  if (handoff(s, offset, add)) return true;
  // Leave dated and priced clauses to the timeline and budget readers.
  if (
    /\b(?:by|before|due|deadline|budget|costs?)\s+(?:\d+(?![\d ]+[a-z]{3,})|\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|next |tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|[a-z]{3,9} \d)|[$\u20ac\u20b9\u00a3]\s*\d/i.test(
      s,
    )
  )
    return false;
  if (
    statedWork(s, offset, add) ||
    explicitPurpose(s, offset, add) ||
    listedScope(s, offset, add)
  )
    return true;
  if (
    hedged.test(s) ||
    modality.test(s.replace(/\bwhen \w+ing$/i, "")) ||
    /\b(?:our competitor|example only|previously|used to|already supports|formerly|discussed|proposal only)\b/i.test(
      s,
    )
  )
    return false;
  function fact(
    label: string,
    value: string,
    category = "Details",
    question = "",
  ) {
    add(category, label, value, offset + s.indexOf(value), question);
  }
  if (
    /^(?:we|i) (?:already )?(?:have|own|have supplied)\b/i.test(s) &&
    !negative.test(s) &&
    !/\b(?:need|want|please|must|should|have to)\b/i.test(s) &&
    /\b(?:logo|colours?|colors?|brand assets?|images?|photos?|copy|guidelines?|content|artwork|files?)\b/i.test(
      s,
    )
  ) {
    fact("Existing assets", s, "Inputs");
    return true;
  }
  if (
    /^(?:we|i) (?:do not|don['’]t) have\b/i.test(s) &&
    /\b(?:guidelines?|brand guide|artwork|assets?)\b/i.test(s)
  ) {
    fact("Unavailable asset", s, "Inputs");
    return true;
  }
  if (
    /^without (?:requiring|needing) .*(?:assistance|help|support|knowledge|skills?)$/i.test(
      s,
    )
  ) {
    fact("Self-service constraint", s);
    return true;
  }
  if (
    /^(?:i|we) (?:want|need|require|am looking for|are looking for)\b/i.test(
      s,
    ) &&
    /\bfor (?:my|our|the) existing\b/i.test(s) &&
    !negative.test(s) &&
    !/\bor\b/i.test(s)
  ) {
    const pos = s.search(/\bfor (?:my|our|the) existing\b/i);
    const requested = taskMentions(s.slice(0, pos)).filter(
      (m) => m.role === "requested",
    );
    if (requested.length) {
      for (const m of requested)
        add("Scope", m.label, m.quote, offset + m.start, "", true);
      fact("Existing assets", s.slice(pos), "Inputs");
      return true;
    }
  }
  if (
    /^(?:i|we) (?:am|are) open to (?:suggestions|recommendations)\b/i.test(s) &&
    !negative.test(s)
  ) {
    fact(
      "Open preference",
      s,
      "Details",
      "Which constraints should guide the recommendation?",
    );
    return true;
  }
  const split = s.match(/^(.+?)\s+(rather than|instead of)\s+(.+)$/i);
  if (split && negative.test(split[1])) return false;
  const positive = split?.[1] ?? s;
  if (negative.test(positive)) return false;
  const modal = positive.match(
    /^(.{1,65}?)\s+(?:should|must|shall|needs? to|has to)\s+(.+)$/i,
  );
  const subject = modal?.[1] ?? "";
  const feature = surface.test(subject);
  const actor = people.test(subject);
  const prior = rows
    .slice(rows.findLastIndex((row) => row.speaker !== "client") + 1)
    .filter(
      (r) =>
        r.speaker === "client" &&
        r.task &&
        r.status === "Confirmed" &&
        r.polarity === "include",
    );
  if (
    /^(?:it|they)\b/i.test(subject) &&
    (prior.length !== 1 ||
      rows.at(-1)?.speaker !== "client" ||
      rows.at(-1)?.status !== "Confirmed" ||
      rows.at(-1)?.polarity !== "include")
  )
    return false;
  if (
    isBackground.test(positive) &&
    !/\b(?:match|consistent with|aligned with|follow|reflect)\b/i.test(positive)
  )
    return false;
  if (
    split &&
    (!feature ||
      !modal ||
      !/(?:function|act|serve|operate) as /i.test(positive))
  )
    return false;
  function work(quote: string, label = "Feature", pos = s.indexOf(quote)) {
    add("Scope", label, quote, offset + pos, "", true);
    const current = rows.at(-1)!;
    if (subject) {
      const target = subject
        .replace(/^(?:the|our|each|every|a|an) /i, "")
        .toLowerCase();
      const anchor = prior.filter((r) =>
        r.quote.toLowerCase().endsWith(target),
      );
      if (anchor.length === 1) current.related = [anchor[0].id];
      else if (prior.length === 1 && /^it$/i.test(subject))
        current.related = [prior[0].id];
    }
  }
  const body = modal?.[2] ?? "";
  if (
    feature &&
    /^be (?:easy|simple|straightforward|intuitive) to (?:use|navigate|update)/i.test(
      body,
    )
  ) {
    fact(
      "Usability",
      s,
      "Acceptance",
      "Which user tasks should we test to check ease of use?",
    );
    return true;
  }
  if (actor && /^be able to:\s*-\s+/i.test(body) && !/\bor\b/i.test(body)) {
    const actions = body
      .replace(/^be able to:\s*-\s+/i, "")
      .split(/\s+-\s+/)
      .map(
        (p) =>
          p.split(/\s+(?=(?:A|An|The) [A-Za-z -]+ (?:must|should|shall) )/)[0],
      );
    if (
      actions.length >= 2 &&
      actions.every((p) => action.test(p) && p.length <= 145)
    ) {
      let at = 0;
      for (const p of actions) {
        const pos = s.indexOf(p, at);
        work(p, "User action", pos);
        at = pos + p.length;
      }
      fact("User role", s);
      const role = rows.at(-1)!;
      for (const row of rows.filter((i) => i.task && i.start >= offset))
        row.related = [...(row.related ?? []), role.id];
      return true;
    }
  }
  if (
    feature &&
    /^(?:act|function|serve|operate) as /i.test(body) &&
    !/\bor\b/i.test(body)
  ) {
    const role = body.replace(
      /^(?:act|function|serve|operate) as (?:a |an |the )?/i,
      "",
    );
    work(role, "Deliverable", positive.length - role.length);
    if (split) fact("Exclusion", s.slice(positive.length + 1), "Scope");
    return true;
  }
  if (
    feature &&
    /^(?:look|feel|match|reflect|follow)\b/i.test(body) &&
    /\b(?:brand|branding|logo|palette|colou?rs?|typography)\b/i.test(body)
  ) {
    fact(
      "Design direction",
      s,
      "Details",
      "Which visual references should guide the design and how will you approve it?",
    );
    return true;
  }
  if (
    feature &&
    /^(?:load|open|respond|render|run|perform|work)\b/i.test(body) &&
    /\b(?:quickly|fast|smoothly|instantly|rapidly|slowly)\b/i.test(body) &&
    !/\b(?:add|include|deliver|launch|by|within)\b/i.test(body)
  ) {
    const speed = body.match(
      /^(?:load|open|respond|render|run|perform|work)\s+(?:very )?(?:quickly|fast|smoothly|instantly|rapidly|slowly)\b/i,
    );
    if (speed) {
      fact(
        "Performance target",
        speed[0],
        "Acceptance",
        "What response or load time should we meet, and on which devices and connections?",
      );
      if (/\b(?:browsers?|devices?|desktop|mobile)\b/i.test(body))
        fact(
          "Compatibility",
          s,
          "Details",
          "Which browsers and devices should we test before launch?",
        );
      return true;
    }
  }
  if (
    feature &&
    /\bintegration$/i.test(subject) &&
    /^be (?:available|accessible|visible|enabled)\b/i.test(body) &&
    !/\bor\b/i.test(body)
  ) {
    work(subject);
    fact("Placement", s);
    return true;
  }
  const capability = body.match(
    /^(?:be able to|have the ability to|be allowed to|let (?:\w+ ){0,2}?(?:users|members|staff|visitors|admins|customers)|allow (?:\w+ ){1,3}to|enable (?:\w+ ){1,3}to|make it easy for (?:\w+ ){1,3}to)\s+(.+)$/i,
  );
  if (actor && !capability && pieces(body).length < 2) return false;
  if (!actor && !feature) return false;
  if (
    !capability &&
    !actor &&
    !/^(?:show|display|highlight|send|deliver|save|store|collect|capture|forward|notify|route|generate|sync|process|validate|calculate|refresh)\b/i.test(
      body,
    )
  )
    return false;
  const fullActions = capability?.[1] ?? body;
  const actions = fullActions.split(/\s+such as\s+/i)[0];
  if (
    !action.test(actions) ||
    /\b(?:and\/or|either|until|before|after|except|but|unless|only when)\b/i.test(
      actions,
    )
  )
    return false;
  const alternatives = actions.split(/\s+or\s+/i);
  const parts = pieces(alternatives[0]);
  // An end user can choose between channels. A build-time choice stays unresolved.
  if (
    alternatives.length > 1 &&
    !(
      actor &&
      alternatives.length === 2 &&
      parts.length > 1 &&
      action.test(alternatives[1]) &&
      alternatives.every((p) => /\b(?:via|through|by|using|on)\b/i.test(p))
    )
  )
    return false;
  const list = parts.concat(alternatives.slice(1));
  if (
    list.length === 1 &&
    !actor &&
    !capability &&
    !(/^display\b/i.test(actions) && actions.includes(",")) &&
    taskMentions(s).some(
      (m) => m.role === "requested" && actions.includes(m.quote),
    )
  )
    return false;
  if (
    !list.every(
      (p) => action.test(p) && p.length <= 180 && p.split(/\s+/).length >= 2,
    )
  )
    return false;
  let cursor = positive.length - fullActions.length;
  for (const p of list) {
    const index = s.indexOf(p, cursor);
    cursor = index + p.length;
    const access = p.match(
      /\s+while (?:providing|offering) (.+?)(?: such as |$)/i,
    );
    work(
      access ? p.slice(0, access.index) : p,
      actor ? "User action" : "Feature",
      index,
    );
    if (access) work(access[1], "Feature", index + p.indexOf(access[1]));
  }
  const members = rows.filter((i) => i.task && i.start >= offset);
  fact(actor ? "User role" : "Feature context", s);
  const context = rows.at(-1)!;
  for (const item of members)
    item.related = [...(item.related ?? []), context.id];
  return true;
}

export function alternativeQuestion(s: string) {
  const options = s.match(
    /\b(?:need|want|provide|deliver|choose|include|use|prefer|require|supply|create|add)\s+(.{2,70}?)\s+or\s+(.{2,70}?)(?:\s+(?:to help|so that|explaining|for our|to allow|designed to|intended for)\b|$)/i,
  );
  if (
    !options ||
    /\b(?:and|either|if|maybe|might|possibly|later)\b/i.test(options[1]) ||
    /[<>@]/.test(s) ||
    /,|\b(?:with|using)\b/i.test(options[1]) ||
    /,/.test(options[2])
  )
    return;
  return "Which should we provide: " + options[1] + " or " + options[2] + "?";
}

function handoff(s: string, offset: number, add: Add) {
  // A client commitment can have a dependency. Keep the dependency verbatim.
  if (
    /^(?:once|after) [\w -]{3,42},\s*(?:i|we)(?:['’]ll| will) (?:supply|handle|provide|send|share|deliver)\b/i.test(
      s,
    ) &&
    !negative.test(s) &&
    !hedged.test(s) &&
    !/\b(?:if|maybe|later|or|unless|might)\b/i.test(s)
  ) {
    add("Responsibility", "Content provider", s, offset);
    if (/\b(?:assets?|images?|copy|text|photos?|content|files?)\b/i.test(s))
      add("Inputs", "Content", s, offset);
    return true;
  }
  return false;
}

// The individual actions in a capability list can have different certainty.
function roleList(s: string, offset: number, add: Add) {
  const intro = s.match(
    /^(?:(?:the|our|this) )?[\w-]+(?: [\w-]+){0,3} (?:must|should|shall) (?:allow|enable|let) (?:[\w-]+ ){0,2}[\w-]+(?: to)?:\s*-\s+/i,
  );
  if (
    !intro ||
    negative.test(intro[0]) ||
    modality.test(intro[0]) ||
    hedged.test(intro[0]) ||
    isBackground.test(s)
  )
    return false;
  const entries = s.slice(intro[0].length).split(/\s+-\s+/);
  if (
    entries.length < 2 ||
    !entries.every((p) => action.test(p) && p.length < 160 && !negative.test(p))
  )
    return false;
  let at = intro[0].length;
  for (const entry of entries) {
    const pos = s.indexOf(entry, at);
    const uncertain =
      modality.test(entry) || hedged.test(entry) || /\bor\b/i.test(entry);
    if (uncertain)
      add(
        "Details",
        "Alternative",
        entry,
        offset + pos,
        "Which of these options should users have: “" + entry + "”?",
      );
    else add("Scope", "User action", entry, offset + pos, "", true);
    at = pos + entry.length;
  }
  return true;
}

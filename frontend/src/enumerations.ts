import type { Item } from "./analysis.ts";
import { action, modality, negative, type Add } from "./predicates.ts";
import { hedged, isBackground } from "./context.ts";

// A role may combine actions, choices and fields. Only split at a new
// predicate. A noun list following one predicate keeps its original meaning.
export function capabilityList(
  s: string,
  offset: number,
  rows: Item[],
  add: Add,
) {
  if (
    negative.test(s) ||
    hedged.test(s) ||
    modality.test(s) ||
    isBackground.test(s) ||
    /\b(?:example|proposed|optional|unless|before|until|once|instead|either|portfolio|candidate|applicant|freelancer|ideal skills)\b/i.test(
      s,
    )
  )
    return false;
  const intro = s.match(
    /(?:^|:\s+)(?:the |our |all )?([\w-]+(?: [\w-]+){0,3}?) (?:should|must|shall|need to) (?:be able to|have the ability to)\s+/i,
  );
  if (!intro) return false;
  const at = intro.index! + intro[0].length,
    body = s.slice(at);
  const raw = body.split(/,\s*(?:and\s+)?|\s+and\s+/i);
  const choice =
    /\bor\b/i.test(body) && !/\b(?:via|through|using)\b/i.test(body);
  if ((raw.length < 3 && !choice) || !action.test(raw[0])) return false;
  const predicates: { start: number; end: number }[] = [];
  let cursor = at;
  for (const part of raw) {
    const start = s.indexOf(part, cursor);
    cursor = start + part.length;
    const verb = part.replace(
      /^(?:easily|securely|quickly|also|directly)\s+/i,
      "",
    );
    if (
      action.test(verb) &&
      !/^(?:order|contact|post|upload|payment|request) (?:data|history|details|number|price|information|date|status|type|method|id)\b/i.test(
        verb,
      )
    )
      predicates.push({ start, end: cursor });
    else if (predicates.length) predicates.at(-1)!.end = cursor;
  }
  if (predicates.length < (choice ? 2 : 3)) return false;
  const pieces = predicates.map(({ start, end }) => s.slice(start, end));
  // Keep verbs sharing a trailing object in the same span. refineWork
  // resolves the individual evidence for those verbs in the second pass.
  for (let j = pieces.length - 2; j >= 0; j--) {
    if (
      !pieces[j].includes(" ") &&
      !/^(?:register|login|logout|subscribe|unsubscribe|pay|book|cancel|checkout|sign-up)$/i.test(
        pieces[j],
      )
    ) {
      const next = predicates[j + 1];
      predicates[j].end = next.end;
      pieces[j] = s.slice(predicates[j].start, next.end);
      pieces.splice(j + 1, 1);
      predicates.splice(j + 1, 1);
    }
  }
  if (pieces.some((p) => p.length > 170)) return false;
  const section = s.slice(0, intro.index).split(/:\s*/).at(-1)!;
  const role = rows.length;
  const context = s.slice(intro.index! + intro[0].indexOf(intro[1]));
  add("Details", "User role", context, offset + s.length - context.length);
  if (/^[\w -]{1,40}(?:panel|dashboard|portal|console)$/i.test(section))
    add("Scope", "Feature", section, offset + s.indexOf(section), "", true);
  for (const [i, p] of pieces.entries()) {
    const either =
      /\bor\b/i.test(p) &&
      !/^(?:choose|select|switch between)\b/i.test(p) &&
      !/^(?:(?:easily|also|directly) )?(?:call|text|phone|email|message|chat) or (?:call|text|phone|email|message|chat)\b/i.test(
        p,
      );
    add(
      either ? "Details" : "Scope",
      either ? "Alternative" : "User action",
      p,
      offset + predicates[i].start,
      either ? "Which options should be available for “" + p + "”?" : "",
      !either,
    );
    rows.at(-1)!.related = [role];
  }
  return true;
}

// Embedded data and handover requirements need an explicit relation to the
// requested artifact. Attribute descriptions alone cannot establish new work.
export function statedDeliverables(s: string, offset: number, add: Add) {
  if (
    negative.test(s) ||
    hedged.test(s) ||
    modality.test(s) ||
    isBackground.test(s) ||
    /\b(?:example|proposal|unless|until|might|later|previous|competitor|or)\b/i.test(
      s,
    )
  )
    return false;
  function emit(parts: string[], label = "Feature") {
    let from = 0;
    for (const part of parts) {
      const value = part.trim().replace(/^(?:an?|the) /i, "");
      const pos = s.indexOf(value, from);
      if (pos < 0) throw Error("Invalid list evidence");
      add("Scope", label, value, offset + pos, "", true);
      from = pos + value.length;
    }
    return true;
  }
  const pages = s.match(
    /\b(?:include|add|create|provide|build) (?:dedicated |individual |separate )?(?:pages|sections|screens) for:\s*-\s+(.+)/i,
  );
  if (pages) {
    const parts = pages[1].split(/\s+-\s+/);
    if (parts.length > 1 && parts.every((p) => p.length <= 74))
      return emit(parts, "Page");
  }
  const channel = s.match(
    /^(?:[\w -]{1,35}:\s+)?(?:an? )?(?:[\w-]+ ){0,2}(?:site|website|portal|app|application|dashboard) .+?,\s+(?:allowing|supporting|enabling) (.+)/i,
  );
  if (channel) {
    const activities = channel[1].split(/\s+and\s+|,\s*/i);
    if (activities.length > 1 && activities.every((a) => /\w+ing$/i.test(a)))
      return emit(activities, "User action");
  }
  const work = s.match(
    /^(?:i|we) (?:also )?(?:want|need|require) (?:an? )?((?:[\w-]+ ){0,4}(?:script|tool|pipeline|workflow|macro|utility|application|program|system)) that (.+)/i,
  );
  if (work) {
    const output = work[2].match(
      /(?:^|\band )((?:produce|create|generate|return|write|export|deliver|save)s? .+)$/i,
    );
    if (output) return emit([work[1], output[1]]);
  }
  const goal = s.match(
    /^(?:i|we) (?:also |additionally )(?:need|want|require) (?:an? )?(.{2,70}?) (?:for |focused on |to help |aimed at )/i,
  );
  if (
    goal &&
    /\b(?:setup|configuration|integration|installation|optimisation|optimization|audit|training|deployment|migration|report|module|guide|documentation|review|testing|maintenance)$/i.test(
      goal[1],
    )
  )
    return emit([goal[1]]);
  const service = s.match(
    /^(?:the |our )?(?:backend|system|platform|application|app|service|server) (?:must|should|shall) (?:be .{1,35} with|include|provide|support|have) (.+)$/i,
  );
  if (service && service[1].includes(",")) {
    const parts = service[1].split(/,\s*(?:and\s+)?/i);
    if (
      parts.every((p) =>
        /\b(?:apis?|database|endpoints?|hosting|storage|backups?|reports?|notifications?|authentication|integrations?|payments?|management|tracking|logs?|monitoring|analytics|access|support|controls?|security)$/i.test(
          p,
        ),
      )
    )
      return emit(parts);
  }
  const owner = s.match(
    /^you(?:['’]ll| will| must| should) (?:handle|deliver|provide|prepare|create|supply) (.+)$/i,
  );
  if (owner && owner[1].includes(",")) {
    const parts = owner[1]
      .split(/\s+(?=that |which )/i)[0]
      .split(/,\s*(?:and\s+)?/i);
    if (
      parts.length >= 2 &&
      parts.every(
        (p) =>
          p.length < 130 &&
          !/\b(?:bid|proposal|budget|quote|samples?|portfolio)\b/i.test(p),
      )
    )
      return emit(parts);
  }
  const admin = s.match(
    /(?:^|:\s+)(?:an? |the )?([\w -]{1,35}(?:panel|console|portal|dashboard)) is required to (.+)$/i,
  );
  if (admin && action.test(admin[2])) {
    const parts = admin[2].split(/,\s+and\s+(?=\w+ )/i);
    if (parts.every((p) => action.test(p))) return emit([admin[1], ...parts]);
  }
  const wrap = s.match(
    /^(.+?) (?:will (?:complete|wrap up|finish|round out)|must accompany) (?:the|this) (?:project|work|delivery|handover)/i,
  );
  if (wrap) {
    const parts = wrap[1].split(
      /\s+and\s+(?=(?:an? |short |brief |concise |full |detailed )*(?:documentation|guide|training|manual|walkthrough|instructions|handover|hand-off|tutorial))/i,
    );
    if (
      parts.every((p) =>
        /\b(?:sessions?|training|guides?|documentation|manuals?|handover|instructions|walkthrough|tutorial)\b/i.test(
          p,
        ),
      )
    )
      return emit(parts, "Deliverable");
  }
  return false;
}

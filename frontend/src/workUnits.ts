import { capabilityList, statedDeliverables } from "./enumerations.ts";
import { listHeader } from "./scopeLists.ts";
import type { Item } from "./analysis.ts";
import { hedged, isBackground } from "./context.ts";
import { action, modality, negative, type Add } from "./predicates.ts";

// Split only at top-level separators. Parentheses qualify the preceding noun.
// Keep exact slices, including original whitespace inside each unit.
function members(s: string, separator: RegExp) {
  const mask = s.replace(/\([^()]*\)/g, (p) => "_".repeat(p.length));
  const parts: string[] = [];
  let start = 0;
  for (const match of mask.matchAll(separator)) {
    parts.push(s.slice(start, match.index).trim());
    start = match.index + match[0].length;
  }
  parts.push(s.slice(start).trim());
  return parts;
}
const conjunction =
  /,\s*(?:and\s+)?|\s+(?:and|plus|along with|as well as)\s+/gi;
const artifact =
  /\b(?:pages?|screens?|forms?|flows?|modules?|workflows?|panels?|reports?|files?|assets?|exports?|templates?|artwork|layouts?|graphics?|icons?|logos?|designs?|sheets?|guides?|workshops?|logins?|setups?|gateways?|calculations?|credentials?|controls?|manuals?|guidelines?|instructions?|credentials|documentation|scripts?|code|databases?|dashboards?|portals?|wizards?|editors?|calculators?|trackers?|interfaces?|endpoints?|integrations?|components?|prototypes?|versions?|apps?|applications?|websites?|calendars?|notifications?|alerts?|emails?|messages?|accounts?|records?|feeds?|storage|tools?|UI|API|logic|data|[a-z-]+(?:tion|ment|ing|ance|ability))$/i;
const ambiguity =
  /\b(?:either|alternative|proposed|possible|wish list|subject to|pending|if|might|later|maybe|optional|examples?|suggestions?|provided that|ideally|unless|depending|possibly|as needed|where applicable|such as|can discuss|nice to have|future)\b/i;
const owned =
  /^(?:(?:the|our|my) )?(?:client|customer|staff|team|we|i|company|owner)\s+(?:will|can|must|shall|should|supply|provide|handle|send)\b/i;
function safe(s: string) {
  return (
    s.length > 1 &&
    !negative.test(s) &&
    !hedged.test(s) &&
    !ambiguity.test(s) &&
    !owned.test(s) &&
    !/\b(?:or|current|already|existing|previous|used to|considering|could|may|would|instead|before|until|only when)\b/i.test(
      s,
    )
  );
}
function clean(s: string) {
  return s.trim().replace(/^(?:the|an?)\s+/i, "");
}

// Reuse an exact object for coordinated verbs. E.g. "print and sign forms"
// gives “print” + “forms” and “sign” + “forms”. Do not invent a joined quote.
function sharedVerbs(s: string, capability = false) {
  const m = s.match(
    /^(?:(?:ability|option|able) to )?((?:[\w-]+(?:,\s*(?:(?:and|or) )?| (?:and|or) ))+[\w-]+)\s+(.+)$/i,
  );
  if (!m || (/\bor\b/i.test(m[1]) && !(capability && /, or /i.test(s)))) return;
  const verbs = m[1].split(/,\s*(?:(?:and|or) )?|\s+(?:and|or) /i);
  if (
    verbs.length < 2 ||
    verbs.some((v) => !action.test(v)) ||
    !safe(m[2]) ||
    action.test(m[2]) ||
    m[2].length > 100
  )
    return;
  return { verbs, object: m[2] };
}

export function refineWork(rows: Item[], add: Add) {
  linkRestatements(rows);
  // Visit just the first pass, never recursively promote a derived detail.
  for (const row of rows.slice()) {
    if (
      row.speaker !== "client" ||
      row.status !== "Confirmed" ||
      !row.task ||
      row.polarity !== "include"
    )
      continue;
    const s = row.quote;
    if (negative.test(s) || hedged.test(s) || ambiguity.test(s)) continue;
    const context = rows.find(
      (i) =>
        i.label === "User role" &&
        i.start <= row.start &&
        i.start + i.quote.length >= row.start + s.length,
    );
    const group = sharedVerbs(
      s,
      !!context && /\bwhere .+ can\b/i.test(context.quote),
    );
    let parts: string[] = [];
    if (group) parts = group.verbs;
    else if (safe(s)) {
      if (row.label === "User action" && /,\s+and have\b/i.test(s)) {
        parts = s.split(/,\s+and (?=have\b)/i);
      } else if (row.label === "Feature" && !action.test(s)) {
        // A checklist item can contain several separate deliverables. Attributes
        // (colours, formats, page data etc.) must stay with their parent.
        const nominal = members(s, conjunction);
        const pair = s.match(
          /^(.+?)\s+(\w+(?:tion|ing|ment)) and (\w+(?:tion|ing|ment))$/i,
        );
        if (pair && !/\b(?:and|or|with|for|using|by)\b/i.test(pair[1])) {
          row.task = false;
          row.label = "Work group";
          row.category = "Details";
          for (const v of [pair[2], pair[3]]) {
            const pos =
              row.start +
              (v === pair[2] ? pair[1].length + 1 : s.length - v.length);
            add("Scope", "Shared subject", v, pos, "", true);
            const child = rows.at(-1)!;
            child.speaker = "client";
            child.related = [row.id];
            child.evidence!.push({
              sourceId: "request",
              quote: pair[1],
              start: row.start,
              end: row.start + pair[1].length,
            });
            child.key = JSON.stringify([child.key, pair[1]]);
          }
          continue;
        }
        const withParts = members(s, /\s+(?:with|including)\s+/gi);
        if (
          nominal.length > 1 &&
          nominal.every(
            (v) => artifact.test(v) && v.includes(" ") && !/\bwith\b/i.test(v),
          )
        )
          parts = nominal;
        else if (withParts.length === 2 && artifact.test(withParts[0])) {
          const rest = members(withParts[1], conjunction);
          if (rest.every((v) => artifact.test(v) && v.split(/\s+/).length > 1))
            parts = [withParts[0], ...rest];
        }
      }
    }
    if (parts.length < 2 || parts.some((p) => !safe(p))) continue;
    row.task = false;
    row.category = "Details";
    row.label = "Work group";
    let cursor = 0;
    for (const part of parts) {
      const start = s.indexOf(part, cursor);
      cursor = start + part.length;
      const phrase = clean(part);
      add(
        "Scope",
        group ? "Shared action" : "Feature",
        phrase,
        row.start + start + part.indexOf(phrase),
        "",
        true,
      );
      const current = rows.at(-1)!;
      current.speaker = "client";
      current.related = [row.id, ...(row.related ?? [])];
      if (group) {
        const start = row.start + s.length - group.object.length;
        current.evidence!.push({
          sourceId: "request",
          quote: group.object,
          start,
          end: start + group.object.length,
        });
        current.key = JSON.stringify([current.key, group.object]);
      }
    }
  }
}

const instructions =
  /^(?:(?:please|just|also|kindly) )*(?:send|deliver|provide|create|prepare|include|package|supply|hand over|export|design|build|develop|implement)\s+/i;
const purpose =
  /\s+(?:so (?:that )?(?:i|we|you|my|our|the|they)|to (?:help|ensure|allow|enable|support|manage|use|confirm|make|match)|that (?:tie|connect|link)|ready for)\b/i;

export function readExtended(
  s: string,
  offset: number,
  source: string,
  rows: Item[],
  add: Add,
) {
  // The owner, language, revision and question gates run in analysis first.
  if (
    s.length < 5 ||
    s.length > 1200 ||
    hedged.test(s) ||
    /^(?:me|designer|freelancer|vendor|my client):/i.test(s)
  )
    return false;
  const before = source.slice(0, offset);
  const bullet = /[\u2022*-]\s*$/.test(before);
  const listInfo = listHeader(source, offset);
  const list =
    listInfo &&
    !/acceptance|optional|qualification|example|skills|experience/i.test(
      listInfo.header,
    ) &&
    !negative.test(listInfo.intro) &&
    !modality.test(listInfo.intro) &&
    !ambiguity.test(listInfo.intro) &&
    !isBackground.test(listInfo.intro);
  if ((bullet || listInfo) && !list) return false;
  const work = (v: string, label = "Feature", at = 0) => {
    const q = clean(v),
      pos = s.indexOf(q, at);
    if (pos < 0 || !q) throw Error("Invalid work span");
    add("Scope", label, q, offset + pos, "", true);
  };
  const fact = (label: string, v: string, category = "Details") =>
    add(category, label, v, offset + s.indexOf(v));
  const ask = (v: string) =>
    add(
      "Details",
      "Alternative",
      v,
      offset + s.indexOf(v),
      "Which option should we use for “" + v + "”?",
    );
  function emit(parts: string[], label = "Feature") {
    let cursor = 0;
    for (const part of parts) {
      work(part, label, cursor);
      cursor = s.indexOf(part, cursor) + part.length;
    }
  }

  // An explicit request may introduce its objects after an introductory
  // clause. Limit this path to complete, parallel noun phrases.
  const request = s.match(
    /^(?:for [\w -]{1,38},\s*)?(?:i|we)(?:['’]ll| will)? (?:just )?(?:need|require|want) (?:the )?(?:following(?: [\w-]+)?\s*:\s*|(?:[\w-]+ ){1,4}(?:created|built|developed|implemented|designed)\s*:\s*|usual |standard )/i,
  );
  if (
    request &&
    !list &&
    safe(s) &&
    !modality.test(s) &&
    !isBackground.test(s)
  ) {
    const objects = members(
      s.slice(request[0].length),
      /,\s*(?:(?:and|plus)\s+)?|\s+(?:and|plus)\s+/gi,
    );
    if (
      objects.length >= 2 &&
      objects.every(
        (o) =>
          o.length <= 90 &&
          /^[\w -]+(?:\s*\((?:i|we) (?:will|can) [\w -]+\))?$/i.test(o) &&
          !/\b(?:proposal|terms|samples?|estimate|timeline|cost|quote|skills|portfolio|pricing|references?|experience|candidate|freelancer|when|where|unless|before|after|should|please|etc)\b/i.test(
            o,
          ),
      )
    ) {
      let cursor = request[0].length;
      for (const part of objects) {
        work(part.replace(/\s*\(.+$/, ""), "Feature", cursor);
        cursor = s.indexOf(part, cursor) + part.length;
      }
      return true;
    }
  }
  // Explicit passive commissions and enumerated obligations. Preserve complete
  // noun compounds instead of matching a known noun inside an unfamiliar one.
  if (
    !list &&
    safe(s) &&
    !isBackground.test(s) &&
    !modality.test(s) &&
    !/\b(?:bidder|freelancer|applicant|candidate|quotation|previous|example|suggested|would|should be able|ideally|estimate|pricing|optional|experience|portfolio|prior|existing|already|if|except|preferably|desired|deadline|may|must be able|not|never|future)\b/i.test(
      s,
    )
  ) {
    const passive = s.match(
      /^(?:the |a |an )?([\w-]+(?: [\w-]+){0,5}) (?:must|shall|should) be (?:built|implemented|developed|created|designed|delivered|integrated|added|provided)$/i,
    );
    if (
      passive &&
      !/\b(?:we|i|client|team|you|budget|portfolio|bid|candidate|requirements?|project|payment|contract|price|files supplied|brief|proposal|information|deadline|time|days?|weeks?|everything|anything|something|it|this|they|that|these|those|content|assets|materials|by|or|and|to)\b/i.test(
        passive[1],
      )
    ) {
      work(passive[1], "Deliverable");
      return true;
    }
    const imperative = s.match(
      /^(?:please |kindly )?(?:implement|configure|enable|include|add|support|integrate|provide|create|develop|design|build|deliver)\s+/i,
    );
    if (
      imperative &&
      !/\b(?:client|freelancer|estimate|references?|proposal|portfolios?|bids?|samples?|prices?|costs?|timeline|experience|available|please|deadline|budget|examples?|terms|payment terms|skills?|your|my|our|them|it|this|that|those|these|also|can|could|more|details|etc|before|after|first|later|asap|needed|done|ready)\b/i.test(
        s.slice(imperative[0].length),
      )
    ) {
      const parts = members(s.slice(imperative[0].length), conjunction);
      // Coordination of parallel nominal compounds. Avoid splitting shared
      // heads, prepositional phrases, embedded predicates and alternatives.
      if (
        parts.length >= 2 &&
        parts.every(
          (p) =>
            /^[a-z][\w-]*(?: [a-z][\w-]*){1,4}$/i.test(clean(p)) &&
            !action.test(clean(p)) &&
            !/\b(?:a|an|the|for|from|in|on|to|of|as|by|with|at|into|like|via|using|under|about|which|where|that|within|without|only|is|are|has|all|each|will|should|must|shall|then|per|such|during|through|out|when)\b/i.test(
              clean(p),
            ),
        )
      ) {
        let cursor = imperative[0].length;
        for (const part of parts) {
          work(part, "Feature", cursor);
          cursor = s.indexOf(part, cursor) + part.length;
        }
        return true;
      }
    }
    const intro = s.match(
      /^(?:the |our )?(?:[a-z-]+ ){0,2}(?:platform|system|application|app|portal|site|website|solution|tool|dashboard|software) (?:must|shall|should) (?:include|provide|offer|support|contain|have)\s+/i,
    );
    if (intro && !/\bnew\b/i.test(intro[0])) {
      const body = s.slice(intro[0].length);
      const parts = members(body, conjunction);
      if (
        parts.length >= 2 &&
        parts.every(
          (v) =>
            /^[\w-]+(?: [\w-]+){0,5}$/.test(v) &&
            !/\b(?:by|when|where|while|than|from|for|on|as|with|to|across|that|which|such|including|using|via|between|under|only|all|each|per|any|must|should|shall|the following|etc)\b/i.test(
              v,
            ),
        ) &&
        !parts.some((v) => action.test(v))
      ) {
        let cursor = intro[0].length;
        for (const part of parts) {
          work(part, "Feature", cursor);
          cursor = s.indexOf(part, cursor) + part.length;
        }
        return true;
      }
    }
  }

  if (
    !list &&
    (capabilityList(s, offset, rows, add) || statedDeliverables(s, offset, add))
  )
    return true;

  if (list && !/^(?:we|you|our|my|client|customer|i)\b/i.test(s)) {
    const recurring = s.match(
      /^(.+?)\s+(?:so (?:that )?when|whenever|that activates when|triggered when)\b/i,
    );
    if (
      recurring &&
      safe(recurring[1]) &&
      !negative.test(s) &&
      !ambiguity.test(s)
    ) {
      work(recurring[1]);
      fact("Feature context", s);
      return true;
    }
    const parts = members(s, /\s+plus\s+/gi);
    if (
      parts.length === 2 &&
      safe(parts[0]) &&
      /^(?:an? )?optional\b/i.test(parts[1]) &&
      !negative.test(parts[1])
    ) {
      work(parts[0]);
      add(
        "Details",
        "Possible scope",
        parts[1],
        offset + s.indexOf(parts[1]),
        "Is this optional item needed for the first delivery?",
      );
      return true;
    }
    // Separate the required primary task from a negative purpose, examples
    // and stylistic qualifications. A condition on the request is never cut.
    const leading = s.split(/\s+so (?!that (?:only|if|unless)\b)/i)[0];
    const link = leading.match(
      /^(?:integrate|connect|link|build|create|add)\s+(.+?)\s+(?:that |which )?(?:feeds? into|connects? to|syncs? with|linked to|connected to|writes? to)\s+(.+)$/i,
    );
    if (link && safe(leading) && !modality.test(s) && !isBackground.test(s)) {
      const parts = [...members(link[1], conjunction), link[2]];
      if (parts.every((v) => artifact.test(v)) && parts.length > 2) {
        emit(parts);
        fact("Feature context", s);
        return true;
      }
    }
    const ranges = s.match(
      /^(?:create|build|add|produce|design) (.+?) for (?:each|every|all) (.+?), with (.+)$/i,
    );
    if (
      ranges &&
      safe(ranges[1]) &&
      safe(ranges[3]) &&
      !modality.test(s) &&
      !negative.test(s)
    ) {
      const parts = members(ranges[3], conjunction);
      if (
        parts.length > 1 &&
        parts.every((p) => p.length < 70) &&
        parts.some((p) =>
          /\b(?:gallery|form|feed|calculator|chart|table|pricing|booking|map|filters?|search|checkout)$/i.test(
            p,
          ),
        )
      ) {
        work(s.split(/,\s+with\b/i)[0]);
        emit(
          parts.filter((p) =>
            /\b(?:gallery|form|feed|calculator|chart|table|pricing|booking|map|filters?|search|checkout)$/i.test(
              p,
            ),
          ),
        );
        fact("Feature context", s);
        return true;
      }
    }
    const direction = s.match(
      /^(?:please )?(?:(?:design|plan) and )?(?:design|develop|build|auto-generate|generate|implement|integrate|configure|create|install|deliver|provide|supply|set up|add|include)\s+(.+)$/i,
    );
    if (
      direction &&
      !ambiguity.test(s) &&
      !negative.test(s) &&
      !isBackground.test(s)
    ) {
      const body = direction[1].split(
        /\s+(?:so|so that|to allow|to enable|to help|ready for|for every)\s+/i,
      )[0];
      const group = members(body, conjunction);
      if (
        group.length >= 2 &&
        group.every(
          (p) =>
            safe(p) &&
            /\b(?:pages?|apps?|portals?|screens?|analytics|SEO|widgets?|forms?|menus?|login|search|checkout|reports?|modules?|tools?|features?|tracking|notifications?|setup|apis?|integrations?|support|calendars?|view|gallery|blog|dashboards?)$/i.test(
              p,
            ),
        )
      ) {
        emit(group);
        return true;
      }
    }
    if (
      !ambiguity.test(s) &&
      !negative.test(s) &&
      /\([^()]*\bor\b[^()]*\)/i.test(s) &&
      parts.length > 1
    ) {
      const extra = parts.map((p) => p.replace(/\s+\([^()]*\)/, "").trim());
      if (
        extra.every(
          (p) => s.includes(p) && safe(p) && p.length > 3 && p.length < 100,
        )
      ) {
        emit(extra);
        ask(s.match(/\([^()]*\bor\b[^()]*\)/i)![0]);
        return true;
      }
    }
  }
  // An outcome in a demonstrated workflow is different from a tentative
  // implementation choice. Keep the outcome, leave the mechanisms open.
  if (
    !modality.test(s) &&
    !negative.test(s) &&
    !ambiguity.test(s) &&
    /\b(?:flow|workflow|process|journey|sequence)\b.{0,45}:/i.test(s)
  ) {
    const effect = s.match(
      /\b(?:the |a |an )?[\w-]+(?: [\w-]+)? (?:receives?|gets?|is sent|is shown|is notified)\b[^,;]{2,110}$/i,
    );
    if (
      effect &&
      safe(effect[0]) &&
      !isBackground.test(s) &&
      rows.some((i) => i.task && i.speaker === "client")
    ) {
      work(effect[0], "User action");
      fact("Feature context", s);
      return true;
    }
  }

  // A modifier like "only" may restrict platforms even though the parent
  // remains an explicit requirement. Accept capability lists under a role.
  if (list && !negative.test(s) && !ambiguity.test(s)) {
    const option = s.match(
      /^(.+?) with (?:an? |basic |the )*(?:ability|option|facility|functionality|support) to (.+)$/i,
    );
    if (
      option &&
      safe(option[1]) &&
      !modality.test(option[2]) &&
      !/\b(?:either|one of)\b/i.test(s)
    ) {
      const variants = option[2].split(/\s+or\s+/i);
      if (variants.every((p) => action.test(p))) {
        work(s);
        return true;
      }
    }
    if (
      /^(?:one|two|three|a|\d+)\s+(?:rounds?|hours?|days?|weeks?|months?)\s+of\b/i.test(
        s,
      ) &&
      safe(s)
    ) {
      work(s);
      return true;
    }
  }

  // Parse explicit non-functional requirements and concrete work separately.
  const essential = s.match(
    /^(.+?) (?:is|are) (?:essential|mandatory|required|a must)\b/i,
  );
  if (
    essential &&
    !negative.test(s) &&
    !modality.test(s) &&
    !ambiguity.test(s)
  ) {
    const parts = members(essential[1], conjunction);
    const deliver = parts.filter((p) =>
      /\b(?:optimisation|optimization|implementation|migration|translation|integration|testing|copywriting|training|documentation|automation|locali[sz]ation|installation|deployment|configuration|audit|conversion|validation|support|redesign)$/i.test(
        p,
      ),
    );
    if (deliver.length && parts.length > 1 && parts.every(safe)) {
      emit(deliver);
      add(
        "Acceptance",
        "Quality criteria",
        s,
        offset,
        "What tests or examples would show these requirements are met?",
      );
      return true;
    }
  }
  const objective = s.match(
    /\b(?:project|scope|brief) (?:centres|centers|focuses) on (?:creating|building|designing|providing|delivering) .+? with (.+)$/i,
  );
  if (objective && safe(s)) {
    const parts = members(objective[1], conjunction).filter((v) =>
      /\b(?:navigation|search|filtering|authentication|checkout|support|booking|tracking|registration|payments|reporting|messaging|scheduling)$/i.test(
        v,
      ),
    );
    if (parts.length) {
      emit(parts);
      fact("Feature context", s);
      return true;
    }
  }
  const self = s.match(
    /\b(?:easy|possible|simple|straightforward) for (?:me|us|our \w+|users|staff) to (.+)$/i,
  );
  if (
    self &&
    action.test(self[1]) &&
    safe(self[1]) &&
    /\b(?:as long as|provided that|must be|needs to be|should be)\b/i.test(s) &&
    !negative.test(s) &&
    !ambiguity.test(s) &&
    !isBackground.test(s)
  ) {
    work(self[1], "User action");
    if (/\bor\b/i.test(s))
      ask(
        s.slice(0, self.index).split(/\s+(?:as long as|provided that)\b/i)[0],
      );
    return true;
  }

  if (list && !negative.test(s) && !modality.test(s) && !hedged.test(s)) {
    const variants = s.match(
      /^(.+?)\s*,?\s+plus\s+(.+?\b(?:variants|versions|variations|sizes|formats))$/i,
    );
    if (variants && safe(variants[1]) && safe(variants[2])) {
      emit([variants[1].replace(/,$/, ""), variants[2]]);
      return true;
    }
    const pair = s.match(
      /^(.+?(?:palette|guidelines?|identity|templates?|assets?|rules|graphics|photos|photography|illustrations?|icons?|files)) and (.+?(?:set|templates?|files?|assets?|guidelines?|system))(?: that | for |$)/i,
    );
    if (pair && safe(pair[1]) && safe(pair[2])) {
      emit([pair[1], pair[2]]);
      fact("Feature context", s);
      return true;
    }
  }
  // A required deliverable remains work even when a tool, format or mechanism is open.
  if (list && !negative.test(s) && !ambiguity.test(s)) {
    const combined = members(s.split(purpose)[0], /\s+plus\s+|,\s+plus\s+/gi);
    if (
      combined.length > 1 &&
      combined.some((p) => /\bor\b/i.test(p)) &&
      combined.every(
        (p) => /\bor\b/i.test(p) || artifact.test(p.replace(/\s*\(.+\)$/, "")),
      )
    ) {
      for (const p of combined) {
        const clause = p.match(/^(.+?\bor\b.+?) that (.+)$/i);
        if (clause && safe(clause[2]) && action.test(clause[2])) {
          work(clause[2]);
          ask(clause[1]);
        } else if (/\bor\b/i.test(p)) ask(p);
        else if (safe(p)) work(p);
      }
      return true;
    }
  }
  // Identify a positive instruction to change an existing resource. Never
  // reinterpret a request to omit a feature as a new deliverable.
  const change = s.match(
    /^(?:please )?(?:revise|refresh|clean up|improve|update|modify|rework|moderni[sz]e|upgrade|redesign|refactor)\b.{2,90}?\bby (.+)$/i,
  );
  if (
    change &&
    !negative.test(s.replace(/\bno longer\b/gi, "")) &&
    !ambiguity.test(s) &&
    !/\b(?:or|could|should we)\b/i.test(s)
  ) {
    const steps = members(change[1], conjunction);
    if (steps.length > 1 && steps.every((v) => /^\w+ing\s+\S+/i.test(v))) {
      emit(steps);
      fact("Feature context", s);
      return true;
    }
  }
  const commissioned = s.match(
    /\b(?:complete with|with|including|plus)\s+(.{2,80}?) (?:you(?:['’]ll| will| must| should)|to be) (?:create|write|prepare|supply|design|provide|produce|develop|deliver)\w*\b/i,
  );
  if (commissioned && list && action.test(s) && safe(s)) {
    const parent = s.slice(0, commissioned.index).replace(/,\s*$/, "").trim();
    if (parent) {
      work(parent);
      work(commissioned[1]);
      fact("Feature context", s);
      return true;
    }
  }
  // Enhancements to an owned system are not another build of that system.
  if (
    /^(?:we|i) (?:want|need|require)\b.{0,50}\b(?:enhancements?|changes?|improvements?|upgrades?|fixes?) (?:added )?(?:to|on|for) (?:our|my|the) (?:in-house|existing|current|old)\b/i.test(
      s,
    ) &&
    !negative.test(s) &&
    !ambiguity.test(s)
  ) {
    fact("Existing system", s);
    return true;
  }
  // Keep design alternatives open. A named destination and a
  // workflow can be distinct tasks even when the sentence uses one modal.
  const destination = s.match(
    /^(?:(?:additionally|also|furthermore),? )?(?:it|the [\w-]+) (?:should|must|shall) (?:have|offer|include|provide) (.+?) for ([\w-]+) to (.+)$/i,
  );
  if (
    destination &&
    safe(s) &&
    !modality.test(s) &&
    sharedVerbs(destination[3])
  ) {
    work(destination[1]);
    work(destination[3], "User action");
    fact("Feature context", s);
    return true;
  }
  const goal = s.match(
    /^(?:for [^,]+, )?(?:we|i) (?:need|want|require) (.+?) plus (.+)$/i,
  );
  if (goal && safe(s) && !isBackground.test(s)) {
    const pair = [
      goal[1].split(/\s+that\b/i)[0],
      goal[2].replace(/^(?:a|an) /i, ""),
    ];
    if (
      pair.every(
        (v) =>
          /\b(?:\w+(?:tion|ing|ment|s)|layout|template|account|workflow|integration|feature|page|form)$/i.test(
            v,
          ) && v.split(" ").length > 1,
      )
    ) {
      emit(pair);
      fact("Feature context", s);
      return true;
    }
  }
  // Return periods, rental terms and retention windows describe behaviour.
  if (
    /\b(?:are|is|must be|should be) (?:returned|renewed|deleted|retained|archived|stored|kept|billed|refunded)\b.{0,30}\d+ (?:days?|months?|years?|weeks?)\b/i.test(
      s,
    ) &&
    !negative.test(s) &&
    !/\b(?:if|maybe|might|possibly|unless)\b/i.test(s)
  ) {
    fact("Operating period", s);
    return true;
  }
  if (
    /\b(?:must|shall|will) (?:be (?:given|granted)|retain|have) (?:full )?access to\b/i.test(
      s,
    ) &&
    safe(s) &&
    !/\b(?:users?|employees?|visitors?|admins?)\b/i.test(s)
  ) {
    const files = s.match(/\baccess to (?:the )?(.+?)(?:\s+and |\s+for |$)/i);
    if (
      files &&
      /\b(?:source|code|artwork|files|credentials|repository|assets)\b/i.test(
        files[1],
      )
    ) {
      work(files[1], "Deliverable");
      fact("Handover", s);
      return true;
    }
  }

  // Format / implementation choices don't cancel the explicitly requested parent.
  const aside = s.match(/^(.+?)\s+(\([^()]+\))$/);
  if (
    list &&
    aside &&
    safe(aside[1]) &&
    artifact.test(aside[1].split(/\s+(?:only|on|in|via|using)\b/i)[0])
  ) {
    if (/^\((?:no|without|excluding)\b/i.test(aside[2])) {
      work(aside[1], "Deliverable");
      fact("Exclusion", aside[2], "Scope");
      return true;
    }
    if (/\bor\b/i.test(aside[2]) && !negative.test(aside[2])) {
      work(aside[1]);
      ask(aside[2]);
      return true;
    }
  }
  if (
    list &&
    /^(.+?)\s+(?:as|in|using|via|through|with)\s+.+\bor\b/i.test(s) &&
    !negative.test(s) &&
    !ambiguity.test(s)
  ) {
    const parent = s.split(/\s+(?:as|in|using|via|through|with)\s+/i)[0];
    if (artifact.test(parent) && safe(parent)) {
      work(parent);
      ask(s.slice(parent.length).trim());
      return true;
    }
  }

  // Existing modules count as work only with an explicit instruction to finish them.
  const progress = s.match(
    /\b(?:in progress|partially (?:built|complete|implemented)|unfinished)\s+(?:include|are|comprise|consist of)\s+(.+)$/i,
  );
  if (
    progress &&
    !negative.test(s) &&
    !ambiguity.test(s) &&
    /\b(?:complete|finish|wrap(?:ped)? up|finali[sz]e)\b/i.test(
      before.split(/[.!?]/).slice(-2).join(" "),
    ) &&
    (!rows.length || rows.at(-1)?.speaker === "client") &&
    !rows.at(-1)?.conflict
  ) {
    const parts = members(progress[1], /,\s*(?:and\s+)?/gi);
    if (parts.length >= 2 && parts.every((p) => safe(p) && artifact.test(p))) {
      emit(parts);
      fact("Work in progress", s);
      return true;
    }
  }
  const missing = s.match(
    /^(?:what(?:'s| is) (?:still )?(?:missing|left|required) is|(?:we|i) (?:also |still )?(?:need|require) (?:the )?following:)\s+(.+)$/i,
  );
  if (
    missing &&
    safe(s) &&
    rows.some((r) => r.label === "Work in progress" || r.task)
  ) {
    const parts = members(missing[1].split(purpose)[0], conjunction);
    if (parts.length > 1 && parts.every((t) => artifact.test(t))) {
      emit(parts);
      return true;
    }
  }

  // Preserve alternatives within handover lists without losing their siblings.
  if (instructions.test(s) && !negative.test(s) && !ambiguity.test(s)) {
    const body = s.replace(instructions, "").split(purpose)[0];
    const parts = members(body, conjunction).map((p) =>
      p.replace(instructions, ""),
    );
    if (
      parts.length >= 2 &&
      parts.every(
        (p) => artifact.test(p) && p.includes(" ") && !owned.test(p),
      ) &&
      (parts.some((p) => /\bor\b/i.test(p)) ||
        /\b(?:provide|package|hand over|along with|supply)\b/i.test(s))
    ) {
      let at = 0;
      for (const p of parts) {
        if (/\bor\b/i.test(p)) ask(p);
        else if (safe(p)) work(p, "Deliverable", at);
        at = s.indexOf(p, at) + p.length;
      }
      return true;
    }
  }

  // Distinguish a requested self-service workflow from a client-supplied asset.
  const ability = s.match(
    /^(?:then )?(?:i|we) (?:want|would like|need) to (?:be able to|have the ability to)\s+(.+)$/i,
  );
  const enable = s.match(
    /^(?:i|we) (?:need|want) .{1,65}?\s+so (?:that )?(?:i|we|users|staff) can\s+(.+)$/i,
  );
  const delegated = s.match(/^you\s+(.+?)$/i);
  const body = (ability ?? enable ?? delegated)?.[1];
  if (
    body &&
    !negative.test(s) &&
    !ambiguity.test(body) &&
    !isBackground.test(s) &&
    !/\b(?:may|might|please quote|if|later|unless|proposal|portfolio)\b/i.test(
      body,
    )
  ) {
    if (ability && sharedVerbs(body)) {
      work(body, "User action");
      fact("User role", s);
      return true;
    }
    const parts = members(
      body.split(/\s+so (?:that )?(?:i|we) can\b/i)[0],
      /(?:,\s*(?:and )?|\s+and )(?=(?:publish|showcase|manage|maintain|verify|test|run|import|export|create|download|upload|track|schedule|review|edit|approve)\b)/gi,
    );
    const actions = parts.filter((p) =>
      /^(?:enter|scan|match|publish|manage|maintain|showcase|track|upload|download|edit|create|approve|record|print|review|receive|compare|run|verify|test|monitor|schedule|share|view|export|import|register|log|click|access)\b/i.test(
        p,
      ),
    );
    if (
      actions.length &&
      actions.every(
        (p) =>
          p.includes(" ") &&
          p.length <= 175 &&
          !/\b(?:or|if)\b/i.test(p.replace(/\d+\s+or\s+\d+/gi, "")),
      )
    ) {
      emit(actions, "User action");
      fact("User role", s);
      return true;
    }
  }
  return false;
}

// Retain every source mention, but do not count a bare name twice when the
// client later gives its specific handoff form. Never merge distinct variants.
function linkRestatements(rows: Item[]) {
  const work = rows.filter(
    (i) =>
      i.task &&
      i.status === "Confirmed" &&
      i.speaker === "client" &&
      i.polarity === "include",
  );
  for (const row of work) {
    const name = row.quote.toLowerCase();
    if (
      !/^(?:[a-z-]+ ){0,2}(?:logo|card|website|portal|application|brochure|dashboard|poster|manual|report|flyer|template|app|catalogue|store|presentation|platform)$/.test(
        name,
      )
    )
      continue;
    const candidates = work.filter((i) => {
      if (
        i.start <= row.start ||
        i.label !== "Feature" ||
        !i.task ||
        /\b(?:second|another|separate|different|alternate|alternative|other|additional|two|\d+)\b/i.test(
          i.quote,
        )
      )
        return false;
      const detailed = i.quote
        .toLowerCase()
        .split(/(?:\s+\(|\s+(?:on|in|with|as|for)\s+)/)[0]
        .replace(/\s+(?:artwork|files|design|layout)$/, "");
      if (!detailed.endsWith(name)) return false;
      const prefix = detailed.slice(0, -name.length).trim();
      return (
        !prefix ||
        /^(?:(?:final|main|primary|fully|complete|finished|working|tested|live|responsive|print-ready|editable)[ ,]*)+$/i.test(
          prefix,
        )
      );
    });
    if (candidates.length !== 1) continue;
    const target = candidates[0];
    if (
      rows.some(
        (i) =>
          i.start > row.start &&
          i.start < target.start &&
          (i.speaker !== "client" || i.polarity === "exclude"),
      )
    )
      continue;
    if (
      rows.some(
        (i) => i.polarity === "exclude" && i.quote.toLowerCase().includes(name),
      )
    )
      continue;
    row.task = false;
    row.label = "Deliverable context";
    row.related = [target.id];
  }
}

export type Speaker = "client" | "reviewer" | "unknown";
const headings =
  /^(?:(?:here(?: is|['’]s) )?what (?:i|we)(?:['’]m|['’]re| am| are) looking for|(?:here is )?what (?:i|we) (?:need|want|expect)(?: (?:delivered|created|provided|completed|built|designed|implemented))?|[\w -]+ (?:must|should|shall) (?:allow|enable|let) [\w -]+|(?:the |main |key |required )?(?:[a-z-]+ ){0,2}(?:pages|screens|sections|features|reports?|workbooks?|dashboards?|deliverables|requirements|modules|app|platform|system|website|site|portal) (?:must|should|will|shall) (?:include|contain|cover|have|support|show)|(?:ideal|required|preferred|desired)?\s*(?:skills(?: and experience)?|experience|qualifications)|(?:business |project |main |primary )?(?:objectives?|goals?|purpose)|(?:applicant|candidate) requirements|(?:issue|publication|submission|start|completion|target|due) date|(?:project|estimated|total|client|maximum|target) (?:budget|deadline|description|overview|goals|scope|requirements|deliverables)|scope of work|(?:customer|admin|user|client|vendor|seller|staff|manager|driver|merchant|restaurant|provider) (?:portal|app|panel|dashboard|console|area)|(?:(?:key|core|main|required|essential|project|primary) )?(?:features|requirements|deliverables|objectives|tasks|modules|outputs|goals|functionality|must[- ]haves?)|features?|deadline|scope|pages?|budget|design|requirements?|content|notes?|delivery|timeline|acceptance criteria|https?|deliverables?|goal|constraints?|contact|phone|email|date|revisions?|milestones?)$/i;

// Maintain a same-length segmentation view. All quotes come from the original.
export function* clauses(text: string) {
  let speaker: Speaker = "client";
  let forwarded = false;
  let hiring = false;
  for (const row of text.matchAll(/[^\r\n]+/g)) {
    // One UTF-16 unit in, one out. Only the segmentation view is normalized.
    const line = row[0]
      .replace(/[\t\u00a0\u202f]/g, " ")
      .replace(/[！；？。]/g, (mark) =>
        mark === "！" ? "!" : mark === "？" ? "?" : mark === "；" ? ";" : ".",
      );
    if (/forwarded message/i.test(line)) forwarded = true;
    const header = line.match(
      /^\s*(?:(?:\[[^\]]{1,45}\]|\d[\d/:., -]*(?:am|pm)?)\s*(?:-\s*)?)?([\p{L}][\p{L} ._-]{0,32}):\s*/iu,
    );
    let from = 0;
    if (header && !headings.test(header[1]) && !/\bhttps?$/i.test(header[1])) {
      hiring = false;
      speaker = /^(client|customer)$/i.test(header[1])
        ? "client"
        : /^(me|freelancer|builder)$/i.test(header[1])
          ? "reviewer"
          : "unknown";
      from = header[0].length;
    }
    if (
      hiring &&
      /^\s*(?:(?:key|main|project|core|technical|functional|design) )?(?:requirements|deliverables|features|scope|timeline|budget|deadline|acceptance criteria|responsibilities|project description|objectives?|goals?)\s*:/i.test(
        line,
      )
    )
      hiring = false;
    const owner = forwarded || /^\s*>/.test(line) ? "unknown" : speaker;
    const mask = line
      .slice(from)
      .replace(/^(\s*)(?:[-*]|\d+[.)])(?=\s)/, (p) => " ".repeat(p.length))
      .replace(
        /(?:https?:\/\/|www\.)[^\s]+|[\w.+-]+@[\w.-]+|\b(?:e\.g|i\.e|a\.s\.a\.p)\.|\d+\.\d+/gi,
        (m) =>
          /^(?:https?:|www\.)/i.test(m)
            ? m.replace(/[.!?;](?=.)/g, "_")
            : m.replace(/[.!?;]/g, "_"),
      );
    for (const part of mask.matchAll(/[^.!?;•]+/g)) {
      const question = mask[part.index + part[0].length] === "?";
      let cursor = 0;
      // Flattened job-board lists may lose the break before the next sentence.
      // Only split a bullet at a fresh subject and a finite request predicate.
      const segments =
        mask[part.index - 1] === "\u2022"
          ? part[0].split(
              /(?<=[a-z)])\s+(?=(?:(?:I|We) (?:want|need|have|expect|require|will)\b|(?:A|An|The) [a-z][\w-]*(?: [\w-]+){0,9} (?:will|must|should)\b|(?:Users|Clients|Customers|Members|Staff|Visitors|Guests|Sellers|Buyers) (?:must|should)\b))/,
            )
          : [part[0]];
      const fields = segments
        .flatMap((seg) =>
          seg.split(
            /\s+(?=(?:Project (?:Description|Overview|Scope|Budget)|(?:Main|Core|Key) Features Required|Skills Required|Additional Notes|Deliverables|Tech Stack)\s+[A-Z0-9])/,
          ),
        )
        .flatMap((seg) =>
          /^(?:requirements|deliverables|features|scope):\s*-\s*pages:/i.test(
            seg.trim(),
          )
            ? seg.split(/\s+-\s+(?!pages:)(?=[a-z])/i)
            : [seg],
        );
      const sections = fields
        .flatMap((part) =>
          part.split(
            /(?<=[a-z)])\s+(?=(?:Users|Clients|Customers|Members|Staff|Visitors|Guests|Sellers|Buyers) (?:must|should|shall) (?:be able|have|receive)\b)/,
          ),
        )
        .flatMap((segment) =>
          /\b(?:bid|proposal|application) (?:submission )?deadline\b/i.test(
            segment,
          )
            ? segment.split(
                /\s+(?=(?:target |project )?(?:completion|delivery|launch) date:)/i,
              )
            : segment.split(
                /,?\s+(?=then (?:I|we) (?:want|need|would like) to be able to |(?:Additionally|Further(?:more)?|Separately), (?:it|the|we|I) |If (?:this|that) (?:fits|matches|sounds|aligns)\b|(?:Ideal|Required|Preferred) (?:skills|experience|qualifications)\b|(?:I|we)(?:[\x27\u2019]m|[\x27\u2019]re| am| are) looking for (?:a|an) (?:developer|designer|freelancer|professional)\b|If you(?:[\x27\u2019]ve| have) (?:built|done|worked|designed|created)\b)/i,
              ),
        );
      for (const piece of sections.flatMap((segment) =>
        segment.split(
          /(?:,\s*|\s+)(?:but|however|although|though|whereas|with(?= no\b)|and(?= (?:don[’']?t\b|maybe\b|possibly\b|perhaps\b|no\b|we\b|I\b|don't|do not)))\s+|,\s+(?=(?:maybe|perhaps|possibly)\b|(?:a |an )?[\w -]{1,35} would be nice\b)|(?<=\b(?:needed|required|necessary))[, ]+?(?=just\b|only\b)|,\s*(?=no (?:online |card )?payments?\b)|\s+(?=without\b|except\b)/i,
        ),
      )) {
        const pos = part[0].indexOf(piece, cursor);
        cursor = pos + piece.length;
        const clean = piece.trim();
        if (!clean) continue;
        const start =
          row.index + from + part.index + pos + piece.indexOf(clean);
        const s = text.slice(start, start + clean.length);
        if (
          /^(?:(?:ideal|required|preferred|desired|relevant) )?(?:skills(?: and experience)?|experience|qualifications|candidate requirements|applicant requirements)\s*:/i.test(
            s,
          )
        )
          hiring = true;
        else if (
          /^(?:i |we |(?:the |our )?(?:[\w-]+ ){1,3}(?:must|should|shall|needs? to) )/i.test(
            s,
          ) &&
          !/^\s*(?:[-*•]|\d+[.)])\s/.test(line)
        )
          hiring = false;
        const qualification =
          hiring ||
          /^(?:proficiency (?:in|with)|experience (?:in|with|of)|expertise in|(?:the |a )?(?:candidate|freelancer|applicant|bidder) (?:must|should|shall))\b/i.test(
            s,
          );
        yield {
          s,
          qualification,
          offset: start,
          speaker: owner,
          question,
        };
      }
    }
  }
}

export const vagueTerms =
  /\b(?:modern|simple(?! interest)|clean(?! energy)|straightforward|visually appealing|nice|beautiful|professional|intuitive|sleek|easy(?: to use)?|user[- ]friendly|premium|fast(?! food)|minimalist|elegant|stylish|attractive|fresh|minimal|catchy|eye-catching|classy|trendy|futuristic|unique|creative|fancy|decent|good-looking|pretty|awesome|amazing|polished|vibrant|luxurious|aesthetic|quick|smooth|secure|safe(?! deposit)|reliable|scalable|robust|efficient|optimi[sz]ed|SEO friendly|high quality|seamless|lightweight|stable|powerful|flexible|interactive|dynamic|advanced|smart|accessible|performant)\b/gi;

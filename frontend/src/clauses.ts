export type Speaker = "client" | "reviewer" | "unknown";
const headings =
  /^(?:[\w -]+ (?:must|should|shall) (?:allow|enable|let) [\w -]+|(?:the |main |key |required )?(?:[a-z-]+ ){0,2}(?:pages|screens|sections|features|reports?|workbooks?|dashboards?|deliverables|requirements|modules|app|platform|system|website|site|portal) (?:must|should|will|shall) (?:include|contain|cover|have|support|show)|(?:issue|publication|submission|start|completion|target|due) date|(?:key|core|main|required) (?:features|requirements|deliverables|objectives|tasks)|features?|deadline|scope|pages?|budget|design|requirements?|content|notes?|delivery|timeline|acceptance criteria|https?|deliverables?|goal|constraints?|contact|phone|email|date|revisions?|milestones?)$/i;

// Maintain a same-length segmentation view. All quotes come from the original.
export function* clauses(text: string) {
  let speaker: Speaker = "client";
  let forwarded = false;
  for (const row of text.matchAll(/[^\r\n]+/g)) {
    const line = row[0];
    if (/forwarded message/i.test(line)) forwarded = true;
    const header = line.match(
      /^\s*(?:(?:\[[^\]]{1,45}\]|\d[\d/:., -]*(?:am|pm)?)\s*(?:-\s*)?)?([\p{L}][\p{L} ._-]{0,32}):\s*/iu,
    );
    let from = 0;
    if (header && !headings.test(header[1]) && !/\bhttps?$/i.test(header[1])) {
      speaker = /^(client|customer)$/i.test(header[1])
        ? "client"
        : /^(me|freelancer|builder)$/i.test(header[1])
          ? "reviewer"
          : "unknown";
      from = header[0].length;
    }
    const owner = forwarded || /^\s*>/.test(line) ? "unknown" : speaker;
    const mask = line
      .slice(from)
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
              /(?<=[a-z)])\s+(?=(?:(?:I|We) (?:want|need|have|expect|require|will)\b|(?:A|An|The) [a-z][\w-]*(?: [\w-]+){0,9} (?:will|must|should)\b|(?:Users|Clients|Customers|Members|Staff) (?:must|should)\b))/,
            )
          : [part[0]];
      const sections = segments.flatMap((segment) =>
        /\b(?:bid|proposal|application) (?:submission )?deadline\b/i.test(
          segment,
        )
          ? segment.split(
              /\s+(?=(?:target |project )?(?:completion|delivery|launch) date:)/i,
            )
          : segment.split(
              /\s+(?=(?:Additionally|Further(?:more)?|Separately), (?:it|the|we|I) |(?:Ideal|Required|Preferred) (?:skills|experience|qualifications)\b)/i,
            ),
      );
      for (const piece of sections.flatMap((segment) =>
        segment.split(
          /(?:,\s*|\s+)(?:but|however|although|though|whereas|with(?= no\b)|and(?= (?:maybe\b|possibly\b|perhaps\b|no\b|we\b|I\b|don't|do not)))\s+|,\s+(?=(?:maybe|perhaps|possibly)\b|(?:a |an )?[\w -]{1,35} would be nice\b)|(?<=\b(?:needed|required|necessary))[, ]+?(?=just\b|only\b)|,\s*(?=no (?:online |card )?payments?\b)|\s+(?=without\b|except\b)/i,
        ),
      )) {
        const pos = part[0].indexOf(piece, cursor);
        cursor = pos + piece.length;
        const clean = piece.trim();
        if (!clean) continue;
        const start =
          row.index + from + part.index + pos + piece.indexOf(clean);
        yield {
          s: text.slice(start, start + clean.length),
          offset: start,
          speaker: owner,
          question,
        };
      }
    }
  }
}

export const vagueTerms =
  /\b(?:modern|simple(?! interest)|clean(?! energy)|nice|beautiful|professional|intuitive|sleek|easy(?: to use)?|user-friendly|premium|fast(?! food)|minimalist|elegant|stylish|attractive|fresh|minimal|catchy|eye-catching|classy|trendy|futuristic|unique|creative|fancy|decent|good-looking|pretty|awesome|amazing|polished|vibrant|luxurious|aesthetic|quick|smooth|secure|safe(?! deposit)|reliable|scalable|robust|efficient|optimi[sz]ed|SEO friendly|high quality|seamless|lightweight|stable|powerful|flexible|interactive|dynamic|advanced|smart|accessible|performant)\b/gi;

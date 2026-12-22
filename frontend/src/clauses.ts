export type Speaker = "client" | "reviewer" | "unknown";
const headings =
  /^(features?|deadline|scope|pages?|budget|design|requirements?|content|notes?|delivery|timeline|acceptance criteria|https?|deliverables?|goal|constraints?|contact|phone|email|date|revisions?|milestones?)$/i;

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
      for (const piece of part[0].split(
        /(?:,\s*|\s+)(?:but|however|although|though|whereas|with(?= no\b)|and(?= (?:maybe\b|possibly\b|perhaps\b|no\b|we\b|I\b|don't|do not)))\s+|,\s+(?=(?:maybe|perhaps|possibly)\b|(?:a |an )?[\w -]{1,35} would be nice\b)|(?<=\b(?:needed|required|necessary))[, ]+?(?=just\b|only\b)|,\s*(?=no (?:online |card )?payments?\b)|\s+(?=without\b|except\b)/i,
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

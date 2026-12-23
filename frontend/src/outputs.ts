import { analyse, type Item } from "./analysis.ts";
export function citedWork(i: Item) {
  const quoted = (v: string) => "\u201c" + v + "\u201d";
  const extra = i.evidence?.[1]?.quote;
  if (extra && i.label === "Shared subject")
    return quoted(extra) + " " + quoted(i.quote);
  if (extra && i.label === "Shared action")
    return quoted(i.quote) + " " + quoted(extra);
  return quoted(i.quote);
}
export function outputs(
  rows: Item[],
  notApplicable: Record<string, string> = {},
) {
  const facts = rows.filter(
    (i) => !i.optional && !(!i.quote && notApplicable[i.category]?.trim()),
  );
  const tasks = facts.filter(
    (i) => i.task && i.status === "Confirmed" && i.polarity !== "exclude",
  );
  const fact = (i: Item) =>
    i.answer
      ? "Client answer — " +
        (i.category === "Deadline" && /^\d{4}$/.test(i.answer)
          ? i.quote + " "
          : "") +
        i.answer
      : citedWork(i);
  const lines = [
    ...facts.map(
      (i) =>
        i.label +
        " — " +
        (i.status === "Confirmed"
          ? fact(i)
          : "To be confirmed" + (i.quote ? " (“" + i.quote + "”)" : "")),
    ),
    ...Object.entries(notApplicable)
      .filter(([, reason]) => reason.trim())
      .map(([cat, reason]) => `${cat} — Not applicable (${reason.trim()})`),
  ];
  const checklist = tasks.map((i) => {
    const context = facts.find(
      (r) =>
        i.related?.includes(r.id) &&
        r.status === "Confirmed" &&
        (r.label === "User role" || r.label === "Feature context") &&
        r.quote.includes(i.quote),
    );
    const subject = context?.quote.match(
      /^(.{1,65}?)\s+(?:must|shall|should|needs? to|has to)\s/i,
    )?.[1];
    return (
      (i.done ? "☑ " : "☐ ") + (subject ? "“" + subject + "” — " : "") + fact(i)
    );
  });
  return {
    "Project brief": { items: facts, lines },
    Checklist: { items: tasks, lines: checklist },
  };
}
export function reconcile(previous: Item[], source: string) {
  const old = new Map(previous.filter((i) => i.key).map((i) => [i.key, i]));
  const rows = analyse(source);
  for (const row of rows) {
    const before = old.get(row.key);
    if (
      !before ||
      row.conflict ||
      before.speaker !== row.speaker ||
      before.conflict
    )
      continue;
    if (before.answer && row.status !== "Confirmed") {
      Object.assign(row, {
        answer: before.answer,
        answerEvidence: before.answerEvidence,
        status: before.status,
        optional: false,
        task: before.task,
        polarity: before.polarity,
        label: before.label,
      });
    }
    if (before.status === row.status) {
      if (
        !before.generatedQuestion ||
        before.question !== before.generatedQuestion
      )
        row.question = before.question;
      row.skip = before.skip;
      row.done = before.done;
    }
  }
  return rows;
}
// Remap edits only where the same finding still has the same factual content.
// Keep the previous draft separately whenever the generated base changes.
export function carryEdits(
  edits: Record<string, string>,
  before: Item[],
  after: Item[],
  notApplicable: Record<string, string> = {},
) {
  const old = outputs(before, notApplicable),
    next = outputs(after, notApplicable);
  const result = { ...edits };
  for (const title of ["Project brief", "Checklist"] as const) {
    const prev = old[title],
      now = next[title];
    const base = prev.lines.join("\n"),
      key = title + base,
      newBase = now.lines.join("\n");
    const saved = edits[key];
    if (saved === undefined || saved === base || base === newBase) continue;
    const changed = saved.split("\n");
    const lineByKey = new Map(
      prev.items.map((r, k) => [r.key ?? "manual" + r.id, k]),
    );
    if (changed.length === prev.lines.length) {
      const updated = now.items
        .map((r, k) => {
          const index = lineByKey.get(r.key ?? "manual" + r.id);
          return index !== undefined && prev.lines[index] === now.lines[k]
            ? changed[index]
            : now.lines[k];
        })
        .join("\n");
      if (updated !== newBase) result[title + newBase] = updated;
    } else if (saved.startsWith(base + "\n")) {
      result[title + newBase] = newBase + saved.slice(base.length);
    }
  }
  return result;
}

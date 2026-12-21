import type { Item } from "./analysis.ts";
const catalog: [RegExp, RegExp, string, string][] = [
  [
    /\b(e-?commerce|store|shop)\b/i,
    /shipping|delivery|pickup|digital goods/i,
    "Fulfilment",
    "How should customers receive their purchases?",
  ],
  [
    /\bmobile app\b/i,
    /ios|android|cross.platform/i,
    "Platforms",
    "Which mobile platforms need support?",
  ],
  [
    /\b(sa[a]s|subscription)\b/i,
    /roles?|access levels/i,
    "Access",
    "Which user roles do you need?",
  ],
  [
    /\b(ui\/ux|prototype|branding|brand identity)\b/i,
    /figma|formats?|handoff/i,
    "Handoff",
    "Which file formats should we deliver?",
  ],
  [
    /\bdashboard\b/i,
    /data source|spreadsheet|database|API/i,
    "Data source",
    "Where will the dashboard data come from?",
  ],
  [
    /\b(automation|automate)\b/i,
    /trigger|every |when /i,
    "Trigger",
    "What should start the automation?",
  ],
  [
    /\b(payments?|checkout)\b/i,
    /gateway|stripe|razorpay|paypal|visa|mastercard/i,
    "Payment methods",
    "Which payment methods should be supported?",
  ],
];
export function additional(items: Item[]) {
  const context = items.filter(
    (i) => i.speaker === "client" && i.status === "Confirmed",
  );
  const work = context
    .filter((i) => i.task)
    .map((i) => i.quote)
    .join(" ");
  return catalog.filter(
    ([kind, covered]) =>
      kind.test(work) && !context.some((i) => covered.test(i.quote)),
  );
}
const numbers = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];
function pageCount(value: string) {
  if (/\b(up to|at least|no more|about|roughly|around)\b/i.test(value)) return;
  const count = value.match(
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)[ -]pages?\b/i,
  )?.[1];
  if (count) return Number(count) || numbers.indexOf(count.toLowerCase());
}
export function checkConflicts(rows: Item[]) {
  const groups = new Map<string, Map<string, Item[]>>();
  const pages = rows.filter((i) => i.label === "Page");
  function flag(item: Item, kind: string, question: string) {
    item.status = "Unclear";
    item.conflict = kind;
    item.question = question;
    item.reason = "Conflicting requirements";
  }
  function group(kind: string, value: string, row: Item) {
    const members = groups.get(kind) ?? new Map<string, Item[]>();
    const list = members.get(value) ?? [];
    list.push(row);
    members.set(value, list);
    groups.set(kind, members);
  }
  const exclude = rows.filter((i) => i.polarity === "exclude");
  for (const row of rows) {
    if (row.status !== "Confirmed") continue;
    const count = pageCount(row.quote);
    if (count && row.polarity === "include") {
      group("page_count", String(count), row);
      if (count < pages.length)
        flag(
          row,
          "page_count",
          "Which named pages should be included in the page count?",
        );
    }
    if (row.category === "Deadline")
      group(row.label, row.quote.replace(/^by /i, "").toLowerCase(), row);
    if (row.label === "Budget")
      group(
        "budget",
        row.quote.match(/[\d,.]+/)?.[0].replaceAll(",", "") ?? row.quote,
        row,
      );
    if (!row.task) continue;
    const subject = row.quote
      .toLowerCase()
      .replace(/^(online |card |user )/, "")
      .replace(/payments$/, "payment");
    const access = /my orders|account|profiles?/i.test(row.quote);
    const conflict = exclude.find(
      (i) =>
        i.quote.toLowerCase().includes(subject) ||
        (access && /\blogin\b/i.test(i.quote)) ||
        (/checkout|paid orders/i.test(subject) && /payment/i.test(i.quote)),
    );
    if (conflict) {
      const kind = access ? "login" : subject;
      const question = access
        ? "How should customers access their orders without login?"
        : "Which requirement applies to “" + row.quote + "”?";
      flag(row, kind, question);
      flag(conflict, kind, question);
    }
  }
  for (const [kind, values] of groups) {
    if (values.size < 2) continue;
    for (const row of [...values.values()].flat())
      flag(
        row,
        kind,
        kind === "page_count"
          ? "Which page count is correct?"
          : kind === "budget"
            ? "Which budget is current?"
            : "Which date applies to this milestone?",
      );
  }
}
export function consolidate(items: Item[]) {
  const kept: Item[] = [];
  const seen = new Map<string, Item>();
  for (const row of items) {
    const key = [
      row.label,
      row.quote.toLowerCase(),
      row.polarity,
      row.speaker,
    ].join("|");
    const existing = seen.get(key);
    if (existing && row.task && existing.task) {
      existing.evidence?.push(...(row.evidence ?? []));
      continue;
    }
    seen.set(key, row);
    kept.push(row);
  }
  const priority = (row: Item) =>
    row.conflict
      ? 0
      : row.optional
        ? 5
        : row.category === "Scope" || row.label === "Pages"
          ? 1
          : row.category === "Deadline"
            ? 2
            : row.label === "Design or quality"
              ? 4
              : 3;
  return kept.sort((a, b) => priority(a) - priority(b));
}

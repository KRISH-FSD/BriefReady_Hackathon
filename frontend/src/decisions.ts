import type { Item } from "./analysis.ts";
const catalog: [RegExp, RegExp, string, string][] = [
  [
    new RegExp("website|site", "i"),
    /hosting|hosted/i,
    "Hosting",
    "Where will the website be hosted?",
  ],
  [
    new RegExp("website|site", "i"),
    /domain|URL/i,
    "Domain",
    "Which domain will the website use?",
  ],
  [
    new RegExp("website|site", "i"),
    /responsive|mobile/i,
    "Mobile support",
    "What mobile layouts need support?",
  ],
  [
    new RegExp("website|site", "i"),
    /reference|design example/i,
    "Design reference",
    "Do you have an example of the design direction?",
  ],
  [
    new RegExp("website|site", "i"),
    /maintenance/i,
    "Maintenance",
    "Who will maintain the site after launch?",
  ],
  [
    new RegExp("shop|store|e-?commerce", "i"),
    /products|catalog/i,
    "Product count",
    "How many products will be listed?",
  ],
  [
    new RegExp("shop|store|e-?commerce", "i"),
    /tax/i,
    "Tax",
    "What tax rules apply?",
  ],
  [
    new RegExp("shop|store|e-?commerce", "i"),
    /returns/i,
    "Returns",
    "How should returns be handled?",
  ],
  [
    new RegExp("shop|store|e-?commerce", "i"),
    /accounts?|login/i,
    "Accounts",
    "Are customer accounts needed?",
  ],
  [
    new RegExp("shop|store|e-?commerce", "i"),
    /admin/i,
    "Administration",
    "How will the store be managed?",
  ],
  [
    new RegExp("shop|store|e-?commerce", "i"),
    /payments?|checkout/i,
    "Payments",
    "Are payments part of the store?",
  ],
  [
    new RegExp("mobile app", "i"),
    /accounts?|login/i,
    "Login",
    "Does the app need sign-in?",
  ],
  [
    new RegExp("mobile app", "i"),
    /offline/i,
    "Offline use",
    "What should work offline?",
  ],
  [
    new RegExp("mobile app", "i"),
    /notifications?/i,
    "Notifications",
    "Which notifications are needed, if any?",
  ],
  [
    new RegExp("mobile app", "i"),
    /publishing|app store/i,
    "Publishing",
    "Who handles store publishing?",
  ],
  [
    new RegExp("mobile app", "i"),
    /backend|API/i,
    "Backend",
    "What services will the app connect to?",
  ],
  [
    new RegExp("ui/ux|prototype", "i"),
    /screens?/i,
    "Screens",
    "Which screens need designs?",
  ],
  [
    new RegExp("ui/ux|prototype", "i"),
    /brand|logo/i,
    "Brand assets",
    "Which brand assets are available?",
  ],
  [
    new RegExp("ui/ux|prototype", "i"),
    /interactive|wireframe/i,
    "Prototype level",
    "How interactive should the prototype be?",
  ],
  [
    new RegExp("dashboard", "i"),
    /users?|roles?/i,
    "Users",
    "Who will use the dashboard?",
  ],
  [
    new RegExp("dashboard", "i"),
    /metrics?|KPIs?/i,
    "Metrics",
    "Which metrics should it show?",
  ],
  [
    new RegExp("dashboard", "i"),
    /refresh/i,
    "Refresh rate",
    "How often should the data refresh?",
  ],
  [
    new RegExp("dashboard", "i"),
    /exports?/i,
    "Exports",
    "Are any exports required?",
  ],
  [
    new RegExp("automation", "i"),
    /input/i,
    "Workflow inputs",
    "What data starts the workflow?",
  ],
  [
    new RegExp("automation", "i"),
    /output/i,
    "Workflow outputs",
    "What should the workflow produce?",
  ],
  [
    new RegExp("automation", "i"),
    /tools?|integration/i,
    "Tools",
    "Which tools are involved?",
  ],
  [
    new RegExp("automation", "i"),
    /failure|error/i,
    "Failure handling",
    "What should happen if a step fails?",
  ],
  [
    new RegExp("automation", "i"),
    /volume/i,
    "Volume",
    "How many runs do you expect per day?",
  ],
  [
    new RegExp(".", "i"),
    /revisions?/i,
    "Revisions",
    "How many revision rounds are included?",
  ],
  [
    new RegExp(".", "i"),
    /goal|objective/i,
    "Goal",
    "What result should this work achieve?",
  ],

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
    ([kind, covered, label]) =>
      !(
        label === "Goal" &&
        context.some((i) => i.label === "Business objective")
      ) &&
      kind.test(work) &&
      !context.some((i) => covered.test(i.quote)),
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
  if (
    /\b(up\s*to|at least|at most|no more|about|roughly|around)\b/i.test(value)
  )
    return;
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
  const pageRows = rows.filter(
    (r) => r.label === "Page count" && r.status === "Confirmed",
  );
  for (const limit of pageRows) {
    const cap = limit.quote.match(
      /\b(?:up\s*to|at most|no more than)\s+(\d+) pages?\b/i,
    );
    if (!cap) continue;
    const exceeded = pageRows.filter(
      (r) => (pageCount(r.quote) ?? 0) > Number(cap[1]),
    );
    if (exceeded.length || pages.length > Number(cap[1])) {
      for (const r of [limit, ...exceeded])
        flag(
          r,
          "page_count",
          "Which pages should fit within the stated limit?",
        );
    }
  }
  const staticSite = rows.find(
    (i) =>
      i.label === "Constraint" && /\bstatic (?:site|website)\b/i.test(i.quote),
  );
  const rush = rows.filter(
    (i) => i.category === "Deadline" && /no rush|asap|urgent/i.test(i.quote),
  );
  if (
    rush.some((i) => /no rush/i.test(i.quote)) &&
    rush.some((i) => !/no rush/i.test(i.quote))
  ) {
    for (const r of rush)
      flag(r, "urgency", "What is the actual delivery priority and date?");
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
    if (staticSite && /admin panel|live booking/i.test(row.quote)) {
      const question =
        "How should the interactive feature work with a static site?";
      flag(row, "static", question);
      flag(staticSite, "static", question);
      row.related = [staticSite.id];
      staticSite.related = [...(staticSite.related ?? []), row.id];
      continue;
    }
    const subject = row.quote
      .toLowerCase()
      .replace(/^(online |card |user )/, "")
      .replace(/payments$/, "payment");
    // A short exclusion may refer to the object of a longer action.
    const object =
      /^(?:display|show|upload|export|import|submit|publish|store|manage|send|create|add|view|download|browse) (?:the |a |an )?([\w-]+(?: [\w-]+){0,3})$/i.exec(
        subject,
      )?.[1];
    const access = /my orders|account|profiles?/i.test(row.quote);
    const conflict = exclude.find(
      (i) =>
        (
          " " +
          i.quote
            .toLowerCase()
            .replace(/\bpayments\b/g, "payment")
            .replace(/[^\p{L}\d-]+/gu, " ") +
          " "
        ).includes(" " + subject.replace(/[^\p{L}\d-]+/gu, " ") + " ") ||
        (object &&
          i.quote
            .toLowerCase()
            .replace(
              /^(?:(?:we|i) (?:do not|don['\u2019]t) (?:want|need)|no|without|exclude|skip|avoid|remove) (?:any |the )?/i,
              "",
            ) === object) ||
        (access &&
          /(?<!social |google |apple |facebook |admin |staff )\blogin\b/i.test(
            i.quote,
          )) ||
        (/\bcheckout\b/i.test(subject) &&
          /\b(?:no|without|exclude|skip|remove|avoid) (?:any )?checkout\b/i.test(
            i.quote,
          )) ||
        (/checkout|paid orders/i.test(subject) &&
          /payment/i.test(i.quote) &&
          !(
            /checkout/i.test(subject) &&
            /\b(?:online|card|digital) payments?\b/i.test(i.quote) &&
            !/\b(?:all|any) payments?\b/i.test(i.quote)
          )),
    );
    if (conflict) {
      const kind = access ? "login" : subject;
      const question = access
        ? "How should customers access their orders without login?"
        : "Which requirement applies to “" + row.quote + "”?";
      flag(row, kind, question);
      flag(conflict, kind, question);
      row.related = [conflict.id];
      conflict.related = [...(conflict.related ?? []), row.id];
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
  const aliases = new Map<number, number>();
  const seen = new Map<string, Item>();
  const roles = new Map(
    items
      .filter((i) => i.label === "User role")
      .map((i) => [
        i.id,
        i.quote.split(/\s+(?:must|shall|should|need to)\s+/i)[0].toLowerCase(),
      ]),
  );
  for (const row of items) {
    const role = row.related?.map((id) => roles.get(id)).find(Boolean);
    if (role && row.key) row.key = JSON.stringify([row.key, role]);
    const key = [
      role,
      row.label,
      row.label.startsWith("Shared ")
        ? row.evidence?.[1]?.quote.toLowerCase()
        : "",
      row.quote.toLowerCase(),
      row.status,
      row.conflict,
      row.polarity,
      row.speaker,
    ].join("|");
    const existing = seen.get(key);
    if (existing && row.task && existing.task) {
      aliases.set(row.id, existing.id);
      existing.evidence?.push(...(row.evidence ?? []));
      continue;
    }
    seen.set(key, row);
    kept.push(row);
  }
  for (const row of kept)
    if (row.related)
      row.related = [
        ...new Set(row.related.map((id) => aliases.get(id) ?? id)),
      ];
  const priority = (row: Item) =>
    row.conflict
      ? 0
      : row.optional
        ? 5
        : row.category === "Scope" ||
            [
              "Alternative",
              "Performance target",
              "Platforms",
              "Data source",
              "Gallery size",
              "Order changes",
              "Form fields",
              "Calendar service",
              "Reminder timing",
              "Tracking frequency",
              "Permissions",
              "Chat history",
              "Visual references",
              "Pages",
              "Product count",
              "Product journey",
              "Product assets",
            ].includes(row.label)
          ? 1
          : row.category === "Deadline"
            ? 2
            : row.label === "Design or quality"
              ? 4
              : 3;
  return kept.sort((a, b) => priority(a) - priority(b));
}

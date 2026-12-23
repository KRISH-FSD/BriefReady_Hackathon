import type { Item } from "./analysis.ts";
import type { Add } from "./predicates.ts";
// Tie later placement details to an existing action without counting it twice.
export function connectRequirements(items: Item[], add: Add) {
  const tasks = items.filter(
    (i) => i.task && i.status === "Confirmed" && i.speaker === "client",
  );
  for (const row of tasks) {
    const channel = row.quote.match(/^([\w-]+) integration$/i)?.[1];
    if (!channel) continue;
    const uses = tasks.filter(
      (t) =>
        t.start < row.start &&
        /\b(?:via|through|using|on)\b/i.test(t.quote) &&
        t.quote.toLowerCase().endsWith(" " + channel.toLowerCase()),
    );
    if (
      uses.length === 1 &&
      !items.some(
        (i) =>
          i.speaker !== "client" &&
          i.start > uses[0].start &&
          i.start < row.start,
      ) &&
      /^contact\b/i.test(uses[0].quote)
    ) {
      uses[0].task = false;
      uses[0].label = "Channel";
      uses[0].category = "Details";
      uses[0].related = [row.id];
    }
  }
  // If a goal is realised by a named screen, retain both pieces of evidence
  // but count the work once. Do not merge across a change of speaker.
  for (const goal of tasks.filter((t) => t.label === "User action")) {
    const verb = goal.quote.split(" ")[0].toLowerCase();
    const matches = tasks.filter(
      (t) =>
        t.start > goal.start &&
        t.label === "Deliverable" &&
        t.quote.toLowerCase().startsWith(verb + "ing ") &&
        /\b(?:page|form|workflow|system)$/i.test(t.quote),
    );
    if (
      matches.length === 1 &&
      !items.some(
        (i) =>
          i.start > goal.start &&
          i.start < matches[0].start &&
          i.speaker !== "client",
      )
    ) {
      goal.task = false;
      goal.category = "Details";
      goal.label = "User goal";
      goal.related = [matches[0].id];
    }
  }
  // Don't ask whether a keyword in introductory text is in scope when the
  // client supplies an explicit, fuller deliverable elsewhere.
  // Repeated mentions in interface or presentation descriptions are details.
  for (const item of items) {
    if (item.speaker !== "client" || item.conflict) continue;
    const noun = item.quote.match(
      /^(?:responsive |mobile.first |simple |modern )?(?:[\w-]+ ){0,2}(menu|app|dashboard|site|website|portal|platform|form|screen|page)(?: (?:styled|designed|with|for)\b|$)/i,
    )?.[1];
    if (
      !noun ||
      !(
        item.label === "Possible request" ||
        (item.label === "Feature" &&
          /^(?:responsive|simple|modern|mobile.first) /i.test(item.quote))
      )
    )
      continue;
    const refs = tasks.filter(
      (r) =>
        r.task &&
        r.label === "Deliverable" &&
        r.start < item.start &&
        r.quote.toLowerCase().endsWith(" " + noun.toLowerCase()),
    );
    if (
      refs.length !== 1 ||
      items.some(
        (i) =>
          i.speaker !== "client" &&
          i.start > refs[0].start &&
          i.start < item.start,
      )
    )
      continue;
    if (item.task) {
      if (
        !/^(?:responsive |mobile.first |simple |modern )?(?:website |web |mobile )?(?:menu|app|dashboard|website|site|portal|platform|form|screen|page)\b/i.test(
          item.quote,
        )
      )
        continue;
      item.task = false;
      item.category = "Details";
      item.label = "Presentation";
    } else item.optional = true;
    item.related = [refs[0].id];
  }
  const explicit = tasks.filter((t) => t.task && t.label === "Deliverable");
  for (const item of items) {
    if (
      item.label !== "Possible request" ||
      item.quote.length < 4 ||
      item.conflict
    )
      continue;
    const linked = explicit.filter(
      (t) =>
        t.quote
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .includes(item.quote.toLowerCase()) ||
        (/^site$/i.test(item.quote) && /\bwebsite\b/i.test(t.quote)),
    );
    if (
      linked.some(
        (t) =>
          (t.start > item.start ||
            /^(?:site|website|app|application|portal|platform)$/i.test(
              item.quote,
            )) &&
          !items.some(
            (i) =>
              i.speaker !== "client" &&
              i.start > Math.min(t.start, item.start) &&
              i.start < Math.max(t.start, item.start),
          ),
      ) &&
      !/^(?:page|form|login|payment|checkout|registration|search)$/i.test(
        item.quote,
      )
    ) {
      // Remove the redundant open question, never assert a separate task.
      item.optional = true;
      item.related = linked.map((r) => r.id);
    }
  }
  for (const context of items.filter(
    (i) =>
      i.label === "User role" &&
      /\b(?:via|through|using|on)\b.+\bor\b.+\b(?:via|through|using|on)\b/i.test(
        i.quote,
      ),
  )) {
    const actions = items.filter(
      (i) => i.related?.includes(context.id) && i.task,
    );
    const corroborated = items.some(
      (i) =>
        i.label === "Channel" &&
        i.start >= context.start &&
        i.start < context.start + context.quote.length,
    );
    if (!corroborated && actions.length >= 2) {
      for (const action of actions.slice(-2)) {
        action.task = false;
        action.category = "Details";
        action.status = "Unclear";
        action.label = "Channel option";
        action.question = "Which contact options should be available to users?";
      }
    }
  }
  const forms = tasks.filter((i) =>
    /\b(?:enquiry|inquiry|quotation|quote|contact|registration|application|booking) form\b/i.test(
      i.quote,
    ),
  );
  if (
    forms.length === 1 &&
    items.some(
      (i) => i.label === "Feature context" && /\bform\b/i.test(i.quote),
    ) &&
    !items.some(
      (i) =>
        i.speaker === "client" &&
        /\b(?:fields?|collect|required information)\b/i.test(i.quote),
    )
  ) {
    const name = forms[0].quote.match(
      /\b(?:enquiry|inquiry|quotation|quote|contact|registration|application|booking) form\b/i,
    )![0];
    add(
      "Details",
      "Form fields",
      "",
      -1,
      "Which fields should the " + name + " collect, and which are required?",
    );
    items.at(-1)!.related = [forms[0].id];
  }
}

// Ask only about parameters of a requested capability. Evidence for an answer
// anywhere in a client's findings suppresses the corresponding prompt.

export function decisionGaps(items: Item[], clientText: string, add: Add) {
  const work = items.filter(
    (i) =>
      i.task &&
      i.speaker === "client" &&
      i.polarity === "include" &&
      i.status === "Confirmed",
  );
  if (!work.length) return;
  // Keep generic discovery questions in the existing optional decisions panel
  // while there are several explicit ambiguities to resolve first.
  const clarifyFirst =
    items.filter((i) => i.status === "Unclear" && !i.optional).length >= 3;
  const prompts: [RegExp, RegExp, string, string][] = [
    [
      /\bmobile app(?:lication)?\b/i,
      /\b(?:ios|android|iphone|ipad|cross[- ]platform|both platforms)\b/i,
      "Platforms",
      "Which mobile platforms must the first release support?",
    ],
    [
      /\b(?:automation|automated workflow)\b/i,
      /\b(?:trigger|every|when|whenever|daily|weekly|schedule|on receipt)\b/i,
      "Trigger",
      "What event or schedule should start the automation?",
    ],
    [
      /\b(?:logo|brand identity|illustration|brochure|flyer|poster|mockups?)\b/i,
      /\b(?:file formats?|editable|vector|figma|pdf|eps|svg|png|jpe?g|psd|indd)\b/i,
      "Handoff",
      "Which file formats do you need at handoff?",
    ],
    [
      /\b(?:dashboard|spreadsheet|workbook|excel file|macro|reports?)\b/i,
      /\b(?:source (?:data|file)|csv|data source|api|database|google sheets|excel workbook|export from|import from)\b/i,
      "Data source",
      "Where will the source data come from, and can you share a sample?",
    ],
    [
      /\b(?:gallery|galleries)\b/i,
      /\b(?:\d+ (?:images|photos|photographs)|image count)\b/i,
      "Gallery size",
      "How many images should be in the gallery at launch?",
    ],
    [
      /\b(?:place an order|order management|ordering)\b/i,
      /\b(?:cancel|refund|edit an order)\b/i,
      "Order changes",
      "Can customers change or cancel an order after submitting it?",
    ],
    [
      /\b(?:role-based access|user roles|role management|permissions)\b/i,
      /\b(?:can only|access matrix|read.only|full access|permissions? for|may (?:edit|view))\b/i,
      "Permissions",
      "What should each user role be allowed to view or change?",
    ],
    [
      /\bcalendar (?:sync|integration)\b/i,
      /\b(?:outlook|google calendar|ical|caldav|office 365|apple calendar)\b/i,
      "Calendar service",
      "Which calendar service and accounts should we connect?",
    ],
    [
      /\b(?:reminders?|reminder messages?)\b/i,
      /\b(?:hours?|days?|minutes?|weekly|daily|before|after|at each|every time)\b/i,
      "Reminder timing",
      "When should reminders be sent, and who should receive them?",
    ],
    [
      /\b(?:real.time|live)\b.*\btracking\b/i,
      /\b(?:refresh|frequency|interval|seconds?|minutes?)\b/i,
      "Tracking frequency",
      "How often should tracking information refresh for users?",
    ],
    [
      /\b(?:in.app|instant|live) chat\b/i,
      /\b(?:chat history|retention|delete messages|save messages)\b/i,
      "Chat history",
      "Should chat history be retained, and for how long?",
    ],
    [
      /\b(?:logo|brand guide|brand identity)\b/i,
      /\b(?:reference|competitor|sample|inspiration|visual example|mood ?board)\b/i,
      "Visual references",
      "Which visual references should guide the brand design?",
    ],
  ];
  for (const [trigger, answered, label, question] of prompts) {
    const feature = work.find((r) => trigger.test(r.quote));
    if (
      !feature ||
      (clarifyFirst && ["Platforms", "Trigger", "Handoff"].includes(label)) ||
      answered.test(clientText) ||
      items.some((r) => r.label === label)
    )
      continue;
    // Reuse the existing Requirements question for a standalone design.
    if (
      label === "Handoff" &&
      !items.some(
        (i) =>
          i.category === "Details" &&
          !["Speaker", "Context or possible work"].includes(i.label),
      )
    )
      continue;
    add("Details", label, "", -1, question);
    items.at(-1)!.related = [feature.id];
  }
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse } from "../src/analysis.ts";
import { outputs } from "../src/outputs.ts";

function review(source: string) {
  const rows = analyse(source);
  for (const row of rows) {
    for (const e of row.evidence ?? [])
      assert.equal(source.slice(e.start, e.end), e.quote);
    if (row.status === "Missing") assert.equal(row.quote, "");
  }
  const { Checklist } = outputs(rows);
  return {
    rows,
    tasks: Checklist.items.map((i) => i.quote),
    lines: Checklist.lines,
    questions: rows
      .filter((r) => !r.optional && r.status !== "Confirmed")
      .map((r) => r.question),
  };
}

test("split coordinated actions but preserve object lists and the acting role", () => {
  const result = review(
    "Members must be able to upload receipts, view balances and download statements without requiring technical assistance. The account page should display addresses, order history and invoices.",
  );
  assert.deepEqual(result.tasks, [
    "upload receipts",
    "view balances",
    "download statements",
    "display addresses, order history and invoices",
  ]);
  assert.ok(result.lines.slice(0, 3).every((l) => l.includes("Members")));
  assert.ok(
    result.rows.some(
      (i) => i.label === "Self-service constraint" && i.polarity === "include",
    ),
  );
  assert.ok(!result.questions.some((q) => q.includes("upload receipts")));
});

test("channel placement corroborates a choice, with one task per capability", () => {
  const entry =
    "Build a tenant portal. Visitors should be able to view units and request tours through a booking form or contact us via Signal.";
  const initial = review(entry);
  assert.deepEqual(initial.tasks, ["tenant portal", "view units"]);
  const full = review(
    entry +
      " Signal integration should be available on the contact page. The booking form should send a notification and save a copy.",
  );
  assert.deepEqual(full.tasks, [
    "tenant portal",
    "view units",
    "request tours through a booking form",
    "Signal integration",
    "send a notification",
    "save a copy",
  ]);
  assert.ok(full.questions.some((q) => /fields.*booking form/.test(q)));
});

test("performance is an acceptance question and a rejected alternative stays excluded", () => {
  const result = review(
    "The directory should serve as a vendor catalogue rather than a marketplace. The app must load quickly and work smoothly on mobile devices.",
  );
  assert.deepEqual(result.tasks, ["vendor catalogue"]);
  assert.ok(
    result.rows.some(
      (r) => r.polarity === "exclude" && r.quote.includes("marketplace"),
    ),
  );
  assert.ok(
    result.rows.some(
      (r) => r.label === "Performance target" && r.category === "Acceptance",
    ),
  );
  assert.ok(
    result.rows.some(
      (r) => r.category === "Deadline" && r.status === "Missing",
    ),
  );
});

test("assets, exclusions, tentative work, and other speakers do not authorise tasks", () => {
  const result = review(
    "We already have a logo and colour palette. We need a timeline or a calendar to help planners. Members must not upload receipts. Staff may be able to export records later.\nMe: Members must upload files and download receipts.",
  );
  assert.deepEqual(result.tasks, []);
  assert.ok(
    result.rows.some(
      (i) => i.label === "Existing assets" && i.status === "Confirmed",
    ),
  );
  assert.ok(result.questions.some((q) => q.includes("timeline or a calendar")));
});

test("an explicit bullet list needs a positive heading", () => {
  assert.deepEqual(
    review(
      "Deliverables: \u2022 Welcome email \u2022 Review queue \u2022 Billing report",
    ).tasks,
    ["Welcome email", "Review queue", "Billing report"],
  );
  assert.deepEqual(
    review("Optional features \u2022 Export invoices \u2022 Staff chat").tasks,
    [],
  );
});

test("a single prior client deliverable anchors linked actions", () => {
  const { rows, tasks } = review(
    "Build a research portal. It must display study dates and send reminders.",
  );
  assert.deepEqual(tasks, [
    "research portal",
    "display study dates",
    "send reminders",
  ]);
  const portal = rows.find((r) => r.quote === "research portal")!;
  assert.ok(
    rows
      .filter((i) => i.task && i !== portal)
      .every((r) => r.related?.includes(portal.id)),
  );
});

test("flattened list numbering stays outside exact task spans", () => {
  const result = review(
    "Deliverables 1. Illustrated cover 2. Editorial calendar 3. Training: coaching, manuals and workshops.",
  );
  assert.deepEqual(result.tasks, [
    "Illustrated cover",
    "Editorial calendar",
    "coaching",
    "manuals",
    "workshops",
  ]);
});
test("bid instructions and compatibility adjectives are not new work", () => {
  const result = review(
    "The site must be SEO-ready. Please outline your preferred technology stack so we can move forward quickly.",
  );
  assert.deepEqual(result.tasks, []);
  assert.ok(!result.questions.some((q) => q.includes("quickly")));
});
test("specific questions use confirmed capabilities", () => {
  const result = review(
    "Deliverables: \u2022 Member directory \u2022 Role-based access \u2022 Instant chat",
  );
  assert.ok(result.questions.some((q) => q.includes("each user role")));
  assert.ok(result.questions.some((q) => q.includes("chat history")));
});

test("existing assets and client obligations never become list tasks", () => {
  const r = review(
    "Deliverables: \u2022 Existing app \u2022 Client must supply pictures \u2022 Booking calendar",
  );
  assert.deepEqual(r.tasks, ["Booking calendar"]);
  assert.ok(
    r.rows.some(
      (i) => i.category === "Responsibility" && i.quote.includes("Client"),
    ),
  );
});
test("standalone list headings preserve exact feature names and counts", () => {
  const r = review(
    "Key pages will include: a help page, a landing page and a feedback form.",
  );
  assert.deepEqual(r.tasks, ["help page", "landing page", "feedback form"]);
  const report = review(
    "I need a payroll template to calculate overtime. The report should include: - Hours by 6 teams - Overtime totals.",
  );
  assert.deepEqual(report.tasks, [
    "payroll template to calculate overtime",
    "Hours by 6 teams",
    "Overtime totals",
  ]);
});
test("a shorter object exclusion conflicts with the complete action", () => {
  const r = review(
    "Build a portal. It must display records. We do not need records.",
  );
  assert.deepEqual(r.tasks, ["portal"]);
  assert.ok(r.rows.some((i) => i.quote === "display records" && i.conflict));
});
test("purpose clauses preserve actors and exact action evidence", () => {
  const r = review(
    "We need a directory that lets editors submit news and upload images.",
  );
  assert.deepEqual(r.tasks, ["directory", "submit news", "upload images"]);
});

test("capability lists preserve clear actions alongside open options", () => {
  const result = review(
    "The system must allow staff to: - Track parcels - Print labels - Send emails or texts.",
  );
  assert.deepEqual(result.tasks, ["Track parcels", "Print labels"]);
  assert.ok(result.questions.some((q) => q.includes("emails or texts")));
});
test("an issue date and proposal deadline are separate from launch", () => {
  const result = review(
    "Issue date: 2 June 2026 Proposal deadline: 5 June 2026 Launch date: 18 July 2027. Required features: \u2022 Invoice log \u2022 Daily summary",
  );
  assert.deepEqual(result.tasks, ["Invoice log", "Daily summary"]);
  assert.deepEqual(
    result.rows.filter((i) => i.category === "Deadline").map((i) => i.quote),
    ["18 July 2027"],
  );
});

test("a contact field is not a separate deliverable", () => {
  const r = review(
    "Design a conference poster. Leave space for the phone number, email and website.",
  );
  assert.ok(r.rows.some((i) => i.label === "Contact fields"));
  assert.ok(!r.tasks.some((q) => q.includes("website")));
});
test("marked work and acceptance criteria are distinct from qualifications", () => {
  const r = review(
    "Key requirements: - Build a sign-in screen - Implement ticket scanning - Ensure the interface is accessible Ideal skills and experience: - Web development.",
  );
  assert.deepEqual(r.tasks, [
    "Build a sign-in screen",
    "Implement ticket scanning",
  ]);
  assert.ok(
    r.rows.some((i) => i.category === "Acceptance" && i.status === "Unclear"),
  );
});

test("a conditional in the bid instructions cannot cancel earlier deliverables", () => {
  const r = review(
    "Key Requirements: - Design a brochure - Prepare print files Ideal Skills and Experience: - If you have samples, share them.",
  );
  assert.deepEqual(r.tasks, ["Design a brochure", "Prepare print files"]);
});

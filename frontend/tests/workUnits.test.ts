import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse } from "../src/analysis.ts";
import { outputs } from "../src/outputs.ts";

function review(source: string) {
  const rows = analyse(source);
  for (const item of rows) {
    if (item.status === "Missing") assert.equal(item.quote, "");
    for (const e of item.evidence ?? []) {
      assert.ok(e.start >= 0 && e.end <= source.length);
      assert.equal(source.slice(e.start, e.end), e.quote);
    }
  }
  const list = outputs(rows).Checklist;
  assert.ok(
    list.items.every(
      (i) =>
        i.speaker === "client" &&
        i.status === "Confirmed" &&
        i.polarity === "include",
    ),
  );
  return { rows, tasks: list.items.map((i) => i.quote), lines: list.lines };
}

test("shared verbs retain independent objects and client evidence", () => {
  const { lines } = review(
    "Staff must be able to view, edit and delete shipments. Clerks must be able to view, edit and delete contracts.",
  );
  assert.equal(lines.length, 6);
  for (const obj of ["shipments", "contracts"])
    for (const verb of ["view", "edit", "delete"])
      assert.equal(
        lines.filter((l) => l.includes(verb) && l.includes(obj)).length,
        1,
      );
});

test("distinct actors retain identical actions", () => {
  const { lines } = review(
    "Authors should be able to register, upload drafts and publish articles. Editors should be able to register, review drafts and approve articles.",
  );
  assert.equal(lines.length, 6);
  for (const role of ["Authors", "Editors"])
    assert.ok(lines.some((l) => l.includes(role) && l.includes("register")));
});

test("a payment option cannot turn unrelated actions into channel questions", () => {
  const { tasks } = review(
    "Visitors should be able to choose cash or card, download receipts and track packages.",
  );
  assert.deepEqual(tasks, [
    "choose cash or card",
    "download receipts",
    "track packages",
  ]);
});

test("a marked positive list ends before portfolio and bid instructions", () => {
  const { tasks } = review(
    "Here is what we need created: • Weekly reports • Call log. When you reply, please include: • A portfolio link • Your estimated price.",
  );
  assert.deepEqual(tasks, ["Weekly reports", "Call log"]);
});

test("speaker and optional headings bound the scope of marked lists", () => {
  const { tasks } = review(
    "Client: Requirements:\n- Export receipts\n- Assign tickets\nOptional features:\n- Build a dashboard\nMe: Deliverables: • Calendar • Booking page",
  );
  assert.deepEqual(tasks, ["Export receipts", "Assign tickets"]);
});

test("declining a platform does not exclude the rest of a list", () => {
  const { tasks, rows } = review(
    "Required features: • Desktop application only (no mobile version) • Approval log • Download records",
  );
  assert.deepEqual(tasks, [
    "Desktop application only",
    "Approval log",
    "Download records",
  ]);
  assert.ok(
    rows.some(
      (r) => r.polarity === "exclude" && r.quote.includes("mobile version"),
    ),
  );
});

test("separate handover outputs stay in scope around an open choice", () => {
  const { tasks, rows } = review(
    "Please deliver final assets, recorded training or a workshop, and the installation guide.",
  );
  assert.deepEqual(tasks, ["final assets", "installation guide"]);
  assert.ok(
    rows.some((r) => r.status === "Unclear" && r.quote.includes("workshop")),
  );
});

test("instructions cannot turn assets or conditions into tasks", () => {
  for (const s of [
    "If funding arrives, provide drawings and engineering reports.",
    "Do not supply design files along with editable templates.",
    "We will supply the client files and photographs.",
    "Me: Provide project files along with a short guide.",
  ])
    assert.deepEqual(review(s).tasks, []);
});

test("earlier numbered and nested sections cannot absorb applicant qualifications", () => {
  const { tasks } = review(
    "Requirements: - Pages: Start, News, Team - Contact Page: Include a contact form Ideal Skills and Experience: - Staff management - Database administration",
  );
  assert.ok(tasks.includes("Start") && tasks.includes("Team"));
  assert.ok(!tasks.some((t) => /database|management/i.test(t)));
});

test("grouped modifiers stay attached to each separate action", () => {
  const { lines } = review(
    "We need several modules wrapped up. The items in progress include account registration and management, document archiving and management, and the approval workflow.",
  );
  assert.ok(
    lines.some((l) => l.includes("account") && l.includes("management")),
  );
  assert.ok(
    lines.some((l) => l.includes("document") && l.includes("management")),
  );
});

test("task lists for existing work keep the entire device constraint", () => {
  const { tasks } = review(
    "You verify exports on both phones and tablets, and run a quick test import.",
  );
  assert.deepEqual(tasks, [
    "verify exports on both phones and tablets",
    "run a quick test import",
  ]);
});

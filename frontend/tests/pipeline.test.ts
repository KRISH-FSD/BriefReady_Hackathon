import test from "node:test";
import assert from "node:assert/strict";
import { analyse } from "../src/analysis.ts";
import { outputs } from "../src/outputs.ts";
import { eligibleQuote } from "../src/context.ts";
const tasks = (text: string) =>
  outputs(analyse(text)).Checklist.items.map((i) => i.quote);

test("segmentation preserves UTF-16 evidence and informal exclusions", () => {
  const text = "👋\r\nClient:\u00a0Build a website。We dont need checkout！";
  const rows = analyse(text);
  assert.deepEqual(tasks(text), ["website"]);
  assert.ok(
    rows.some(
      (i) => i.polarity === "exclude" && i.quote === "We dont need checkout",
    ),
  );
  for (const i of rows)
    for (const e of i.evidence ?? [])
      assert.equal(text.slice(e.start, e.end), e.quote);
});

test("quality checks survive structural extraction without inventing tasks", () => {
  for (const phrase of [
    "better performance",
    "highest accuracy",
    "multiple templates",
    "full coverage",
    "high availability",
  ]) {
    const s = "The portal must support " + phrase + ".";
    assert.ok(
      analyse(s).some(
        (x) => x.quote === phrase && !x.task && x.status === "Unclear",
      ),
      phrase,
    );
  }
  assert.ok(
    !analyse("No need for better performance.").some(
      (x) => x.label === "Comparison baseline",
    ),
  );
  assert.ok(
    !analyse("We need high availability of 99.99%.").some(
      (x) => x.label === "Quality target",
    ),
  );
});

test("explicit lists retain complete compounds and passive subjects", () => {
  assert.deepEqual(
    tasks(
      "The system shall support audit trails, batch labels and meter readings.",
    ),
    ["audit trails", "batch labels", "meter readings"],
  );
  assert.deepEqual(tasks("The invoice generator must be implemented."), [
    "invoice generator",
  ]);
  assert.deepEqual(tasks("The invoice generator must not be implemented."), []);
});

test("unknown compound features and page bounds retain meaning", () => {
  assert.deepEqual(
    tasks("Configure grain inspection and moisture monitoring."),
    ["grain inspection", "moisture monitoring"],
  );
  assert.deepEqual(
    tasks("Maybe configure grain inspection and moisture monitoring."),
    [],
  );
  const pageRows = (n: number) =>
    analyse(
      "Build a website with up to 7 pages. We need " + n + " pages.",
    ).filter((r) => r.label === "Page count");
  assert.ok(pageRows(6).every((i) => i.status === "Confirmed"));
  assert.equal(pageRows(8).filter((i) => i.conflict).length, 2);
});

test("domain gaps are tied to confirmed work even in short briefs", () => {
  for (const [work, label, detail] of [
    ["mobile app", "Platforms", "for Android"],
    ["dashboard", "Data source", "using our API"],
    ["logo", "Requirements", "in SVG"],
  ]) {
    const gap = analyse("Build a " + work + ".").find((i) => i.label === label);
    assert.ok(
      gap &&
        gap.status === "Missing" &&
        !gap.quote &&
        gap.reason &&
        (label === "Requirements" || gap.related?.length) &&
        gap.question.includes(work),
      work,
    );
    assert.ok(
      !analyse("Build a " + work + " " + detail + ".").some(
        (i) =>
          i.label === label &&
          (label !== "Requirements" || i.question.includes("file formats")),
      ),
      work,
    );
  }
  assert.ok(
    !analyse("Maybe a dashboard later.").some((i) => i.label === "Data source"),
  );
});

test("quoted evidence survives repeated spans, conditions and speaker changes", () => {
  const source =
    "Client: Configure grain inspection and moisture monitoring.\nMe: Add pricing.\nClient: No card payments. Maybe add a store later.";
  assert.deepEqual(tasks(source), ["grain inspection", "moisture monitoring"]);
  for (const row of analyse(source)) {
    if (row.status === "Missing") assert.ok(!row.quote && row.reason);
    else
      for (const e of row.evidence!)
        assert.equal(source.slice(e.start, e.end), e.quote);
  }
});

test("conversational list introductions distinguish requested work from proposals", () => {
  assert.deepEqual(
    tasks(
      "For the office, we will need the usual visitor badges, key cards and parking passes.",
    ),
    ["visitor badges", "key cards", "parking passes"],
  );
  const s =
    "What we need you to implement in the portal: • A visitor list • A departure log";
  assert.equal(tasks(s).length, 2);
  assert.deepEqual(
    tasks("In your proposal: • A visitor list • A departure log"),
    [],
  );
});

test("a whole obligation is reviewable, never a bare object or freelancer qualification", () => {
  const q = "archive manifests";
  const allowed = (s: string, quote = q) => eligibleQuote(s, quote, analyse(s));
  const s = "Freight clerks must be able to " + q + ".";
  assert.equal(allowed(s), true);
  assert.equal(allowed(s, "manifests"), false);
  assert.equal(allowed("A developer must be able to " + q + "."), false);
  assert.equal(allowed("Inspectors must not be able to " + q + "."), false);
  assert.deepEqual(tasks(s), []);
});

test("job post headings, nested form fields, and adjective-modified deliverables", () => {
  const post = [
    "I'm looking for a straightforward landing page to facilitate contact. The main purpose of this page is to get people to reach out to me.",
    "",
    "Key requirements:",
    "- Should have a contact form as the primary means for visitors to get in touch.",
    "- The contact form must include fields for:",
    "- Name",
    "- Email",
    "- Phone number",
    "- Message",
    "",
    "Ideal skills and experience:",
    "- Proficiency in web design and development",
    "- Experience with creating user-friendly contact forms",
    "- Ability to ensure the page is responsive and visually appealing",
    "",
    "I look forward to your proposals!",
  ].join("\n");
  const rows = analyse(post);
  assert.deepEqual(tasks(post), [
    "landing page",
    "Should have a contact form as the primary means for visitors to get in touch",
  ]);
  assert.ok(
    rows.some((i) => i.quote === "straightforward" && i.status === "Unclear"),
  );
  assert.ok(!rows.some((i) => i.label === "Speaker"));
  assert.ok(rows.some((i) => i.label === "Field" && i.quote === "Name"));
  for (const i of rows)
    for (const e of i.evidence ?? [])
      assert.equal(post.slice(e.start, e.end), e.quote);
});

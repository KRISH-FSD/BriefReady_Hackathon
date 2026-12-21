import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse } from "../src/analysis.ts";
test("quoted and non-client lines never become tasks", () => {
  const text =
    "Client: Add search.\nMe: add login\n[10:32] Alex: Build a shop\nClient: Features: booking\n> Add a chatbot.";
  assert.deepEqual(
    analyse(text)
      .filter((i) => i.task && !i.question)
      .map((i) => i.quote),
    ["search", "booking"],
  );
});
test("decimals and exceptions preserve literal scope", () => {
  const rows = analyse(
    "Budget is $2.5k. A simple interest tool for clean energy and fast food. Make it reliable.",
  );
  assert.ok(rows.some((i) => i.quote === "Budget is $2.5k"));
  assert.deepEqual(
    rows.filter((i) => i.label === "Design or quality").map((i) => i.quote),
    ["reliable"],
  );
});

test("negation exceptions and conditions keep the right action", () => {
  for (const text of [
    "Don't forget to add a contact form.",
    "No problem, add a gallery.",
    "Send an email if payment fails.",
  ])
    assert.ok(
      analyse(text).some((i) => i.task && i.status === "Confirmed"),
      text,
    );
  for (const text of [
    "We don't have the content yet.",
    "I will provide the logo.",
    "If budget allows, add live chat.",
  ])
    assert.ok(
      !analyse(text).some((i) => i.task && i.status === "Confirmed"),
      text,
    );
});

test("repeated tasks consolidate without losing sources", () => {
  const t = "Add login. ".repeat(880);
  const work = analyse(t).filter((i) => i.task);
  assert.equal(work.length, 1);
  assert.equal(work[0].evidence?.length, 880);
});

import { answer } from "../src/analysis.ts";
import { outputs, carryEdits, reconcile } from "../src/outputs.ts";
test("deadline answers and unrelated draft edits survive reanalysis", () => {
  const text = "Build a modern site by June 10.";
  const before = analyse(text);
  const deadline = before.find((i) => i.category === "Deadline")!;
  assert.equal(answer(deadline, "soon").status, "Unclear");
  const after = before.map((i) =>
    i === deadline ? answer(i, "June 10, 2027") : i,
  );
  const base = outputs(before)["Project brief"].lines.join("\n");
  const edits = carryEdits(
    { ["Project brief" + base]: base.replace("Deliverable", "Website scope") },
    before,
    after,
  );
  const current =
    edits["Project brief" + outputs(after)["Project brief"].lines.join("\n")];
  assert.match(current, /Website scope/);
  assert.match(current, /June 10, 2027/);
  assert.ok(
    reconcile(after, text + " Add search.").some(
      (i) => i.answerEvidence?.quote === "June 10, 2027",
    ),
  );
});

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

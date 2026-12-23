import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyse,
  applicableCategories,
  resolved,
  answer,
} from "../src/analysis.ts";
import { outputs } from "../src/outputs.ts";
test("clarification closes categories only when complete", () => {
  const text =
    "Build a modern three-page site by June 10. We’ll supply the copy. No online payments.";
  let rows = analyse(text);
  assert.equal(rows.filter((i) => i.task).length, 1);
  assert.equal(rows.filter((i) => i.question).length, 4);
  assert.equal(resolved(rows).length, 3);
  rows = rows.map((i) =>
    i.label === "Pages" ? answer(i, "Home, Work, Contact") : i,
  );
  assert.equal(resolved(rows).length, 3);
  rows = rows.map((i) =>
    i.category === "Deadline" ? answer(i, "June 10 2027") : i,
  );
  assert.equal(resolved(rows).length, 4);
});
test("bakery exclusions and conflicting dates", () => {
  const text =
    "Customers should choose a pickup slot, but we aren’t ready to accept payments through the website yet. Maybe a blog later. Launch by June 10, 2027. Launch by July 11, 2027.";
  const rows = analyse(text);
  assert.deepEqual(
    rows.filter((i) => i.task).map((i) => i.quote),
    ["pickup slot"],
  );
  assert.equal(
    rows.filter((i) => i.category === "Deadline" && i.status === "Unclear")
      .length,
    2,
  );
});
test("unicode spans", () => {
  const text = "🎉 modern modern website.";
  assert.deepEqual(
    analyse(text)
      .filter((i) => i.quote === "modern")
      .map((i) => i.start),
    [3, 10],
  );
});
test("vague request asks about function and pages", () => {
  const items = analyse("Build a modern website quickly");
  for (const label of [
    "Functionality",
    "Pages",
    "Design or quality",
    "Delivery date",
  ])
    assert.ok(items.some((i) => i.label === label && i.question));
});
test("separate exclusions and unresolved conflicts", () => {
  const items = analyse("Build a website with no online payments.");
  assert.deepEqual(
    items.filter((i) => i.task).map((i) => i.quote),
    ["website"],
  );
  assert.ok(items.some((i) => i.label === "Exclusion"));
  assert.equal(
    analyse("Add login. No login.").filter(
      (i) => i.task && i.status === "Confirmed",
    ).length,
    0,
  );
});

test("features and coordinated deliverables preserve exact quotes", () => {
  const source =
    "Create a logo and brochure. Support CSV exports and password reset.";
  const rows = analyse(source).filter((i) => i.task);
  assert.deepEqual(
    rows.map((i) => i.quote),
    ["logo", "brochure", "CSV exports", "password reset"],
  );
  for (const row of rows)
    assert.equal(
      source.slice(row.start, row.start + row.quote.length),
      row.quote,
    );
});
test("milestones stay separate and invalid dates need review", () => {
  const dates = analyse(
    "Draft by June 10, 2027. Launch by July 12, 2027.",
  ).filter((i) => i.category === "Deadline");
  assert.deepEqual(
    dates.map((i) => i.status),
    ["Confirmed", "Confirmed"],
  );
  assert.equal(
    analyse("Launch by February 30, 2027.").find(
      (i) => i.category === "Deadline",
    )?.status,
    "Unclear",
  );
});
test("background, unbounded scope and negative answers", () => {
  const items = analyse("We already use a chatbot. Unlimited revisions.");
  assert.ok(!items.some((i) => i.task && i.status === "Confirmed"));
  assert.ok(items.some((i) => i.label === "Scope limits"));
  const login = analyse("Add login. No login.").find((i) => i.task)!;
  assert.equal(answer(login, "No login for launch").task, false);
});
test("explicit N/A exclusions adjust denominator while keeping Scope mandatory", () => {
  const rows = analyse(
    "Build a modern three-page site by June 10. We’ll supply the copy. No online payments.",
  );
  const excluded = { Acceptance: "No formal acceptance testing needed", Scope: "ignored" };
  assert.equal(applicableCategories(excluded).length, 5);
  assert.ok(applicableCategories(excluded).includes("Scope"));
  assert.equal(resolved(rows, excluded).length, 3);
  const briefLines = outputs(rows, excluded)["Project brief"].lines;
  assert.ok(
    briefLines.includes("Acceptance — Not applicable (No formal acceptance testing needed)"),
  );
  assert.ok(!briefLines.includes("Approval — To be confirmed"));
});

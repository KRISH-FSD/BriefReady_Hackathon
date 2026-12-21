import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse } from "../src/analysis.ts";
import { questionOptions } from "../src/questions.ts";
import { reconcile } from "../src/outputs.ts";

test("anchors exclude proposals, supplied assets and rejected features", () => {
  const rows = analyse(
    "Client: Build a modern portfolio site by Friday. No payments. We will supply the logo.\nMe: Add a store.",
  );
  const q = rows
    .filter((i) => i.generatedQuestion)
    .map((i) => i.question)
    .join(" ");
  assert.match(q, /portfolio site/);
  assert.match(q, /modern/);
  assert.match(q, /Friday/);
  assert.doesNotMatch(q, /payments|logo|store/);
  assert.ok(!rows.some((i) => i.label === "Materials"));
});
test("distinct proposals retain their own wording and conflict pairs share a question", () => {
  const rows = analyse(
    "Build a website. Maybe a blog. Maybe a chatbot. Launch by May 5, 2027. Launch by June 1, 2027.",
  );
  assert.equal(
    new Set(
      rows.filter((i) => i.label === "Possible scope").map((i) => i.question),
    ).size,
    2,
  );
  const dates = rows.filter((i) => i.conflict);
  assert.equal(dates.length, 2);
  assert.equal(dates[0].question, dates[1].question);
  assert.match(dates[0].question, /May.*June/);
});
test("regeneration follows changed scope and keeps human wording", () => {
  const old = analyse("Design a logo.");
  const edited = old.find((i) => i.label === "Approval")!;
  edited.question = "Who signs off at your office?";
  const rows = reconcile(old, "Build a dashboard.");
  assert.equal(
    rows.find((i) => i.label === "Approval")?.question,
    edited.question,
  );
  const materials = rows.find((i) => i.label === "Materials")!;
  assert.match(materials.question, /dashboard/);
  assert.match(questionOptions(materials, rows)[1], /data sources/);
});

import { targetsFor } from "../src/refine.ts";
test("skip, reviewer changes and private answers stay out of the target set", () => {
  const rows = analyse("Build a dashboard. Deliver by Monday.");
  const deadline = rows.find((i) => i.category === "Deadline")!;
  const approval = rows.find((i) => i.category === "Acceptance")!;
  deadline.question = "Review this personally";
  approval.skip = true;
  const choices = targetsFor(rows);
  assert.ok(choices.length);
  assert.ok(!choices.some((t) => [deadline.id, approval.id].includes(t.id)));
  assert.ok(!JSON.stringify(choices).includes("Review this personally"));
});
test("an unrelated proposal does not settle deliverable formats", () => {
  const rows = analyse("Create a logo.\nMe: What about a website?");
  const detail = rows.find((i) => i.label === "Requirements")!;
  assert.ok(
    questionOptions(detail, rows).some((q) => q.includes("file formats")),
  );
});

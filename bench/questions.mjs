import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { analyse } from "../frontend/src/analysis.ts";
import { targetsFor } from "../frontend/src/refine.ts";
import { questionOptions } from "../frontend/src/questions.ts";
const cases = readFileSync(
  new URL("./questions.jsonl", import.meta.url),
  "utf8",
)
  .trim()
  .split("\n")
  .map((s) => JSON.parse(s));
assert.equal(cases.length, 20);
let passed = 0;
for (const { id, text, topic, include, exclude, answered } of cases) {
  const rows = analyse(text);
  const target = rows.find(
    (r) => r.label === topic && r.status !== "Confirmed",
  );
  const choices = target ? questionOptions(target, rows) : [];
  const candidates = targetsFor(rows);
  assert.ok(candidates.length <= 5);
  for (const t of candidates) {
    const item = rows.find((i) => i.id === t.id);
    assert.ok(!item.optional && !item.skip && item.status !== "Confirmed");
    assert.equal(item.question, t.options[0]);
  }
  if (
    choices.length >= 2 &&
    choices.every(
      (q) => q.endsWith("?") && !new RegExp(exclude, "i").test(q),
    ) &&
    choices.some((q) => new RegExp(include, "i").test(q)) &&
    (!answered ||
      !rows.some((r) => r.label === answered && r.status !== "Confirmed"))
  )
    passed++;
  else console.log(id, topic, choices);
}
console.log("Context checks", passed, "/", cases.length);
assert.equal(passed, cases.length);

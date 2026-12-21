import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { analyse } from "../frontend/src/analysis.ts";
import { outputs } from "../frontend/src/outputs.ts";

const args = process.argv.slice(2);
const load = (name) =>
  readFileSync(new URL(name + ".jsonl", import.meta.url), "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
const suite = args.includes("--fresh") ? "fresh" : "development";
const seen = new Set();
const ids = new Set();
const normalize = (phrase) => phrase.toLowerCase();
function run(name, rows) {
  let tp = 0,
    fp = 0,
    fn = 0,
    exact = 0,
    spans = 0,
    empty = 0,
    leaks = 0;
  for (const { id, request, tasks } of rows) {
    assert.ok(id && !ids.has(id), id);
    ids.add(id);
    const key = normalize(request.trim()).replace(/\s+/g, " ");
    assert.ok(!seen.has(key), id);
    seen.add(key);
    const expected = tasks.map(normalize);
    assert.equal(new Set(expected).size, expected.length, id);
    for (const t of tasks) assert.ok(request.includes(t), id);
    const { items } = outputs(analyse(request)).Checklist;
    const extra = [];
    for (const i of items) {
      assert.equal(i.polarity, "include", id);
      assert.ok(i.evidence?.length, id);
      for (const e of i.evidence) {
        assert.equal(e.quote, request.slice(e.start, e.end), id);
        assert.equal(normalize(e.quote), normalize(i.quote), id);
        spans++;
      }
      const index = expected.indexOf(normalize(i.quote));
      if (index === -1) extra.push(i.quote);
      else {
        expected.splice(index, 1);
        tp++;
      }
    }
    if (!tasks.length) {
      empty++;
      if (items.length) leaks++;
    }
    fp += extra.length;
    fn += expected.length;
    if (!extra.length && !expected.length) exact++;
    else if (args.includes("--errors"))
      console.log(id, JSON.stringify({ extra, missed: expected }));
  }
  const precision = tp / (tp + fp),
    recall = tp / (tp + fn);
  console.log(
    name,
    JSON.stringify({
      requests: rows.length,
      tp,
      fp,
      fn,
      precision: 100 * precision,
      recall: 100 * recall,
      exact,
      empty,
      leaks,
      spans,
    }),
  );
  if (
    args.includes("--strict") &&
    (!(precision === 1 && recall === 1) || leaks)
  )
    process.exitCode = 1;
}
run(
  "original",
  load("evaluation").map((c, i) => ({ ...c, id: "O" + (i + 1) })),
);
const dev = load("task-development");
assert.equal(dev.length, 60);
run("development", dev);
if (suite === "fresh") {
  const fresh = load("task-fresh");
  assert.ok(fresh.length >= 60);
  run("fresh", fresh);
}

if (process.argv.includes("--validation")) {
  const validation = load("task-validation");
  assert.equal(validation.length, 80);
  run("validation", validation);
}

if (args.includes("--recall")) {
  const rows = load("task-recall");
  assert.equal(rows.length, 60);
  run("recall", rows);
}

if (args.includes("--complex")) {
  const cases = load("task-complex");
  assert.equal(cases.length, 50);
  run("complex", cases);
}

if (args.includes("--final")) {
  const cases = load("task-final");
  assert.equal(cases.length, 30);
  run("final", cases);
}

if (args.includes("--audit")) {
  const cases = load("task-audit");
  assert.equal(cases.length, 20);
  run("audit", cases);
}

if (args.includes("--transfer")) {
  const cases = load("task-transfer");
  assert.equal(cases.length, 40);
  run("transfer", cases);
}

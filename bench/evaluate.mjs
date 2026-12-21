import { readFileSync } from "node:fs";
import { analyse } from "../frontend/src/analysis.ts";

const cases = readFileSync(
  new URL("./evaluation.jsonl", import.meta.url),
  "utf8",
)
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));
const percent = (a, b) => (b ? Number(((100 * a) / b).toFixed(1)) : null);
const categories = {
  I: "Inputs",
  R: "Responsibility",
  D: "Deadline",
  A: "Acceptance",
};
function evaluate(split) {
  const times = [];
  let correct = 0,
    predicted = 0,
    actual = 0,
    valid = 0,
    spans = 0,
    found = 0,
    missing = 0,
    tp = 0,
    fp = 0,
    fn = 0;
  for (const c of cases.filter((row) => row.split === split)) {
    const start = performance.now(),
      rows = analyse(c.request);
    times.push(performance.now() - start);
    const expected = c.tasks.map((task) => task.toLowerCase());
    actual += expected.length;
    for (const item of rows) {
      if (item.status !== "Missing") {
        const evidence = item.evidence?.length ? item.evidence : [{}];
        for (const e of evidence) {
          spans++;
          if (
            e.quote &&
            e.quote === item.quote &&
            c.request.slice(e.start, e.end) === e.quote
          )
            valid++;
        }
      }
      if (
        item.task &&
        item.status === "Confirmed" &&
        item.polarity === "include"
      ) {
        predicted++;
        const index = expected.indexOf(item.quote.toLowerCase());
        if (index !== -1) {
          expected.splice(index, 1);
          correct++;
        }
      }
    }
    for (const code of c.gaps) {
      missing++;
      if (
        rows.some(
          (i) =>
            i.category === categories[code] &&
            !i.optional &&
            i.status === "Missing",
        )
      )
        found++;
    }
    const ambiguous = rows.some((i) => !i.optional && i.status === "Unclear");
    if (ambiguous && c.ambiguous) tp++;
    else if (ambiguous) fp++;
    else if (c.ambiguous) fn++;
  }
  times.sort((a, b) => a - b);
  const median = times[Math.floor(times.length / 2)];
  return {
    split,
    n: times.length,
    taskPrecision: percent(correct, predicted),
    taskRecall: percent(correct, actual),
    missingRecall: percent(found, missing),
    messageAmbiguityF1: percent(2 * tp, 2 * tp + fp + fn),
    validQuotes: percent(valid, spans),
    medianMs: Number(median.toFixed(3)),
    correct,
    predicted,
    actual,
    found,
    missing,
    valid,
    spans,
    tp,
    fp,
    fn,
  };
}
for (const split of ["development", "holdout"])
  console.log(JSON.stringify(evaluate(split)));

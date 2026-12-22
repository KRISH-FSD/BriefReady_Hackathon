import fs from "node:fs";
import { analyse } from "../frontend/src/analysis.ts";
import { outputs } from "../frontend/src/outputs.ts";
import { qualityIssues } from "../frontend/src/quality.ts";
const [rows, texts, spans] = JSON.parse(fs.readFileSync(0, "utf8"));
const stats = {};
for (const [name, text, label] of rows) {
  const v = (stats[name] ??= [0, 0, 0]);
  const flag = [...qualityIssues(text)].length > 0;
  if (flag && label) v[0]++;
  if (flag && !label) v[1]++;
  if (!flag && label) v[2]++;
}
console.log("narrow dictionary vs broad ARTA annotations TP FP FN", stats);
let exact = 0,
  withTasks = 0,
  invalid = 0;
for (const [i, text] of texts.entries()) {
  const rows = analyse(text);
  const tasks = outputs(rows).Checklist.items;
  if (tasks.length) withTasks++;
  if (i < spans.length && tasks.some((t) => t.quote === spans[i])) exact++;
  for (const row of rows)
    if (
      row.quote &&
      text.slice(row.start, row.start + row.quote.length) !== row.quote
    )
      invalid++;
}
console.log({
  unique: texts.length,
  withTasks,
  invalid,
  exactFirstFive: exact,
});

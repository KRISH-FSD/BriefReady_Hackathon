// Synthetic requests only. The running loopback companion must advertise the English parser.
// Run one split per minute to stay inside the service request limit.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { analyse } from "../frontend/src/analysis.ts";
import { outputs } from "../frontend/src/outputs.ts";
import { suggest } from "../frontend/src/provider.ts";
const splits = JSON.parse(
  readFileSync(new URL("hybrid.json", import.meta.url), "utf8"),
);
const name = process.argv[2] ?? "final";
assert.ok(Object.hasOwn(splits, name));
const tests = splits[name];
const seen = new Set();
for (const [text, tasks] of Object.values(splits).flat()) {
  assert(!seen.has(text));
  seen.add(text);
  for (const t of tasks) assert(text.includes(t));
}
const orig = fetch,
  base = "http://127.0.0.1:8010";
globalThis.fetch = (url, opts) => {
  assert(["/api/capabilities", "/api/analyse?engine=patterns"].includes(url));
  return orig(base + url, { ...opts, redirect: "error" });
};
const caps = await (
  await fetch("/api/capabilities", { signal: AbortSignal.timeout(3000) })
).json();
assert.equal(caps.parser, true);

const totals = [
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
for (const [i, [s, g]] of tests.entries()) {
  const rows = analyse(s),
    a = outputs(rows).Checklist.items.map((x) => x.quote);
  const { accepted, warning } = await suggest(
    "patterns",
    s,
    AbortSignal.timeout(5000),
    rows,
  );
  assert(!warning);
  const b = accepted.map((x) => x.quote);
  let diff = [];
  for (const [k, p] of [a, a.concat(b)].entries()) {
    let left = g.map((x) => x.toLowerCase()),
      extra = [];
    for (const q of p) {
      let ix = left.indexOf(q.toLowerCase());
      if (ix >= 0) left.splice(ix, 1);
      else extra.push(q);
    }
    const v = totals[k];
    v[0] += g.length - left.length;
    v[1] += extra.length;
    v[2] += left.length;
    v[3] += Number(!extra.length && !left.length);
    diff.push([left, extra]);
  }

  if (process.argv.includes("--errors") && diff[1].flat().length)
    console.log(i + 1, { missed: diff[1][0], extra: diff[1][1] });
}
for (const [mode, [tp, fp, fn, exact]] of totals.entries())
  console.log(name, mode ? "checklist plus suggestions" : "checklist", {
    tp,
    fp,
    fn,
    exact,
    precision: tp / (tp + fp),
    recall: tp / (tp + fn),
  });

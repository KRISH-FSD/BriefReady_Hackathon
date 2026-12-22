import fs from "node:fs";
const base = process.argv[2] + "/frontend/src/";
const { analyse } = await import(base + "analysis.ts");
const { outputs } = await import(base + "outputs.ts");
const { suggest } = await import(base + "provider.ts");
const counts = [
  [0, 0, 0],
  [0, 0, 0],
];
for (const [text, gold, result] of JSON.parse(fs.readFileSync(0, "utf8"))) {
  const rows = analyse(text);
  globalThis.fetch = async (_, opts) =>
    Response.json({ ...result, runId: JSON.parse(opts.body).runId });
  const { accepted } = await suggest(
    "patterns",
    text,
    AbortSignal.timeout(5000),
    rows,
  );
  const a = outputs(rows).Checklist.items.map((x) => x.quote);
  for (const [k, pred] of [
    a,
    a.concat(accepted.map((x) => x.quote)),
  ].entries()) {
    const left = gold.map((t) => t.toLowerCase()),
      extra = [];
    for (const t of pred) {
      const i = left.indexOf(t.toLowerCase());
      if (i < 0) extra.push(t);
      else left.splice(i, 1);
    }
    counts[k][0] += gold.length - left.length;
    counts[k][1] += extra.length;
    counts[k][2] += left.length;
    if (k && (left.length || extra.length)) console.log({ left, extra });
  }
}
console.log(process.argv[3], counts);

import test from "node:test";
import { strict as assert } from "node:assert";
import { analyse } from "../src/analysis.ts";
import { riskReason } from "../src/context.ts";
test("references link only to a single previous client subject", () => {
  const rows = analyse("We discussed a gallery. Add it.");
  const ref = rows.find((i) => i.label === "Reference")!;
  assert.equal(ref.status, "Unclear");
  assert.equal(
    ref.related?.[0],
    rows.find((i) => i.quote.includes("gallery"))?.id,
  );
  assert.ok(!rows.some((i) => i.task && i.status === "Confirmed"));
  assert.equal(
    analyse("Add a blog and a logo. Add it.").find(
      (i) => i.label === "Reference",
    )?.related,
    undefined,
  );
});
test("revisions, dependencies and unresolved language require clarification", () => {
  for (const text of [
    "Add login. Scratch that.",
    "Login வேண்டாம்.",
    "Payment vendam.",
    "Possibly add login.",
  ]) {
    assert.ok(
      !analyse(text).some((i) => i.task && i.status === "Confirmed"),
      text,
    );
  }
  const rows = analyse(
    "Build a static site. Include an admin panel. No rush. ASAP.",
  );
  assert.ok(rows.some((i) => i.conflict === "static" && i.related?.length));
  assert.equal(rows.filter((i) => i.conflict === "urgency").length, 2);
  for (const row of rows.filter((i) => i.status !== "Confirmed"))
    assert.ok(riskReason(row));
});

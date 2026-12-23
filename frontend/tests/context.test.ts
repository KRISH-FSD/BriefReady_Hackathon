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

import { matchReplies } from "../src/replies.ts";
test("reply suggestions require a unique, specific, unresolved target", () => {
  const rows = analyse("Build a website.");
  assert.equal(
    matchReplies("Deadline: 12 May 2027", rows)[0]?.item.category,
    "Deadline",
  );
  for (const text of [
    "Deadline: soon",
    "Deadline: 1 June 2027\nDeadline: 3 June 2027",
    "Me: Deadline: 10 June 2027",
    "Deadline: 3 May 2027. Pages: Home",
  ]) {
    assert.deepEqual(matchReplies(text, rows), [], text);
  }
  assert.equal(rows.find((i) => i.category === "Deadline")?.status, "Missing");
});

import { eligibleQuote } from "../src/context.ts";
test("nested task words stay attached to their deliverable", () => {
  const tasks = analyse("Build a booking site. Add login.").filter(
    (i) => i.task,
  );
  assert.deepEqual(
    tasks.map((i) => i.quote),
    ["booking site", "login"],
  );
});
test("manual and provider evidence must be unique and eligible", () => {
  for (const source of [
    "Me: Add reports",
    "No reports",
    "Maybe reports",
    "reports and reports",
    "If time permits, add reports",
    "Add daily reports",
    "We have reports",
    "Add reportsNow",
  ]) {
    assert.equal(
      eligibleQuote(source, "reports", analyse(source)),
      false,
      source,
    );
  }
  assert.ok(
    eligibleQuote(
      "Build custom reports",
      "custom reports",
      analyse("Build custom reports"),
    ),
  );
  const repeated = "No reports. Add custom reports.";
  assert.equal(eligibleQuote(repeated, "reports", analyse(repeated)), false);
  assert.equal(eligibleQuote(repeated, "reports", analyse(repeated), 3), false);
  assert.ok(
    eligibleQuote(repeated, "reports", analyse(repeated), repeated.lastIndexOf("reports")),
  );
});

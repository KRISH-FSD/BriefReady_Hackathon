import test from "node:test";
import assert from "node:assert/strict";
import { analyse } from "../src/analysis.ts";
import { outputs } from "../src/outputs.ts";
import { eligibleQuote } from "../src/context.ts";
import { reviewInput } from "../src/cloudReview.ts";
import { additional } from "../src/decisions.ts";

test("business outcomes retain evidence but do not become extra tasks", () => {
  const s =
    "👋\r\nClient: Build a dashboard to reduce errors. Our main objective is to improve response times.";
  const r = analyse(s);
  assert.deepEqual(
    r.filter((i) => i.label === "Business objective").map((i) => i.quote),
    ["to reduce errors", "improve response times"],
  );
  assert.deepEqual(
    outputs(r).Checklist.items.map((i) => i.quote),
    ["dashboard"],
  );
  assert.equal(
    additional(r).some((x) => x[2] === "Goal"),
    false,
  );
  assert.equal(
    reviewInput(s, [], r, true).findings.filter((f) => f.role === "objective")
      .length,
    2,
  );
  for (const i of r.filter((i) => i.quote))
    assert.equal(s.slice(i.start, i.start + i.quote.length), i.quote);
  assert.equal(eligibleQuote(s, "reduce errors", r), false);
  for (const context of [
    "We might build a site to generate leads.",
    "Me: Our goal is to increase revenue.",
    "The goal is not to increase sales.",
    "Our goal is to be decided.",
  ])
    assert.equal(
      analyse(context).some(
        (i) => i.label === "Business objective" && i.status === "Confirmed",
      ),
      false,
      context,
    );
});

test("hiring language never establishes scope, even for phrases with valid syntax", () => {
  const s =
    "Required skills:\n- Experience creating intuitive dashboards\n- Build a reporting portal\n- Ability to ensure the interface is responsive and visually appealing\n- Excellent communication skills\nDeliverables:\n- Add a booking form.";
  const r = analyse(s);
  for (const q of ["intuitive", "responsive", "visually appealing"])
    assert.ok(
      r.some(
        (i) =>
          i.quote === q &&
          i.status === "Unclear" &&
          !i.task &&
          i.question.endsWith("?"),
      ),
      q,
    );
  assert.equal(eligibleQuote(s, "reporting portal", r), false);
  assert.ok(!r.some((i) => i.quote.includes("communication")));
  assert.deepEqual(
    outputs(r).Checklist.items.map((i) => i.quote),
    ["Add a booking form"],
  );
});
test("structural matches still get independent design checks", () => {
  const s =
    "Build a website.\nKey requirements:\n- The site must be responsive and user-friendly.\n- The interface should look simple and visually appealing.";
  const r = analyse(s);
  assert.ok(
    r.some(
      (i) => i.quote === "responsive" && i.status === "Confirmed" && !i.task,
    ),
  );
  for (const q of ["simple", "user-friendly", "visually appealing"])
    assert.ok(r.some((i) => i.quote === q && i.status === "Unclear"));
  assert.deepEqual(
    outputs(r).Checklist.items.map((i) => i.quote),
    ["website"],
  );
});
test("do not propose generic field fragments or excluded qualifications", () => {
  const s =
    "Key requirements:\n- The registration form must include fields for:\n- Organisation\n- Location\nPreferred skills:\n- Experience with accessible websites";
  const r = analyse(s);
  for (const q of [
    "fields",
    "fields for",
    "Organisation",
    "accessible websites",
  ])
    assert.equal(eligibleQuote(s, q, r), false, q);
});

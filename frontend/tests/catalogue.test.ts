import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse } from "../src/analysis.ts";
import { targetsFor } from "../src/refine.ts";
import { verifiedDrafts, applyQuestions } from "../src/drafts.ts";
import { outputs } from "../src/outputs.ts";
const client =
  "i need a ecommerse website with upto 10 pages and no payment integration needed just website is enough with images of products.";
const questions = (s: string) =>
  analyse(s)
    .filter((i) => i.status !== "Confirmed" && !i.optional)
    .map((i) => i.question)
    .join(" ");
test("the client example preserves the cap and exclusion without inventing checkout", () => {
  const rows = analyse(client);
  assert.deepEqual(
    outputs(rows).Checklist.items.map((i) => i.quote),
    ["website"],
  );
  assert.equal(
    rows.find((i) => i.polarity === "exclude")?.quote,
    "no payment integration needed",
  );
  assert.equal(
    rows.find((i) => i.label === "Page count")?.quote,
    "upto 10 pages",
  );
  assert.ok(
    rows.some(
      (i) => i.status === "Confirmed" && i.quote === "images of products",
    ),
  );
  for (const r of rows)
    if (r.quote)
      assert.equal(client.slice(r.start, r.start + r.quote.length), r.quote);
  const q = questions(client);
  for (const value of [
    "10-page limit",
    "How many products",
    "browse products",
    "Who will supply",
    "update product listings",
  ])
    assert.ok(q.includes(value), q);
  assert.doesNotMatch(q, /reconcile|this project|which payment gateway/i);
});
test("known retail decisions, supplied materials and exclusions do not generate redundant prompts", () => {
  const q = questions(
    "Build an online store for 125 products. We will provide product images. Include checkout. Launch by 12 August 2027.",
  );
  assert.doesNotMatch(
    q,
    /how many products|who will supply|only browse|delivery date/i,
  );
  assert.match(
    questions(
      "We need an e-commerce website with up to 7 pages and no payments. Just a catalogue for our furniture.",
    ),
    /7-page limit/,
  );
  assert.match(
    questions(
      "Build an ecommerce website for a tea brand. No online orders. We will manage the product listings.",
    ),
    /How many products/,
  );
  assert.doesNotMatch(
    questions(
      "Build an ecommerce website for a tea brand. No online orders. We will manage the product listings.",
    ),
    /place orders|update product listings/,
  );
});
test("real conflicts still surface and context from another speaker cannot establish product scope", () => {
  assert.match(questions("Build a website with login. No login."), /reconcile/);
  assert.doesNotMatch(
    questions(
      "Client: Build a school website.\nFreelancer: Sell products in an online store.",
    ),
    /How many products/,
  );
  assert.doesNotMatch(
    questions("Build a website. Maybe add an online store next year."),
    /How many products/,
  );
});
test("drafts require explicit approval, grounding and unique open decisions", () => {
  const rows = analyse(client);
  const targets = targetsFor(rows);
  const pages = targets.find((t) => t.topic === "Pages")!;
  const entry = {
    id: pages.id,
    topic: pages.topic,
    question:
      "Which sections should share a page to stay within the 10-page cap?",
    evidence: "upto 10 pages",
  };
  const extra = {
    id: -1,
    topic: "Product grouping",
    question: "How should products be grouped for visitors to explore?",
    evidence: "website",
  };
  const proposals = verifiedDrafts(
    client,
    targets,
    [entry, extra, entry],
    rows,
  );
  assert.equal(proposals.length, 2);
  const next = applyQuestions(rows, proposals);
  assert.equal(next.at(-1)?.status, "Missing");
  assert.ok(!rows.some((r) => r.question === entry.question));
  assert.deepEqual(outputs(next).Checklist, outputs(rows).Checklist);
  for (const overrides of [
    { question: "Do you need 20 pages?" },
    { question: "Should we use Stripe?" },
    { question: "Can we add payment integration?" },
    { question: "What colour should the spaceship be?" },
    { id: 31337 },
    { evidence: "invented" },
  ]) {
    assert.deepEqual(
      verifiedDrafts(client, targets, [{ ...entry, ...overrides }], rows),
      [],
    );
  }
});
test("multiple milestones, ambiguous deliverables and supplied assets keep their own context", () => {
  const q = questions(
    "Client: Please design a logo. Draft by Friday. Launch by Monday. We will send the photos. Maybe a style guide.\nMe: Include a web app.",
  );
  assert.match(q, /Friday/);
  assert.match(q, /Monday/);
  assert.match(q, /style guide/);
  assert.doesNotMatch(q, /Who will supply the materials/);
});

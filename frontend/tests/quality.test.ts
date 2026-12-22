import test from "node:test";
import assert from "node:assert/strict";
import { analyse } from "../src/analysis.ts";
test("unclear requirements retain original evidence without adding work", () => {
  for (const quote of [
    "several pages",
    "often refresh",
    "strong security",
    "sufficient storage",
  ]) {
    const text = "Build a website. We need " + quote + ".";
    const item = analyse(text).find((i) => i.quote === quote);
    assert.equal(item?.status, "Unclear", quote);
    assert.equal(item?.start, text.indexOf(quote));
    assert.ok(item?.question.endsWith("?") && !item.task);
  }
  for (const text of [
    "Me: Add several pages.",
    "No need for strong security.",
    "Provide sufficient storage, at least 20 GB.",
    "We need a good morning greeting.",
  ])
    assert(
      !analyse(text).some((i) =>
        [
          "Acceptance threshold",
          "Quality target",
          "Unspecified quantity",
        ].includes(i.label),
      ),
    );
});

test("full artifact names preserve task boundaries and actor", () => {
  const tasks = (text: string) =>
    analyse(text)
      .filter((i) => i.task && i.status === "Confirmed")
      .map((i) => i.quote);
  assert.deepEqual(
    tasks(
      "Add warranty registration and an order history page. Supply editable files.",
    ),
    ["warranty registration", "order history page", "editable files"],
  );
  assert.deepEqual(
    tasks("Our team will supply editable files. No warranty registration."),
    [],
  );
});

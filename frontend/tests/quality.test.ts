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

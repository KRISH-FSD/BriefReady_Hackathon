import test from "node:test";
import assert from "node:assert/strict";
import { analyse, resolved } from "../src/analysis.ts";
import { outputs } from "../src/outputs.ts";
import { requestReview, reviewInput, applyReview } from "../src/cloudReview.ts";

test("only reviewed conflict pairs reopen tasks, answers remain private", async (t) => {
  const source =
    "Build a website. Add login. No accounts.\nMe: Build a forum.";
  const rows = analyse(source);
  const input = reviewInput(source, [], rows, true);
  assert.ok(!input.findings.some((f) => f.quote.includes("forum")));
  const first = rows.find((r) => r.quote === "login")!.id;
  const second = rows.find((r) => r.quote === "No accounts")!.id;
  const changed = rows.map((r) =>
    r.id === first ? { ...r, answer: "private change" } : r,
  );
  assert.ok(
    !reviewInput(source, [], changed, true).findings.some(
      (f) => f.id === first,
    ),
  );
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = async (_, opts) => {
    const body = JSON.parse(String(opts?.body));
    assert.equal(body.checkPhrases, true);
    assert.deepEqual(body.findings, input.findings);
    return Response.json({
      ok: true,
      version: 1,
      runId: body.runId,
      conflicts: [
        { first, second },
        { first: second, second: first },
        { first: 900, second: 222 },
      ],
      drafts: [],
      ambiguities: [],
      tasks: ["accounts", "forum"],
    });
  };
  const choices = await requestReview(
    source,
    [],
    rows,
    new AbortController().signal,
    true,
  );
  assert.equal(choices.length, 1);
  assert.equal(choices[0].kind, "conflict");
  assert.deepEqual(applyReview(source, changed, choices), changed);
  const next = applyReview(source, rows, choices);
  assert.equal(
    next.filter((i) => i.conflict && i.status === "Unclear").length,
    2,
  );
  assert.ok(!resolved(next).includes("Scope"));
  assert.deepEqual(
    outputs(next).Checklist.items.map((i) => i.quote),
    ["website"],
  );
  assert.equal(outputs(rows).Checklist.items.length, 2);
});

test("richer Gemini tasks supersede narrow overlapping fragments while exclusions stay blocked", async (t) => {
  const source =
    "Deliver complete source code, database, documentation and deployment support. No live trading.";
  const rows = analyse(source);
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = async (_, opts) => {
    const body = JSON.parse(String(opts?.body));
    return Response.json({
      ok: true,
      version: 1,
      runId: body.runId,
      conflicts: [],
      drafts: [],
      ambiguities: [],
      tasks: ["database", "documentation", "deployment support", "live trading"],
    });
  };
  const choices = await requestReview(
    source,
    [],
    rows,
    new AbortController().signal,
    true,
  );
  const taskQuotes = choices
    .filter((c) => c.kind === "task")
    .map((c) => c.quote);
  assert.ok(taskQuotes.includes("database"));
  assert.ok(taskQuotes.includes("documentation"));
  assert.ok(taskQuotes.includes("deployment support"));
  assert.ok(!taskQuotes.includes("live trading"));
  const applied = applyReview(source, rows, choices);
  const checklistQuotes = outputs(applied).Checklist.items.map((i) => i.quote);
  assert.ok(checklistQuotes.includes("database"));
  assert.ok(checklistQuotes.includes("documentation"));
  assert.ok(checklistQuotes.includes("deployment support"));
  assert.ok(!checklistQuotes.includes("support"));
});

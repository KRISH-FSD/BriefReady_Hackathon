import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse } from "../src/analysis.ts";
import { outputs } from "../src/outputs.ts";
import { eligibleQuote } from "../src/context.ts";
const tasks = (message: string) =>
  outputs(analyse(message)).Checklist.items.map((i) => i.quote);
test("past scope, actors and destinations stay separate from requested work", () => {
  for (const text of [
    "Our previous store used live chat.",
    "Our team will design the website.",
    "We manage the shop ourselves.",
    "The dashboard is slow.",
    "We talked about adding a chatbot.",
  ]) {
    assert.deepEqual(tasks(text), [], text);
  }
  assert.deepEqual(
    tasks("Please add a booking calendar to our current dashboard."),
    ["booking calendar"],
  );
  assert.equal(eligibleQuote("Our old site had a blog", "blog", []), false);
});
test("retain the complete object, not a nested feature, including beside a URL", () => {
  const message =
    "Reference https://shop.example.org/login. 🚀 Build a login page and a newsletter signup form.";
  assert.deepEqual(tasks(message), ["login page", "newsletter signup form"]);
  for (const item of outputs(analyse(message)).Checklist.items)
    assert.equal(
      message.slice(item.start, item.start + item.quote.length),
      item.quote,
    );
});
test("qualifiers apply to the proposal without discarding agreed work", () => {
  assert.deepEqual(
    tasks("Add file uploads and maybe add order tracking later."),
    ["file uploads"],
  );
  assert.deepEqual(tasks("I'd like a web app with search."), [
    "web app",
    "search",
  ]);
  assert.deepEqual(tasks("Make it like our website."), []);
});

test("list continuations require a requested first item", () => {
  assert.deepEqual(tasks("Only a flyer and a brochure."), [
    "flyer",
    "brochure",
  ]);
  assert.deepEqual(tasks("Our previous site had a flyer and a brochure."), []);
});

test("prototypes, quantities and destinations preserve the intended scope", () => {
  assert.deepEqual(
    tasks("Please design a web app prototype and three banners."),
    ["web app prototype", "three banners"],
  );
  assert.deepEqual(tasks("Add a feedback form to our alumni site."), [
    "feedback form",
  ]);
  assert.deepEqual(tasks("Our former agency set up the platform."), []);
  assert.deepEqual(tasks("Include customer accounts. No Google login."), [
    "customer accounts",
  ]);
  assert.deepEqual(tasks("Include customer accounts. No login."), []);
});

test("estimates and capability checks do not establish agreement", () => {
  assert.deepEqual(tasks("We need a quote for a website and an app."), []);
  assert.deepEqual(tasks("Please advise on whether to add file uploads."), []);
});

test("complete task names retain counts and source offsets", () => {
  const source =
    "🎨 Create four posters, a product catalogue and a digital menu. Add a date range filter.";
  assert.deepEqual(tasks(source), [
    "four posters",
    "product catalogue",
    "digital menu",
    "date range filter",
  ]);
  for (const i of outputs(analyse(source)).Checklist.items)
    assert.equal(source.slice(i.start, i.start + i.quote.length), i.quote);
});
test("distinguish wishlist functionality from tentative plans", () => {
  assert.deepEqual(tasks("Build a store with a wishlist and checkout."), [
    "store",
    "wishlist",
    "checkout",
  ]);
  assert.deepEqual(tasks("On our wish list: add a blog."), []);
  assert.deepEqual(tasks("Please map out the process."), []);
});
test("distinguish compatible alternatives from contradictory revisions", () => {
  assert.deepEqual(tasks("No chatbot. Add live chat instead."), ["live chat"]);
  assert.deepEqual(tasks("Add a blog. Build a shop instead."), []);
  assert.deepEqual(tasks("No login. Enable login instead."), []);
});

test("channel exclusions do not exclude checkout or imply another method", () => {
  assert.deepEqual(tasks("Add guest checkout. Skip card payments."), [
    "guest checkout",
  ]);
  for (const text of [
    "Add guest checkout. No checkout.",
    "Include checkout. No payments.",
    "Add guest checkout. No guest checkout.",
  ])
    assert.deepEqual(tasks(text), [], text);
});
test("polite requests still respect conditions and speakers", () => {
  assert.deepEqual(tasks("Could you also please include a consent form?"), [
    "consent form",
  ]);
  for (const text of [
    "Could you also include a consent form if time allows?",
    "Me: Please add a donation link.",
    "Our previous site had an RSS feed.",
    "What would a price list cost?",
    "Maybe progress tracking in phase two.",
  ])
    assert.deepEqual(tasks(text), [], text);
});
test("match complete feature names and exact evidence", () => {
  const source =
    "📬 Add a notification panel, a booking link and an activity feed. Include attendance tracking.";
  assert.deepEqual(tasks(source), [
    "notification panel",
    "booking link",
    "activity feed",
    "attendance tracking",
  ]);
  for (const i of outputs(analyse(source)).Checklist.items)
    assert.equal(source.slice(i.start, i.start + i.quote.length), i.quote);
});

test("qualified suppliers retain their work and new requests keep their scope", () => {
  assert.deepEqual(
    tasks(
      "Our local print agency will design the brochure. Please add document uploads and an approval workflow.",
    ),
    ["document uploads", "approval workflow"],
  );
  assert.deepEqual(tasks("Build a dashboard for our marketing team."), [
    "dashboard",
  ]);
  assert.deepEqual(
    tasks("My in-house design team will produce the source files."),
    [],
  );
});

test("supplier commitments survive an unfamiliar action verb", () => {
  assert.deepEqual(
    tasks("Our creative team will polish the logo. Add case routing."),
    ["case routing"],
  );
  assert.deepEqual(tasks("Our developer will refresh the website."), []);
});

test("typed transfers preserve the object, offset and ownership", () => {
  const message =
    "📚 Client requests follow. Please add homework uploads, assignment downloads and audio uploads.";
  assert.deepEqual(tasks(message), [
    "homework uploads",
    "assignment downloads",
    "audio uploads",
  ]);
  for (const row of outputs(analyse(message)).Checklist.items)
    assert.equal(
      message.slice(row.start, row.start + row.quote.length),
      row.quote,
    );
  for (const text of [
    "Maybe assignment uploads later.",
    "No assignment uploads.",
    "Our developer will implement assignment uploads.",
    "Me: Add assignment uploads.",
    "Assignment uploads are slow.",
    "If approved, enable assignment uploads.",
  ])
    assert.deepEqual(tasks(text), [], text);
});
test("dashboard delivery differs from placement on the existing dashboard", () => {
  assert.deepEqual(tasks("Create a chart of pending orders on a dashboard."), [
    "chart of pending orders",
    "dashboard",
  ]);
  for (const target of [
    "our dashboard",
    "the dashboard",
    "an existing dashboard",
  ])
    assert.deepEqual(
      tasks("Create a chart of pending orders on " + target + "."),
      ["chart of pending orders"],
    );
});

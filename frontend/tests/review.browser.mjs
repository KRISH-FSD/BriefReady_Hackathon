import { strict as assert } from "node:assert";
import test from "node:test";
import { chromium } from "playwright";
import { preview } from "vite";

test("answer from a filtered finding without losing review context", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => browser.close());
  for (const width of [1120, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 685 } });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const button = (name) => page.getByRole("button", { name, exact: true });
    await page.goto(server.resolvedUrls.local[0]);
    await button("Mobile app").click();
    await button("Analyse request").click();
    const missing = page.getByRole("button", { name: /^Missing / });
    await missing.click();
    await page
      .locator(".finding summary")
      .filter({ hasText: /^Materials/ })
      .click();
    await page.evaluate(() => window.scrollTo(0, 90));
    const y = await page.evaluate(() => scrollY);
    const trigger = button("Answer question");
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Materials" });
    await dialog.waitFor();
    assert.equal(await page.evaluate(() => scrollY), y);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await page.evaluate(() => scrollY), y);
    assert.equal(
      await trigger.evaluate((e) => e === document.activeElement),
      true,
    );
    await trigger.click();
    await button("Record answer").click();
    await dialog.getByRole("alert").waitFor();
    await dialog.getByLabel("Client answer").fill("Client supplies photos");
    await page.keyboard.press("Enter");
    await button("Questions (5)").waitFor();
    assert.equal(await missing.getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator(".finding").count(), 2);
    await button("Undo").click();
    assert.equal(await page.locator(".finding").count(), 3);
    assert.deepEqual(errors, []);
    await page.close();
  }
});

test("standalone review, edits, copy and undo follow the worked example", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => browser.close());
  const p = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
    viewport: { width: 1280, height: 760 },
  });
  p.setDefaultTimeout(5000);
  const errors = [],
    sent = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.method() === "POST") sent.push(r.url());
  });
  const button = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(server.resolvedUrls.local[0]);
  const analyse = button("Analyse request");
  await analyse.click();
  await p.getByRole("alert").waitFor();
  await button("Website redesign").click();
  await analyse.press("Enter");
  const score = async (value) =>
    assert.equal(await p.locator(".ring b").textContent(), value);
  await score("50%");
  await button("Brief").click();
  assert.match(
    await p.getByLabel("Checklist", { exact: true }).inputValue(),
    /^☐ [^\n]*three-page site[^\n]*$/i,
  );
  const brief = p.getByLabel("Project brief", { exact: true });
  await brief.fill((await brief.inputValue()) + "\nReview with design team");
  await button("Questions (4)").click();
  const answer = async (label, text) => {
    const article = p
      .locator("article")
      .filter({ has: p.getByText(label, { exact: true }) });
    await article.locator("input").fill(text);
    await article.locator("input").press("Enter");
  };
  await answer("Pages", "Home, Pricing and Contact");
  await score("50%");
  await answer("Delivery date", "2027");
  await score("67%");
  await button("Undo").click();
  await score("50%");
  await button("Redo").click();
  await button("Brief").click();
  assert.match(await brief.inputValue(), /Review with design team/);
  await button("Copy all").click();
  await p.getByText("Copied", { exact: true }).waitFor();
  assert.match(
    await p.evaluate(() => navigator.clipboard.readText()),
    /Review with design team/,
  );
  await p.reload();
  await p.setViewportSize({ width: 320, height: 640 });
  const input = p.locator("#request");
  await input.fill("x".repeat(10001));
  await analyse.click();
  await p.getByRole("alert").waitFor();
  const long =
    "Build a website. " + "Add login. ".repeat(900) + "🚀 No payments.";
  await input.fill(long);
  await analyse.click();
  await button("Brief").click();
  const checklist = await p
    .getByLabel("Checklist", { exact: true })
    .inputValue();
  assert.equal(checklist.match(/login/g)?.length, 1);
  assert.doesNotMatch(checklist, /payments/);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(sent, []);
});

test("review a matched reply and cancel a cloud preview without sending the request", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const b = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => b.close());
  const p = await b.newPage({ viewport: { width: 360, height: 720 } });
  p.setDefaultTimeout(5000);
  let sent = 0;
  await p.route("**/api/capabilities", (r) =>
    r.fulfill({ json: { gemini: true, parser: true } }),
  );
  await p.route("**/api/analyse**", (r) => {
    sent++;
    return r.fulfill({ status: 504, json: { ok: false } });
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(server.resolvedUrls.local[0]);
  await btn("Website redesign").click();
  await btn("Analyse request").click();
  await btn("Questions (4)").click();
  await p.getByText("Match a client reply").click();
  const date = "Deadline: June 10 2027";
  await p.getByLabel("Paste client reply").fill(date);
  await btn("Review answer").click();
  const dialog = p.getByRole("dialog");
  assert.equal(await dialog.getByLabel("Client answer").inputValue(), date);
  await p.keyboard.press("Escape");
  await btn("Questions (4)").waitFor();
  await btn("Review answer").click();
  await dialog.getByRole("button", { name: "Record answer" }).click();
  await btn("Questions (3)").waitFor();
  await btn("Undo").click();
  await btn("Questions (4)").waitFor();
  await btn("Source").click();
  await p.getByText("Check for missed tasks").click();
  await btn("Preview Google Gemini request").click();
  assert.match(
    await p.getByLabel("Outgoing text").inputValue(),
    /three-page site/,
  );
  await p.keyboard.press("Escape");
  assert.equal(sent, 0);
  await btn("Preview Google Gemini request").click();
  await btn("Send once to Google").click();
  await p.getByText(/cancelled or timed out/).waitFor();
  assert.equal(sent, 1);
  await btn("Back to findings").click();
  await btn("Brief").click();
  assert.match(
    await p.getByLabel("Checklist", { exact: true }).inputValue(),
    /three-page site/,
  );
});

test("long findings keep source accessible and reflow across the breakpoint", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 1440, height: 750 } });
  p.setDefaultTimeout(5000);
  const btn = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(server.resolvedUrls.local[0]);
  await p
    .locator("#request")
    .fill(
      "Build a website. Maybe " +
        "x".repeat(380) +
        ". " +
        "If time permits, add a blog. ".repeat(30),
    );
  await btn("Analyse request").click();
  const check = async (width) => {
    const overflow = await p.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll(
          "aside,.panel,.source, .finding summary,nav,.actions",
        ),
      ]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        .map((el) => [el.className, el.clientWidth, el.scrollWidth]),
    );
    assert.deepEqual(overflow, [], String(width));
  };
  for (const width of [1806, 1120, 820, 761, 760, 390, 320]) {
    await p.setViewportSize({ width, height: width > 900 ? 780 : 600 });
    await p.locator(".finding").last().scrollIntoViewIfNeeded();
    await check(width);
    if (width > 760) {
      const box = await p.locator("aside").boundingBox();
      assert.ok(
        box.y >= 0 && box.y + box.height <= 780,
        width + " sticky sidebar",
      );
      await p.locator(".category").last().focus();
      assert.ok(
        await p
          .locator(".category")
          .last()
          .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
      );
    } else {
      await btn("Source").click();
      await check(width);
      await btn("Back to findings").click();
    }
    const row = p
      .locator(".finding")
      .filter({ hasText: "Possible scope" })
      .first();
    await row.locator("summary").click();
    await check(width);
    await row.locator("summary").click();
  }
});

test("question refinement needs consent, selection and one undo", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 390, height: 760 } });
  p.setDefaultTimeout(5000);
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const calls = [];
  await p.route("**/api/capabilities", (r) =>
    r.fulfill({ json: { gemini: true } }),
  );
  await p.route("**/api/analyse**", (r) => {
    const request = r.request(),
      body = request.postDataJSON();
    calls.push({
      url: request.url(),
      consent: request.headers()["x-briefready-consent"],
      body,
    });
    const target = body.targets.find((i) => i.topic === "Pages");
    return r.fulfill({
      json: {
        ok: true,
        runId: body.runId,
        version: 1,
        picks: [
          {
            id: target.id,
            choice: calls.length === 1 ? 1 : 900,
            reason: "specificity",
          },
        ],
      },
    });
  });
  await p.goto(server.resolvedUrls.local[0]);
  await btn("Website redesign").click();
  await btn("Analyse request").click();
  await btn("Questions (4)").click();
  const pages = p.getByLabel("Question for Pages");
  const before = await pages.inputValue();
  await btn("Preview Gemini review").click();
  assert.match(
    await p.getByLabel("Gemini question data").inputValue(),
    /three-page site/,
  );
  await p.keyboard.press("Escape");
  assert.equal(calls.length, 0);
  await btn("Preview Gemini review").click();
  await btn("Send once to Google").click();
  await btn("Apply selected wording").waitFor();
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /engine=questions$/);
  assert.equal(calls[0].consent, calls[0].body.runId);
  assert.equal(await pages.inputValue(), before);
  await p.locator(".questionReview input").check();
  await btn("Apply selected wording").click();
  assert.notEqual(await pages.inputValue(), before);
  await btn("Undo").click();
  assert.equal(await pages.inputValue(), before);
  await btn("Preview Gemini review").click();
  await btn("Send once to Google").click();
  await p.getByText(/invalid result/).waitFor();
  assert.equal(await pages.inputValue(), before);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
});

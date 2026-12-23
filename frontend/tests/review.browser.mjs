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
  await btn("AI mode").click();
  await btn("Analyse request").click();
  await btn("Continue locally").click();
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
      const trigger = p.locator(".readinessTrigger");
      await trigger.click();
      const rd = p.locator("dialog.readinessDialog[open]");
      await rd.waitFor();
      await rd.locator(".category").last().focus();
      assert.ok(
        await rd
          .locator(".category")
          .last()
          .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
      );
      await rd.getByRole("button", { name: "Close", exact: true }).click();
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
  await btn("AI mode").click();
  await btn("Analyse request").click();
  await btn("Continue locally").click();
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
  await p.getByText(/invalid review/).waitFor();
  assert.equal(await pages.inputValue(), before);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
});

test("dynamic Gemini wording and new topic require opt-in and cannot create tasks", async (t) => {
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
        drafts: [
          {
            id: target.id,
            topic: "Pages",
            question:
              "Which sections should share a page to stay within the 10-page cap?",
            evidence: "upto 10 pages",
          },
          {
            id: -1,
            topic: "Product grouping",
            question: "How should products be grouped for visitors to explore?",
            evidence: "website",
          },
          {
            id: body.targets[0].id,
            topic: body.targets[0].topic,
            question: "Should we add Stripe?",
            evidence: "website",
          },
        ],
      },
    });
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p
    .locator("#request")
    .fill(
      "i need a ecommerse website with upto 10 pages and no payment integration needed just website is enough with images of products.",
    );
  await btn("AI mode").click();
  await btn("Analyse request").click();
  await btn("Continue locally").click();
  const questions = p.getByRole("button", { name: /^Questions \(/ });
  await questions.click();
  const pages = p.getByLabel("Question for Pages");
  const before = await pages.inputValue();
  assert.match(before, /10-page limit/);
  assert.equal(calls.length, 0);
  await btn("Preview Gemini review").click();
  await btn("Send once to Google").click();
  const picks = p.locator(".questionReview input");
  await picks.first().waitFor();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body.dynamic, true);
  assert.equal(calls[0].consent, calls[0].body.runId);
  assert.equal(await picks.count(), 2);
  assert.equal(await pages.inputValue(), before);
  await picks.first().check();
  await picks.last().check();
  await btn("Apply selected wording").click();
  assert.match(await pages.inputValue(), /share a page/);
  assert.equal(await p.locator(".questionCard").count(), 8);
  await p.getByLabel("Question for Product grouping").waitFor();
  await btn("Brief").click();
  assert.equal(
    await p.getByLabel("Checklist", { exact: true }).inputValue(),
    "☐ “website”",
  );
  await btn("Undo").click();
  await questions.click();
  assert.equal(await pages.inputValue(), before);
  assert.equal(await p.getByLabel("Question for Product grouping").count(), 0);
});

test("initial spaCy is local, optional, evidence checked and recoverable", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => browser.close());
  const p = await browser.newPage();
  p.setDefaultTimeout(4500);
  await p.route("**/api/capabilities", (r) =>
    r.fulfill({ json: { parser: true, initialNlp: true, gemini: false } }),
  );
  const posts = [];
  await p.route("**/api/analyse**", (r) => {
    const req = r.request();
    posts.push(req.url());
    const { runId } = req.postDataJSON();
    if (posts.length > 1)
      return r.fulfill({ status: 504, json: { ok: false } });
    return r.fulfill({
      json: {
        version: 1,
        runId,
        ok: true,
        warnings: [],
        candidates: [
          "custom invoicing",
          "payments",
          "chatbot",
          "imaginary feature",
        ].map((quote) => ({
          quote,
          text: quote,
          method: "spacy",
          kind: "feature",
        })),
      },
    });
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  for (const mode of ["success", "offline", "disabled"]) {
    await p.goto(server.resolvedUrls.local[0]);
    const box = p.getByLabel(/Check for missed tasks with spaCy/);
    await box.waitFor();
    if (mode === "disabled") await box.uncheck();
    await p
      .locator("#request")
      .fill(
        "Build a clinic website. Implement custom invoicing. No payments. Maybe a chatbot later.",
      );
    await btn("Analyse request").click();
    if (mode === "success") {
      await p.getByText(/Rules \+ spaCy/).waitFor();
      assert.equal(await btn("Confirm as task").count(), 1);
      await btn("Brief").click();
      const checklist = p.getByLabel("Checklist", { exact: true });
      assert.doesNotMatch(await checklist.inputValue(), /invoicing/);
      await btn("Confirm as task").click();
      assert.match(await checklist.inputValue(), /custom invoicing/);
      await btn("Undo").click();
      assert.doesNotMatch(await checklist.inputValue(), /invoicing/);
    } else {
      if (mode === "offline")
        await p.getByText(/Local spaCy check unavailable/).waitFor();
      await btn("Brief").click();
      assert.match(
        await p.getByLabel("Checklist", { exact: true }).inputValue(),
        /website/,
      );
    }
  }
  assert.equal(posts.length, 2);
  assert.ok(posts.every((url) => url.endsWith("?engine=patterns")));
});

test("AI mode gates a single combined review and applies only reviewed evidence", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 360, height: 710 } });
  p.setDefaultTimeout(4000);
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const source =
    "Build a website. Implement seat allocation. Make it classy and understated. No payments.\nMe: Add coupons.";
  const posts = [];
  await p.route("**/api/capabilities", (r) =>
    r.fulfill({ json: { gemini: true, parser: false } }),
  );
  await p.route("**/api/analyse**", (r) => {
    const req = r.request(),
      payload = req.postDataJSON();
    posts.push([
      req.url(),
      req.headers()["x-briefready-consent"] === payload.runId,
      payload.text,
    ]);
    return r.fulfill({
      json: {
        version: 1,
        ok: true,
        runId: payload.runId,
        tasks: ["seat allocation", "payments", "coupons", "invented"],
        ambiguities: ["classy", "understated", "made up"],
        drafts: [
          {
            id: -1,
            topic: "Audience",
            question: "Who will visit the website?",
            evidence: "website",
          },
        ],
      },
    });
  });
  for (const on of [false, true]) {
    await p.goto(server.resolvedUrls.local[0]);
    const toggle = btn("AI mode");
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    await p.locator("#request").fill(source);
    if (on) await toggle.click();
    await btn("Analyse request").click();
    if (!on) {
      await btn("Source").click();
      assert.equal(await btn("Preview Google Gemini request").count(), 0);
      await p.getByRole("button", { name: /^Questions / }).click();
      assert.equal(await btn("Preview Gemini review").count(), 0);
      continue;
    }
    const dialog = p.getByRole("dialog", { name: "AI review preview" });
    await dialog.waitFor();
    assert.equal(
      JSON.parse(await p.getByLabel("AI review data").inputValue()).text,
      source,
    );
    assert.deepEqual(posts, []);
    await dialog.getByText("Send once to Google").click();
    const panel = p.locator(".aiReview");
    await panel.getByText(/Confirm as task/).waitFor();
    assert.deepEqual(posts, [
      [new URL("/api/analyse?engine=review", p.url()).href, true, source],
    ]);
    assert.equal(await panel.locator("input").count(), 3);
    assert.match(await panel.innerText(), /understated/);
    assert.doesNotMatch(await panel.innerText(), /classy/);
    assert.equal(await btn("Apply selected suggestions").isDisabled(), true);
    for (const box of await panel.locator("input").all()) await box.check();
    await btn("Apply selected suggestions").click();
    await btn("Brief").click();
    const checklist = p.getByLabel("Checklist", { exact: true });
    assert.match(await checklist.inputValue(), /seat allocation/);
    assert.doesNotMatch(
      await checklist.inputValue(),
      /classy|coupons|payments|invented/,
    );
    await btn("Undo").click();
    assert.doesNotMatch(await checklist.inputValue(), /seat allocation/);
    await btn("Review").click();
    await p.route("**/api/analyse?engine=review", (r) =>
      r.fulfill({ status: 429, json: { version: 1, ok: false,
        runId: r.request().postDataJSON().runId, code: "AI_LIMIT" } }));
    await btn("Preview AI review").click();
    await dialog.getByText("Send once to Google").click();
    await panel.getByText(/Gemini usage limit reached.*local results are unchanged/).waitFor();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
});

test("multi-line source evidence wraps as text and keeps keyboard navigation", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => browser.close());
  const text =
    "Create a portal.\n\nKey requirements:\n- Should have a registration form as the main way for new members to request access.\n\nPreferred skills:\n- Experience with user-friendly forms";
  for (const width of [360, 1320]) {
    const page = await browser.newPage({ viewport: { width, height: 770 } });
    page.setDefaultTimeout(5000);
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator("#request").fill(text);
    const btn = (name) => page.getByRole("button", { name, exact: true });
    await btn("Analyse request").click();
    if (width < 760) await btn("Source").click();
    const source = page.locator("p.source");
    assert.equal(await source.textContent(), text);
    const long = source
      .locator("[data-source]")
      .filter({ hasText: "Should have" });
    const rects = await long.evaluate((e) => {
      const y = (node, index) => {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        return range.getBoundingClientRect().top;
      };
      return [
        e.getClientRects().length,
        Math.abs(
          y(e.previousSibling, e.previousSibling.length - 2) -
            y(e.firstChild, 0),
        ),
        Math.abs(
          y(e.nextSibling, 0) - y(e.firstChild, e.firstChild.length - 1),
        ),
        document.documentElement.scrollWidth - innerWidth,
      ];
    });
    assert.ok(
      rects[0] > 1 && rects[1] < 4 && rects[2] < 4 && rects[3] <= 0,
      JSON.stringify(rects),
    );
    const id = await long.getAttribute("data-source");
    await long.press("Enter");
    await page.locator("#row" + id + ":focus").waitFor();
    await page.locator("details[open] .evidence").first().click();
    await source.locator('[data-source="' + id + '"]:focus').waitFor();
    await long.press("Space");
    await page.locator("#row" + id + ":focus").waitFor();
    await page.close();
  }
});

test("pre-send security guard masks secrets and PII before sending to AI", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 1120, height: 760 } });
  p.setDefaultTimeout(5000);
  const sent = [];
  await p.route("**/api/capabilities", (r) =>
    r.fulfill({ json: { gemini: true, parser: false } }),
  );
  await p.route("**/api/analyse**", (r) => {
    const body = r.request().postDataJSON();
    sent.push(body);
    return r.fulfill({
      json: {
        ok: true,
        version: 1,
        runId: body.runId,
        tasks: ["seat allocation"],
        ambiguities: [],
        drafts: [],
      },
    });
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(server.resolvedUrls.local[0]);
  await btn("AI mode").click();
  await p
    .locator("#request")
    .fill(
      "Build a booking portal. Implement seat allocation. Contact me at owner@clinic.org or +91 98765 43210. Key api_key=AIzaSyDummyKeyValue1234567890123",
    );
  await btn("Analyse request").click();
  const dialog = p.getByRole("dialog", { name: "AI review preview" });
  await dialog.waitFor();
  await dialog.getByText(/Sensitive data detected before sending to AI/).waitFor();
  const maskBox = dialog.getByLabel(/Mask sensitive data before sending/);
  assert.equal(await maskBox.isChecked(), true);
  const previewJson = await dialog.getByLabel("AI review data").inputValue();
  assert.match(previewJson, /\[REDACTED_EMAIL\]/);
  assert.match(previewJson, /\[REDACTED_PHONE\]/);
  assert.match(previewJson, /\[REDACTED_SECRET\]/);
  assert.doesNotMatch(previewJson, /owner@clinic\.org|98765 43210|AIzaSy/);
  const sendBtn = dialog.getByRole("button", { name: "Send once to Google" });
  assert.equal(await sendBtn.isDisabled(), false);
  await maskBox.uncheck();
  assert.equal(await sendBtn.isDisabled(), true);
  await dialog.getByLabel(/I reviewed the preview and approve/).check();
  assert.equal(await sendBtn.isDisabled(), false);
  await maskBox.check();
  await sendBtn.click();
  await p.locator("#ai-review-panel .aiChoice").getByText(/seat allocation/).waitFor();
  assert.equal(sent.length, 1);
  assert.doesNotMatch(sent[0].text, /owner@clinic\.org|98765 43210|AIzaSy/);
  assert.match(sent[0].text, /\[REDACTED_EMAIL\]/);
});

test("dialogs close via button and backdrop and inline forms validate cleanly", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 1120, height: 780 } });
  p.setDefaultTimeout(5000);
  const btn = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(server.resolvedUrls.local[0]);

  await btn("How it works").click();
  const help = p.locator("dialog[open]");
  await help.waitFor();
  await help.getByRole("button", { name: "Close", exact: true }).click();
  assert.equal(await p.locator("dialog[open]").count(), 0);

  await btn("How it works").click();
  await help.waitFor();
  await p.mouse.click(10, 10);
  assert.equal(await p.locator("dialog[open]").count(), 0);

  await btn("Website redesign").click();
  await btn("Analyse request").click();

  await btn("Edit request").click();
  const edit = p.locator("dialog[open]");
  await edit.waitFor();
  await p.mouse.click(10, 10);
  assert.equal(await p.locator("dialog[open]").count(), 0);

  await btn("Add finding").click();
  const adding = p.locator(".adding");
  await adding.getByLabel("Exact quote").fill("not in source");
  await adding.getByRole("button", { name: "Add finding", exact: true }).click();
  await adding.getByRole("alert").waitFor();
  await adding.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.equal(await adding.count(), 0);

  await p.locator(".readinessTrigger").click();
  const rd = p.locator("dialog.readinessDialog[open]");
  await rd.waitFor();
  await rd.locator(".naToggle").first().click();
  const naForm = rd.locator(".naForm");
  await naForm.waitFor();
  await naForm.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.equal(await naForm.count(), 0);
  await rd.getByRole("button", { name: "Close", exact: true }).click();
});

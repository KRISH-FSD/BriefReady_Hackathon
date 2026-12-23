import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

test("static release at a nested path supports private review, editing and copy", async (t) => {
  const server = await preview({
    base: "/round-3/",
    build: { outDir: "dist-static" },
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  t.after(() => browser.close());
  for (const width of [360, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 760 },
      reducedMotion: "reduce",
      permissions: ["clipboard-read", "clipboard-write"],
    });
    page.setDefaultTimeout(6500);
    const sent = [],
      errors = [];
    page.on("request", (r) => sent.push([r.method(), r.url()]));
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const url = server.resolvedUrls.local[0];
    await page.goto(url);
    const button = (name) => page.getByRole("button", { name, exact: true });
    await page.locator("#request").waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await button("AI mode").count(), 0);
    assert.ok(
      sent.every(
        ([method, request]) => method === "GET" && request.startsWith(url),
      ),
    );
    sent.length = 0;
    await page
      .locator("#request")
      .fill(
        "Build a warehouse portal. Staff must be able to view, edit and delete shipments. No payment collection. <script>window.clientScriptRan=true</script>",
      );
    await button("Analyse request").press("Enter");
    await button("Brief").waitFor();
    const fits = () =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.ok(await fits());
    await button("Brief").press("Enter");
    const list = page.getByLabel("Checklist", { exact: true });
    const value = await list.inputValue();
    for (const verb of ["view", "edit", "delete"])
      assert.ok(
        value
          .split("\n")
          .some((l) => l.includes(verb) && l.includes("shipments")),
      );
    assert.doesNotMatch(value, /payment|script>/i);
    await list.fill(value + "\nCheck handover");
    await button("Copy all").click();
    await page.getByText("Copied", { exact: true }).waitFor();
    assert.match(
      await page.evaluate(() => navigator.clipboard.readText()),
      /Check handover/,
    );
    assert.ok(await fits());
    assert.equal(
      await page.evaluate(
        () =>
          !!window.clientScriptRan ||
          localStorage.length > 0 ||
          sessionStorage.length > 0,
      ),
      false,
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(sent, []);
    await page.reload();
    assert.equal(await page.locator("#request").inputValue(), "");
    await page.close();
  }
});

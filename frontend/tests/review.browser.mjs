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

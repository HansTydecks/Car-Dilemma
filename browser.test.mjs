import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1376, height: 840 },
  });
  page.setDefaultTimeout(22000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const click = (a) =>
    page
      .locator('[data-a="' + a + '"]')
      .first()
      .click();
  await page.goto(process.env.URL || "http://localhost:3100");
  await page.waitForTimeout(600);
  await page.screenshot({ path: "/tmp/landing.png" });
  await click("demo");
  await click("ready");
  await page.waitForSelector("canvas");
  await page.waitForTimeout(1800);
  await page.screenshot({ path: "/tmp/office.png" });
  await click("begin");
  await click("task");
  await page.waitForSelector(".snippet");
  await click("run");
  await page.waitForSelector("[data-a^=submit]");
  await page.locator("[data-a^=submit]").click();
  await page.reload();
  await page.waitForSelector("canvas");
  assert.match(await page.locator("aside").innerText(), /Erneut testen/);
  await click("history");
  await click("sheet");
  await page.pdf({
    path: "/tmp/worksheet.pdf",
    format: "A4",
    margin: { top: "15mm", bottom: "15mm", left: "16mm", right: "16mm" },
  });
  assert.deepEqual(errors, []);
  console.log("PASS browser");
} finally {
  await browser.close();
}

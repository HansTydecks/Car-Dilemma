import { chromium } from "playwright-core";
import { io } from "socket.io-client";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const clients = [],
  url = process.env.URL || "http://localhost:3100";
const page = await browser.newPage({ viewport: { width: 1376, height: 840 } });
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
try {
  await page.goto(url);
  await click("teacher");
  await click("create");
  await page.waitForSelector("#qr");
  const code = (await page.locator("aside h2").innerText()).split(" ")[1];
  const student = await browser.newPage({
    viewport: { width: 1024, height: 768 },
  });
  await student.goto(url + "/?raum=" + code);
  await student.fill("#nickname", "Mila");
  await student.locator(".looks button").nth(2).click();
  await student.locator("#join button.wide").click();
  await student.waitForSelector("canvas");
  for (let i = 1; i <= 14; i++) {
    const c = io(url);
    clients.push(c);
    const r = await c.timeout(3000).emitWithAck("enter", {
      mode: "join",
      code,
      name: "Test" + i,
      look: i % 6,
    });
    assert.ok(r.token);
  }
  await click("start");
  await student.click("[data-a=begin]");
  await student.waitForSelector("[data-a=task]");
  assert.equal(await student.locator("[data-a=skip]").count(), 0);
  await student.close();
  await page.evaluate(() => sessionStorage.clear());
  await page.goto(url);
  await click("demo");
  await page.waitForSelector("canvas");
  await page.waitForTimeout(1400);
  await page.screenshot({ path: "/tmp/office-demo.png" });
  for (let n = 1; n <= 20; n++) {
    const current = await page.locator("#status").innerText();
    await click("skip");
    await page.waitForFunction(
      (old) =>
        document.querySelector("#status").innerText.split(/\d+:/)[0] !==
        old.split(/\d+:/)[0],
      current,
      { timeout: 4000 },
    );
    await page.waitForTimeout(300);
    const status = await page.locator("#status").innerText();
    if (n === 1) await page.screenshot({ path: "/tmp/morning.png" });
    if (n === 3) await page.screenshot({ path: "/tmp/meeting.png" });
    if (status.includes("Drei Monate")) {
      await page.waitForTimeout(1000);
      await page.screenshot({ path: "/tmp/city.png" });
      break;
    }
  }
  assert.match(await page.locator("#status").innerText(), /Drei Monate/);
  assert.deepEqual(errors, []);
  console.log("PASS classroom and demo");
} finally {
  clients.forEach((c) => c.close());
  await browser.close();
}

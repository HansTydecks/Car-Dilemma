import { chromium } from "playwright-core";
import { io } from "socket.io-client";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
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
  page.on("dialog", (d) => d.accept());
  await click("nextPhase");
  await student.click("[data-a=begin]");
  await student.waitForSelector("[data-a=task]");
  assert.equal(await student.locator("[data-a=skip]").count(), 0);
  await student.close();
  await page.evaluate(() => sessionStorage.clear());
  await page.goto(url);
  await click("demo");
  await click("ready");
  await page.waitForSelector("canvas");
  await page.waitForTimeout(1400);
  await page.screenshot({ path: "/tmp/office-demo.png" });
  for (let n = 1; n <= 24; n++) {
    const current = await page.locator("#status").innerText();
    console.log(current.replaceAll("\n", " "));
    await click("skip");
    await page.waitForFunction(
      (old) =>
        document.querySelector("#status").innerText.split(/\d+:/)[0] !==
        old.split(/\d+:/)[0],
      current.split(/\d+:/)[0],
      { timeout: 4000 },
    );
    await page.waitForTimeout(300);
    const status = await page.locator("#status").innerText();
    if (n === 1) await page.screenshot({ path: "/tmp/morning.png" });
    if (n === 3) await page.screenshot({ path: "/tmp/meeting.png" });
    if (/Drei\s+Monate/.test(status)) {
      await page.waitForTimeout(1000);
      await page.screenshot({ path: "/tmp/city.png" });
      break;
    }
  }
  assert.match(await page.locator("#status").innerText(), /Drei\s+Monate/);
  assert.deepEqual(errors, []);
  console.log("PASS classroom and demo");
} finally {
  clients.forEach((c) => c.close());
  await browser.close();
}

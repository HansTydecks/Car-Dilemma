import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 768 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (a) =>
    p
      .locator('[data-a="' + a + '"]')
      .first()
      .click({ timeout: 15000 });
  const shot = (name) => p.screenshot({ path: "/tmp/" + name + ".png" });
  const read = async () =>
    console.log((await p.locator("aside").innerText()).replaceAll("\n", " "));
  await p.goto(process.env.URL || "http://localhost:3000");
  await click("demo");
  await p.waitForSelector("canvas");
  await p.waitForTimeout(1100);
  await shot("day");
  for (let i = 0; i < 22; i++) {
    const status = await p.locator("#status").innerText();
    console.log(i, status);
    if (status.includes("Teamzeit")) {
      await read();
      await click("begin");
      await read();
      await click("task");
      await p.waitForSelector(".cm-content");
      await p.locator("input[type=range]").press("ArrowRight");
      await click("run");
      await p.waitForSelector("[data-a^=submit]");
      if (!i) {
        await shot("testresult");
        console.log(await p.locator("dialog").innerText());
      }
      await p.locator("[data-a^=submit]").click();
      await p.waitForSelector("aside .teamValues", {timeout: 5000});
      await read();
    } else {
      await read();
      if (await p.locator("[data-a=vote1]").count()) await click("vote1");
      if (status.includes("Reflexion")) {
        await shot("reflection");
        await click("rule");
        assert.match(await p.locator("#why").innerText(), /Versuche/);
        await click("consequence");
        await click("continueEthics");
        await click("rule");
        await click("continueEthics");
        await shot("comparison");
        await click("sheet");
        console.log(await p.locator("dialog").innerText());
        await click("close");
      }
    }
    await click("skip");
    await p.waitForTimeout(400);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}

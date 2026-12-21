import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 808 } }),
    errors = [];
  p.setDefaultTimeout(16000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const click = (a) =>
    p
      .locator('[data-a="' + a + '"]')
      .first()
      .click();
  const read = async (selector = "aside") => {
    let text = await p.locator(selector).innerText();
    console.log(text.replaceAll("\n", " "));
    assert.doesNotMatch(text, /undefined|NaN|null/);
  };
  const shot = async (n) => p.screenshot({ path: "/tmp/v2-" + n + ".png" });
  await p.goto(process.env.URL || "http://localhost:3242");
  await click("demo");
  await p.waitForSelector(".nameplate.mine");
  await read();
  await shot("intro");
  await click("ready");
  await p.waitForSelector("[data-a=begin]");
  let day = 0;
  for (let i = 0; i < 25; i++) {
    const status = await p.locator("#status").innerText();
    console.log(i, status.replaceAll("\n", " "));
    await read();
    if (status.includes("Teamzeit")) {
      day++;
      if (day === 1) await shot("monday");
      await click("begin");
      if (day === 5) await click("close");
      if (day === 2 || day === 3) {
        await click("runRule");
        await p.waitForSelector("#resultRule p");
        await read();
        if (day === 2)
          await p.locator("input[type=range]").first().press("Home");
        else await p.locator("select").selectOption({ index: 1 });
        await click("runRule");
        await p.waitForSelector("#resultRule p");
        await read();
        if (day === 2) {
          await click("effects");
          await click("effect0");
          await read();
        } else {
          await click("kant");
          await click("maxRule0");
          await click("maxGoal2");
          await click("maxView2");
          await read();
          await shot("fleet");
          await click("maxAll1");
          await click("maxRights0");
          await read();
        }
        await click("continueLab");
      } else {
        await read();
        await click("task");
      }
      const range = p.locator("input[type=range]").first();
      await range.press("ArrowRight");
      await click("run");
      await p.waitForSelector("[data-a^=submit]");
      if (day === 1) {
        await read();
        await shot("trial");
        await range.press("Home");
        await click("run");
        await p.waitForSelector("[data-a^=submit]");
        assert.equal(await p.locator(".attempt").count(), 2);
        await click("attempt1");
        await p.waitForSelector("[data-a^=submit]");
      }
      await p.locator("[data-a^=submit]").click();
      await p.waitForSelector(".teamValues");
      if (day > 1) {
        await click("first1");
        if (day === 4) await click("initialReason1");
      }
      await read();
      if (day === 1) {
        await click("map");
        await click("place3");
        await read("dialog");
        await click("close");
      }
    } else if (status.includes("Positionen") && day === 2)
      await shot("meeting");
    else if (status.includes("Abstimmung")) {
      if (await p.locator("[data-a=vote1]").count()) {
        await click("vote1");
        await click("reason1");
        await p.waitForSelector("dialog", { state: "hidden" });
      }
    } else if (status.includes("Ergebnis")) {
      if (day === 3) {
        await click("changed");
        await click("cause0");
      } else await click("same");
      await p.waitForSelector("[data-a=same]", { state: "detached" });
      await read();
    } else if (status.includes("Drei Monate")) {
      await click("reviews");
      await click("review2");
      await read("dialog");
      await shot("review");
      await click("close");
      await click("news");
      await click("why2");
      await read("dialog");
      await click("close");
    } else if (status.includes("Reflexion")) {
      await shot("judgment");
      assert.equal(await p.locator("#metrics").isVisible(), false);
      await click("ride2");
      await p.fill("#q1", "Ich möchte, dass alle Gäste die Wahrheit erfahren.");
      await click("close");
      await click("helpEthics");
      await click("rule");
      assert.match(await p.locator("#why").innerText(), /Versuche/);
      await click("consequence");
      await click("continueEthics");
      await click("rule");
      await click("continueEthics");
      await p.locator("dialog [data-a=sheet]").click();
      await read("dialog");
      assert.match(await p.inputValue("#q1"), /Wahrheit/);
      await click("close");
    }
    await click("skip");
    await p.waitForTimeout(420);
  }
  assert.equal(day, 5);
  assert.match(await p.locator("#status").innerText(), /Abschluss/);
  assert.deepEqual(errors, []);
  console.log("PASS whole week");
} finally {
  await browser.close();
}

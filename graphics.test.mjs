import { chromium } from "playwright-core";
import assert from "node:assert/strict";
for (const mode of ["software", "webgl2"]) {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      mode === "software" ? "--disable-webgl" : "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1180, height: 760 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.URL || "http://localhost:3000/");
    const click = (a) => p.click("[data-a=" + a + "]");
    await click("demo");
    await click("ready");
    await p.waitForSelector("canvas[data-renderer=" + mode + "]");
    await p.waitForSelector(".nameplate.mine");
    const pos = () =>
      p.locator(".nameplate.mine").evaluate((e) => e.getBoundingClientRect().y);
    const y = await pos();
    await p.screenshot({ path: "/tmp/" + mode + "-lab.png" });
    await p.keyboard.down("ArrowDown");
    await p.waitForFunction(
      (y) =>
        document.querySelector(".nameplate.mine").getBoundingClientRect().y -
          y >
        6,
      y,
    );
    await p.keyboard.up("ArrowDown");
    for (const phase of ["Dienstag", "Versammlung", "Positionen"]) {
      await click("skip");
      await p.locator("#status").getByText(new RegExp(phase)).first().waitFor();
    }
    await p.waitForSelector(".nameplate.speaking");
    await p.screenshot({ path: "/tmp/" + mode + "-meeting.png" });
    assert.deepEqual(errors, []);
    console.log("PASS", mode, "movement and fishbowl");
  } finally {
    await b.close();
  }
}

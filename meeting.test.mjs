import { chromium } from "playwright-core";
import { DatabaseSync } from "node:sqlite";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { fresh, phases } from "./shared.ts";
import assert from "node:assert/strict";
const file = "/tmp/" + randomUUID() + ".sqlite",
  db = new DatabaseSync(file);
db.exec("CREATE TABLE rooms(code TEXT PRIMARY KEY, data TEXT)");
const s = fresh();
s.code = "357984";
s.index = phases.findIndex((p) => p.type === "Positionen");
s.end = Date.now() + 74000;
s.progress = 40;
s.players = "Mila Noa Felix Till Kim Ben Isa Ava Ali Lea Eli Max Tom Lina Sam"
  .split(" ")
  .map((name, i) => ({
    name,
    seat: i,
    look: i % 6,
    x: 2,
    y: 6,
    online: true,
    bot: true,
  }));
const token = randomUUID();
db.prepare("insert into rooms values(?,?)").run(
  s.code,
  JSON.stringify({ s, created: Date.now(), keys: [randomUUID(), token] }),
);
db.close();
const server = spawn(process.execPath, ["server.ts"], {
  env: { ...process.env, PORT: "3230", DB_FILE: file },
});
await once(server.stdout, "data");
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 1376, height: 840 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(
    (v) => sessionStorage.setItem("taxi-room-v1", JSON.stringify(v)),
    { mode: "resume", code: s.code, token },
  );
  await p.goto("http://localhost:3230");
  await p.waitForSelector("canvas");
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "/tmp/final-meeting.png" });
  assert.match(await p.locator("aside").innerText(), /Innenkreis · Stimmrecht/);
  await p.setViewportSize({ width: 1024, height: 690 });
  await p.waitForTimeout(500);
  await p.screenshot({ path: "/tmp/tablet.png" });
  assert.ok(await p.locator(".cue").isVisible());
  assert.deepEqual(errors, []);
  console.log("PASS Fishbowl");
} finally {
  server.kill();
  await b.close();
}

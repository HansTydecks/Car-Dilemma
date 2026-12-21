import { io } from "socket.io-client";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { phases, phase, inside, job, fresh } from "./shared.ts";
import { act, advance } from "./engine.ts";
const file = "/tmp/" + randomUUID() + ".sqlite",
  port = 3219;
const clients = [];
let server;
async function start() {
  server = spawn(process.execPath, ["server.ts"], {
    env: { ...process.env, PORT: String(port), DB_FILE: file },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await once(server.stdout, "data");
}
async function stop() {
  server.kill();
  await once(server, "exit");
}
async function connect(data) {
  const c = io("http://127.0.0.1:" + port, {
    forceNew: true,
    reconnection: false,
  });
  clients.push(c);
  c.on("state", (s) => (c.current = s));
  c.login = await c.timeout(3000).emitWithAck("enter", data);
  c.act = (action, v = 0) => c.timeout(3000).emitWithAck("action", action, v);
  return c;
}
async function until(fn) {
  for (let i = 0; i < 100; i++) {
    if (fn()) return;
    await wait(30);
  }
  throw Error("timeout");
}
try {
  assert.equal(
    phases.reduce((t, p) => t + p.seconds, 0),
    28 * 60,
  );
  await start();
  let teacher = await connect({ mode: "create" }),
    code = teacher.login.code;
  assert.match(code, /^\d{6}$/);
  let users = await Promise.all(
    Array.from({ length: 15 }, (_, i) =>
      connect({ mode: "join", name: "P" + i, look: i % 6, code }),
    ),
  );
  await until(() => teacher.current?.players.length === 15);
  assert.ok(
    (await connect({ mode: "join", name: "Extra", look: 0, code })).login.error,
  );
  assert.equal(await users[0].act("start"), false);
  assert.equal(await teacher.act("start"), true);
  await until(() => users.every((u) => u.current?.index === 0));
  for (const u of users) assert(await u.act("ready"));
  await until(() => teacher.current.index === 1);
  const seats = teacher.current.players.map((p) => p.seat);
  assert.equal(new Set(seats).size, 15);
  const p = users[0].current.players[users[0].login.id];
  // All players spawn one cell in front of their department's bench.
  users[0].emit("action", "move", [p.x, p.y - 1]);
  await wait(140);
  await users[0].act("test", [3, 50, 20, 85, 80][p.seat % 5]);
  assert.equal(users[0].current.players[users[0].login.id].y, p.y);
  const pos = once(teacher, "positions");
  users[0].emit("action", "move", [p.x + 1, p.y]);
  assert.equal((await pos)[0][users[0].login.id][0], p.x + 1);
  assert.equal(await users[0].act("test", 9999), false);
  for (const u of users)
    assert.equal(
      await u.act("test", [3, 50, 20, 85, 80][seats[u.login.id] % 5]),
      true,
    );
  const tokens = [teacher, ...users].map((u) => ({
    ...u.login,
    mode: "resume",
  }));
  async function jump(day, type) {
    await stop();
    const db = new DatabaseSync(file);
    const room = JSON.parse(db.prepare("select data from rooms").get().data);
    while (phase(room.s.index).day !== day || phase(room.s.index).type !== type)
      advance(room.s);
    room.s.end = Date.now() + 10000;
    db.prepare("update rooms set data=?").run(JSON.stringify(room));
    db.close();
    await start();
    [teacher, ...users] = await Promise.all(tokens.map(connect));
    await until(() => users.every((u) => u.current?.index === room.s.index));
    assert.deepEqual(
      teacher.current.players.map((p) => p.seat),
      seats,
    );
    return room.s;
  }
  const speakers = new Set();
  for (const d of [1, 2, 4]) {
    await jump(d, "Positionen");
    const inner = users.filter((u) => inside(seats[u.login.id], d));
    assert.equal(inner.length, 5);
    assert.equal(new Set(inner.map((u) => seats[u.login.id] % 5)).size, 5);
    inner.forEach((u) => {
      speakers.add(u.login.id);
      assert.equal(job(seats[u.login.id], d), 2);
    });
    assert.equal(await inner[0].act("guest"), false);
    assert.equal(await inner[0].act("vote", 1), false);
    const outer = users.filter((u) => !inner.includes(u));
    assert.equal(await outer[0].act("note"), true);
    assert.equal(await outer[1].act("guest"), true);
    assert.equal(await outer[1].act("guest"), false);
    const discussion = await jump(d, "Diskussion");
    assert(await teacher.act("moderate", [discussion.index, "highlight", 0]));
    assert.equal(teacher.current.focusNote, 0);
    assert.equal(teacher.current.floorId, outer[0].login.id);
    await jump(d, "Abstimmung");
    for (const u of users)
      assert.equal(
        await u.act("vote", [u.current.index, 1, 0]),
        inside(seats[u.login.id], d),
      );
    assert.equal(await users[0].act("vote", 0), false);
    assert.equal(teacher.current.votes, undefined);
    assert.equal(teacher.current.reflections, undefined);
    const state = await jump(d, "Ergebnis");
    assert.match(state.history.at(-1).text, /5 zu 0/);
  }
  assert.equal(speakers.size, 15);
  const end = await jump(4, "Abschluss");
  assert.equal(end.release, "Nur interne Tests");
  assert.equal(end.news.length, 5);
  for (const val of [0, 1]) {
    const s = fresh();
    s.index = phases.findIndex((p) => p.day === 4 && p.type === "Abstimmung");
    s.rain = true;
    s.progress = 100;
    s.safety = 100;
    s.votes = val ? { 10: 2 } : { 10: 0, 11: 1 };
    advance(s);
    advance(s);
    assert.equal(s.release, val ? "Volle Freigabe" : "Freigabe verweigern");
  }
  console.log(
    "PASS 16 clients, lobby limit, movement, tests, restart + resume, fishbowl, ballots, endings",
  );
} finally {
  clients.forEach((c) => c.close());
  if (server.exitCode === null) server.kill();
}

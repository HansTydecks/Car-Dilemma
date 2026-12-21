import {
  fresh,
  phase,
  council,
  seatsFor,
  duration,
  canStep,
  teamValue,
} from "./shared.ts";
import { advance, act } from "./engine.ts";
import { guidance } from "./guidance.ts";
import { io } from "socket.io-client";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
assert(!canStep(1, 2, 2, 1));
assert(canStep(1, 1, 0, 0));
assert.equal(teamValue([45, 50]), 48);
for (let count = 2; count <= 15; count++) {
  const s = { ...fresh(), voted: [], end: Date.now() };
  s.players = seatsFor(count).map((seat, i) => ({
    name: "P" + i,
    seat,
    online: true,
    bot: false,
    look: 1,
    x: 0,
    y: 0,
  }));
  const represented = new Set();
  do {
    advance(s);
    const { type, day } = phase(s.index),
      circle = council(s, day);
    for (let i = 0; i < count; i++) {
      const seat = s.players[i].seat;
      if (type === "Arbeit")
        assert(act(s, i, "test", [3, 50, 20, 75, 60][seat % 5]));
      if (type === "Abstimmung") {
        assert.equal(act(s, i, "vote", 1), circle.includes(seat));
        if (circle.includes(seat)) represented.add(seat);
      }
      for (const t of [0, Math.max(0, duration(s) - 0.01)])
        assert.doesNotMatch(guidance(s, i, t), /undefined|NaN|null/);
    }
    if (type === "Positionen") {
      assert(circle.length < count || count === 2);
      for (let t = 0; t < duration(s); t += 15)
        assert.equal(
          s.players.filter((_, i) =>
            guidance(s, i, t).includes("Sprich jetzt laut"),
          ).length,
          1,
        );
    }
  } while (s.end);
  assert.equal(represented.size, count);
  assert.equal(s.progress, 100);
  assert.equal(s.rain, false);
  assert.equal(s.incident, 1);
}
const server = spawn(process.execPath, ["server.ts"], {
  env: {
    ...process.env,
    PORT: "3255",
    DB_FILE: ":memory:",
    TEACHER_KEY: "",
    PUBLIC_ORIGIN: "",
  },
});
const clients = [];
try {
  await once(server.stdout, "data");
  async function join(params) {
    const c = io("http://127.0.0.1:3255", { forceNew: true });
    clients.push(c);
    c.on("state", (s) => (c.current = s));
    c.login = await c.timeout(3000).emitWithAck("enter", params);
    c.act = (k, v = 0) => c.timeout(3000).emitWithAck("action", k, v);
    return c;
  }
  const host = await join({ mode: "create" });
  const add = (name) =>
    join({ mode: "join", code: host.login.code, name, look: 0 });
  const gone = await add("Weg");
  gone.disconnect();
  const a = await add("A");
  assert.equal(await host.act("start"), false);
  const b = await add("B");
  assert(await host.act("start"));
  assert.equal(host.current.players.length, 2);
  assert.equal(await a.act("moderate", [0, "next"]), false);
  const mod = (op, n) => host.act("moderate", [host.current.index, op, n]);
  assert(await mod("pause"));
  assert(host.current.pausedAt);
  assert(await mod("resume"));
  assert(!host.current.pausedAt);
  for (const u of [a, b]) assert(await u.act("ready"));
  for (const u of [a, b]) assert(await u.act("test", 30));
  assert.equal(Object.keys(host.current.submissions).length, 2);
  assert(await a.act("signal", [2, 0]));
  assert.equal(host.current.messages.at(-1).value, 30);
  assert.equal(host.current.messages.at(-1).to, 2);
  for (let i = 0; i < 4; i++) assert(await mod("next"));
  assert.equal(phase(host.current.index).type, "Diskussion");
  assert(await mod("floor", 1));
  assert.equal(host.current.floorId, 1);
  assert(await mod("next"));
  assert.equal(await a.act("vote", 1), false);
  assert.equal(await a.act("vote", [host.current.index, 1, 99]), false);
  assert(await a.act("vote", [host.current.index, 1, 0]));
  assert(await b.act("vote", [host.current.index, 0, 1]));
  assert(await mod("next"));
  assert.match(host.current.history.at(-1).text, /1 zu 1/);
  const aggregate = once(host, "reflectionTotals");
  assert(await a.act("reflect", [1, true]));
  assert.deepEqual((await aggregate)[0], [{ day: 1, total: 1, changed: 1 }]);
  assert.equal(await a.act("reflect", [1, false]), false);
  assert.equal(await a.act("reflect", [4, true]), false);
  assert.equal(b.current.reflections, undefined);
  console.log(
    "PASS 2–15 learners, council rotation, speaker timing, teacher controls, two-player votes and dropped lobby connection",
  );
} finally {
  clients.forEach((c) => c.disconnect());
  server.kill();
}

for (let choice = 0; choice < 4; choice++) {
  const s = fresh();
  s.players = seatsFor(2).map((seat, i) => ({
    name: "P" + i,
    seat,
    online: true,
    x: 0,
    y: 0,
    look: 0,
  }));
  while (phase(s.index).day !== 3 || phase(s.index).type !== "Arbeit")
    advance(s);
  s.submissions = { 1: 45, 2: 15 };
  advance(s);
  assert.equal(s.rain, false);
  advance(s);
  const money = s.money;
  s.votes = { 1: choice, 2: choice };
  advance(s);
  assert.equal(s.incident, choice);
  assert.equal(s.money, money - [5000, 0, 4000, 0][choice]);
  assert.equal(s.rain, choice === 2);
}
console.log("PASS four rain decisions");

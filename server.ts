import express from "express";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomInt, randomUUID } from "node:crypto";
import { Server } from "socket.io";
import {
  approach,
  canStep,
  council,
  seatsFor,
  fresh,
  free,
  phase,
  lines,
  objections,
  motives,
  responses,
  type State,
} from "./shared.ts";
import { advance, act } from "./engine.ts";
const teacherKey = process.env.TEACHER_KEY;
const origin = process.env.PUBLIC_ORIGIN;
const origins = new Set(
  [origin, process.env.RENDER_EXTERNAL_URL].filter(Boolean),
);
if (origin && (!teacherKey || teacherKey.length < 16))
  throw Error("Setze TEACHER_KEY mit mindestens 16 Zeichen.");
const app = express(),
  http = createServer(app),
  io = new Server(http, {
    maxHttpBufferSize: 4096,
    allowRequest(req, done) {
      done(
        null,
        !origin || !req.headers.origin || origins.has(req.headers.origin),
      );
    },
  });
app.disable("x-powered-by");
app.get("/healthz", (_, res) => {
  db.prepare("SELECT code FROM rooms LIMIT 1").get();
  res.set("Cache-Control", "no-store").json({ ok: true, release: "ethics-2" });
});
app.use(express.static("dist"));
const db = new DatabaseSync(process.env.DB_FILE || "taxi.sqlite");
db.exec(
  "PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, data TEXT)",
);
type Room = {
  s: State;
  keys: string[];
  reflections?: Record<number, { answered: number[]; changed: number }>;
  created: number;
};
const rooms = new Map<string, Room>(),
  online = new Map<string, string>();
for (const row of db.prepare("select data from rooms").all()) {
  const r: Room = JSON.parse(String(row.data));
  r.s.players.forEach((p) => {
    p.online = p.bot;
    if (!free(p.x, p.y)) {
      [p.x, p.y] = approach(Math.max(p.seat, 0) % 5);
    }
  });
  if (!r.s.results) continue;
  if (r.s.speed > 1) r.s.speed = 1;
  rooms.set(r.s.code, r);
}
function sync(r: Room) {
  const s = r.s;
  db.prepare("insert or replace into rooms values(?,?)").run(
    s.code,
    JSON.stringify(r),
  );
  const { votes, ...rest } = s;
  io.to(s.code).emit("state", {
    ...rest,
    now: Date.now(),
    voted: Object.keys(votes).map(Number),
  });
  const host = online.get(r.keys[0]);
  if (host) {
    const totals = Object.entries(r.reflections ?? {}).map(([day, entries]) => {
      return {
        day: Number(day),
        total: entries.answered.length,
        changed: entries.changed,
      };
    });
    io.to(host).emit("reflectionTotals", totals);
  }
}
function tick(r: Room) {
  const s = r.s;
  let changed = false;
  while (!s.pausedAt && s.end && Date.now() >= s.end) {
    advance(s);
    changed = true;
  }
  if (changed) sync(r);
}
function start(r: Room) {
  const seats = seatsFor(r.s.players.length);
  r.s.players.forEach(
    (p) => (p.seat = seats.splice(randomInt(seats.length), 1)[0]),
  );
  for (const player of r.s.players) {
    const [x, y] = approach(player.seat % 5);
    player.x = x + 2 * (Math.floor(player.seat / 5) - 1);
    player.y = y;
  }
  r.s.end = Date.now();
  advance(r.s);
}
const dirty = new Set<string>();
setInterval(() => {
  for (const [code, r] of rooms) {
    if (Date.now() > r.created + 86400000) {
      dirty.delete(code);
      rooms.delete(code);
      db.prepare("delete from rooms where code=?").run(code);
      io.to(code).emit("expired");
      io.in(code).socketsLeave(code);
      continue;
    }
    tick(r);
    if (dirty.delete(code))
      io.to(code).emit(
        "positions",
        r.s.players.map((p) => [p.x, p.y]),
      );
  }
}, 100);
io.on("connection", (socket) => {
  let r: Room,
    id = -2,
    key = "",
    lastMove = 0,
    lastSay = 0,
    lastNote = 0,
    lastSignal = 0,
    lastTry = 0;
  socket.on("enter", (data, cb) => {
    if (!data || typeof cb !== "function" || key) return;
    if (Date.now() - lastTry < 200) return cb({ error: "Bitte kurz warten." });
    lastTry = Date.now();
    const { mode, code, token, name, look } = data;
    if (mode === "create" || mode === "demo") {
      if (mode === "create" && teacherKey && data.teacherKey !== teacherKey) {
        if (!data.teacherKey) lastTry = 0;
        return cb({
          locked: true,
          error: data.teacherKey
            ? "Zugang falsch. Bitte erneut versuchen."
            : "",
        });
      }
      if (mode === "demo" && rooms.size >= 250)
        return cb({ error: "Zurzeit sind alle Demoplätze belegt." });
      if (rooms.size >= 300) return cb({ error: "Server voll." });
      const s = fresh();
      do {
        s.code = String(randomInt(100000, 1000000));
      } while (rooms.has(s.code));
      r = { s, keys: [randomUUID()], created: Date.now() };
      rooms.set(s.code, r);
      id = -1;
      if (mode === "demo") {
        s.speed = 1;
        s.players = [
          "Du",
          "Mila",
          "Sam",
          "Ari",
          "Tim",
          "Noa",
          "Ben",
          "Isa",
          "Ava",
          "Jana",
          "Kim",
          "Lina",
          "Ali",
          "Oli",
          "Luca",
        ].map((name, i) => ({
          name,
          seat: -1,
          look: i % 6,
          x: 2 + (i % 8) * 2,
          y: 6 + Math.floor(i / 8),
          online: true,
          bot: i !== 0,
        }));
        id = 0;
        r.keys.push(randomUUID());
        start(r);
      }
    } else {
      const room = rooms.get(code);
      if (!room) return cb({ error: "Raum nicht gefunden." });
      r = room;
      if (mode === "resume") {
        const index = r.keys.indexOf(token);
        if (index < 0) return cb({ error: "Sitzung abgelaufen." });
        id = index - 1;
      } else {
        const list = r.s.players;
        if (list.length >= 15 || r.s.index >= 0)
          return cb({ error: "Die Lobby ist voll oder bereits gestartet." });
        if (
          typeof name !== "string" ||
          !/^[-\p{L}\p{N} _]{1,14}$/u.test(name.trim()) ||
          !Number.isInteger(look) ||
          look < 0 ||
          look > 5
        )
          return cb({
            error: "Bitte einen kurzen Spitznamen ohne Sonderzeichen wählen.",
          });
        if (
          list.some((p) => p.name.toLowerCase() === name.trim().toLowerCase())
        )
          return cb({ error: "Dieser Name ist bereits vergeben." });
        id = list.length;
        r.keys.push(randomUUID());
        list.push({
          name: name.trim(),
          seat: -1,
          look,
          x: 2 + (id % 8) * 2,
          y: 6 + Math.floor(id / 8),
          online: true,
          bot: false,
        });
      }
    }
    key = r.keys[id + 1];
    const old = online.get(key);
    if (old) io.sockets.sockets.get(old)?.disconnect();
    online.set(key, socket.id);
    if (id >= 0) r.s.players[id].online = true;
    socket.join(r.s.code);
    cb({ id, token: key, code: r.s.code });
    sync(r);
  });
  socket.on("action", (kind, v, cb) => {
    if (!key || rooms.get(r.s.code) !== r) return;
    id = r.keys.indexOf(key) - 1;
    tick(r);
    const s = r.s,
      p = s.players[id],
      now = Date.now(),
      t = phase(s.index).type;
    let ok = false;
    if (
      id === -1 &&
      s.index >= 0 &&
      s.end &&
      Array.isArray(v) &&
      v[0] === s.index &&
      kind === "moderate"
    ) {
      const [, op, who] = v;
      if (
        op === "highlight" &&
        t === "Diskussion" &&
        Number.isInteger(who) &&
        s.notes[who]
      ) {
        s.focusNote = who;
        s.floorId = s.authors[who];
        ok = true;
      }
      if (op === "pause" && !s.pausedAt) {
        s.pausedAt = now;
        ok = true;
      }
      if (op === "resume" && s.pausedAt) {
        s.end += now - s.pausedAt;
        s.pausedAt = 0;
        ok = true;
      }
      if (op === "next") {
        s.end = now;
        advance(s);
        ok = true;
      }
      if (
        op === "floor" &&
        t === "Diskussion" &&
        Number.isInteger(who) &&
        (who === -1 || s.players[who]?.online)
      ) {
        s.focusNote = -1;
        s.floorId = who;
        ok = true;
      }
    } else if (
      kind === "ready" &&
      p &&
      t === "Einführung" &&
      !s.ready.includes(id)
    ) {
      s.ready.push(id);
      ok = true;
      if (
        !s.pausedAt &&
        s.players.every((u, i) => u.bot || s.ready.includes(i))
      ) {
        s.end = now;
        advance(s);
      }
    } else if (
      kind === "signal" &&
      p &&
      t === "Arbeit" &&
      Array.isArray(v) &&
      now - lastSignal > 500
    ) {
      const [to, type] = v;
      if (
        Number.isInteger(to) &&
        to >= 0 &&
        to < 5 &&
        Number.isInteger(type) &&
        responses[type] &&
        (![0, 4].includes(type) || s.submissions[p.seat] !== undefined)
      ) {
        lastSignal = now;
        s.messages.push({
          from: id,
          to,
          kind: type,
          value: s.submissions[p.seat] ?? s.params[p.seat % 5],
        });
        if (s.messages.length > 15) s.messages.shift();
        io.to(s.code).emit("bubble", id, responses[type]);
        ok = true;
      }
    } else if (
      kind === "skip" &&
      id === 0 &&
      s.players.some((pl) => pl.bot) &&
      s.end &&
      v === s.index
    ) {
      s.end = Date.now();
      advance(s);
      ok = true;
    } else if (
      kind === "start" &&
      id === -1 &&
      s.index === -1 &&
      s.players.filter((u) => u.online).length >= 2
    ) {
      for (let i = s.players.length - 1; i >= 0; i--)
        if (!s.players[i].online) {
          r.keys.splice(i + 1, 1);
          s.players.splice(i, 1);
        }
      s.players.forEach((_, i) =>
        io.to(online.get(r.keys[i + 1])!).emit("reindex", i),
      );
      start(r);
      ok = true;
    } else if (
      kind === "move" &&
      p &&
      ["Lobby", "Arbeit"].includes(t) &&
      now - lastMove >= 75 &&
      Array.isArray(v)
    ) {
      const [x, y] = v;
      if (canStep(p.x, p.y, x, y)) {
        p.x = x;
        p.y = y;
        lastMove = now;
        dirty.add(s.code);
      }
      return;
    } else if (
      kind === "say" &&
      p &&
      Number.isInteger(v) &&
      lines[v] &&
      now - lastSay > 1500
    ) {
      lastSay = now;
      io.to(s.code).emit("bubble", id, lines[v]);
      return;
    } else if (
      kind === "note" &&
      p &&
      ["Positionen", "Versammlung", "Diskussion"].includes(t) &&
      p.seat >= 0 &&
      !council(s, phase(s.index).day).includes(p.seat) &&
      now - lastNote > 3000 &&
      Number.isInteger(v) &&
      objections[v]
    ) {
      lastNote = now;
      s.authors.push(id);
      s.notes.push(p.name + " · " + objections[v]);
      ok = true;
    } else if (kind === "reflect" && p && Array.isArray(v)) {
      const [d, changed] = v;
      if (
        Number.isInteger(d) &&
        d >= 1 &&
        d <= 4 &&
        s.choices[d] !== undefined &&
        typeof changed === "boolean"
      ) {
        const days = (r.reflections ??= {});
        const answers = (days[d] ??= { answered: [], changed: 0 });
        if (!answers.answered.includes(id)) {
          answers.answered.push(id);
          answers.changed += Number(changed);
          ok = true;
        }
      }
    } else if (kind === "vote") {
      // Validate the reason category, but keep only the secret ballot.
      ok =
        Array.isArray(v) &&
        v[0] === s.index &&
        Number.isInteger(v[2]) &&
        !!motives[v[2]] &&
        act(s, id, kind, v[1]);
    } else ok = act(s, id, kind, v);
    if (ok) sync(r);
    if (typeof cb === "function") cb(ok);
  });
  socket.on("disconnect", () => {
    if (key && online.get(key) === socket.id) {
      online.delete(key);
      id = r.keys.indexOf(key) - 1;
      if (id >= 0 && rooms.has(r.s.code)) {
        r.s.players[id].online = false;
        sync(r);
      }
    }
  });
});
http.listen(Number(process.env.PORT || 3000), "0.0.0.0", () =>
  console.log("Dilemma-Taxi bereit"),
);

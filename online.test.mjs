import { io } from "socket.io-client";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const url = process.env.TEST_URL || "http://127.0.0.1:3220";
const teacherKey = process.env.TEST_URL
  ? process.env.TEACHER_KEY
  : randomUUID();
assert(teacherKey);
const server = process.env.TEST_URL
  ? null
  : spawn(process.execPath, ["server.ts"], {
      env: {
        ...process.env,
        PORT: "3220",
        DB_FILE: ":memory:",
        TEACHER_KEY: teacherKey,
        PUBLIC_ORIGIN: url,
      },
    });
const clients = [];
async function connect(transport, data) {
  const c = io(url, {
    extraHeaders: { Origin: url },
    transports: [transport],
    forceNew: true,
    reconnection: false,
  });
  clients.push(c);
  c.on("state", (s) => (c.current = s));
  c.login = await c.timeout(10000).emitWithAck("enter", data);
  return c;
}
try {
  if (server) await once(server.stdout, "data");
  assert.equal((await (await fetch(url + "/healthz")).json()).ok, true);
  for (const key of [undefined, "wrong"]) {
    const guest = await connect("websocket", {
      mode: "create",
      teacherKey: key,
    });
    assert(guest.login.locked && !guest.login.code);
  }
  const host = await connect("websocket", { mode: "create", teacherKey });
  const code = host.login.code;
  assert.match(code, /^\d{6}$/);
  const pupils = await Promise.all(
    Array.from({ length: 15 }, (_, i) =>
      connect(i % 2 ? "polling" : "websocket", {
        mode: "join",
        code,
        look: i % 6,
        name: "Test" + i,
      }),
    ),
  );
  assert(pupils.every((c) => c.login.code === code));
  assert.equal(
    await host.timeout(5000).emitWithAck("action", "start", 0),
    true,
  );
  await new Promise((resolve) => setTimeout(resolve, 1000));
  assert(
    pupils.every(
      (c) => c.current.index === 0 && c.current.players.length === 15,
    ),
  );
  console.log(
    "PASS health, teacher key, 16 clients, WebSocket + HTTP polling, synchronised start",
  );
} finally {
  for (const c of clients) c.disconnect();
  server?.kill();
}

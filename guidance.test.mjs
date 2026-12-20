import { fresh, phases, rotation, inside, job } from "./shared.ts";
import { guidance } from "./guidance.ts";
import assert from "node:assert/strict";
const s = { ...fresh(), voted: [] };
s.players = Array.from({ length: 15 }, (_, i) => ({
  name: "Person " + i,
  seat: i,
  online: true,
  bot: false,
  look: 1,
  x: 1,
  y: 1,
}));
let checks = 0;
for (let index = -1; index < phases.length; index++) {
  s.index = index;
  const p = phases[index] ?? { day: 0, type: "Lobby", seconds: 180 };
  const d = p.day;
  if (p.type === "Ergebnis") s.history.push({ text: "Beschluss" });
  s.queue = s.players
    .map((u) => u.seat)
    .filter((n) => !inside(n, d))
    .slice(0, 3);
  for (let id = -1; id < 15; id++) {
    for (const time of [0, p.seconds / 2, Math.max(0, p.seconds - 0.01)]) {
      const msg = guidance(s, id, time);
      assert.doesNotMatch(msg, /undefined|NaN|null/);
      assert.match(msg, /JETZT/);
      if (p.type === "Abstimmung")
        assert.equal(msg.includes("Stimme jetzt ab"), inside(id, d));
      if (p.type === "Arbeit" && id >= 0) {
        s.submissions[id] = 0;
        assert.match(guidance(s, id, time), /Eingereicht · 0/);
        delete s.submissions[id];
      }
      checks++;
    }
  }
  if (p.type === "Positionen") {
    for (let i = 0; i < 5; i++) {
      const who = s.players.filter((u) =>
        guidance(s, u.seat, 15 * i + 1).includes("Sprich jetzt laut"),
      );
      assert.equal(who.length, 1);
      assert.equal(job(who[0].seat, d), 2);
      assert.equal(who[0].seat % 5, i);
    }
  }
  if (p.type === "Diskussion") {
    for (let i = 0; i < 3; i++)
      assert.match(
        guidance(s, s.queue[i], i * 20 + 1),
        /Du hast den Gastplatz/,
      );
  }
}
console.log("PASS", checks, "role and phase prompts");

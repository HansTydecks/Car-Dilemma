import {
  type State,
  phase,
  phases,
  options,
  names,
  rotation,
  proposed,
  forecast,
  permitted,
  brakes,
  council,
  duration,
  bounds,
} from "./shared.ts";
const pct = (n: number) => Math.max(0, Math.min(100, n));
function work(s: State, d: number) {
  const completed = Object.keys(s.submissions).length;
  s.params = proposed(s);
  const f = forecast(s, s.params, completed);
  s.money = f.money;
  s.stress = f.stress;
  s.progress = f.progress;
  s.safety = f.safety;
  s.trust = pct(s.trust + (s.params[3] <= s.safety ? 6 : -4));
  s.tests = f.checks;
  if (d === 3) {
    s.tests[4] = false;
    s.rain = false;
  }
  if (d === 4) {
    s.rain = s.rain && f.checks[4];
    s.tests[4] = s.rain;
    if (s.results[d]) s.results[d].checks[4] = s.rain;
  }
  s.results[d] = {
    money: s.money,
    stress: s.stress,
    progress: s.progress,
    safety: s.safety,
    params: [...s.params],
    values: { ...s.submissions },
    checks: [...s.tests],
  };
  s.history.push({
    day: d,
    text:
      completed +
      "/" +
      s.players.length +
      " Beiträge · " +
      s.tests.filter(Boolean).length +
      "/5 Tests bestanden · " +
      s.money +
      " € · " +
      s.progress +
      " % fertig · Stress " +
      s.stress +
      " % · Prüfwert " +
      s.safety +
      " %",
    params: [...s.params],
  });
}
function decide(s: State, d: number) {
  const opts = options(s),
    counts = opts.map(() => 0);
  for (const v of Object.values(s.votes)) if (permitted(s, v)) counts[v]++;
  const high = Math.max(...counts),
    tie = counts.filter((n) => n === high).length > 1;
  const winner = tie ? 0 : counts.indexOf(high);
  s.choices[d] = winner;
  if (d === 1 && winner) s.policy = "Schaden minimieren";
  if (d === 2 && winner) {
    s.money += 15000;
    s.policy = "Insassen bevorzugen";
    s.trust = pct(s.trust - 10);
  }
  if (d === 3) {
    s.incident = winner;
    if (winner === 0) {
      s.money -= 5000;
      s.trust = pct(s.trust + 10);
    }
    if (winner === 1) s.trust = pct(s.trust + 5);
    if (winner === 2) {
      s.money -= 4000;
      s.stress = pct(s.stress + 25);
      s.safety = pct(s.safety + 6);
      s.rain =
        brakes(s.params, s.stress).checks[4] &&
        Object.keys(s.submissions).some((seat) => +seat % 5 === 2);
      s.tests[4] = s.rain;
      if (s.results[d]) s.results[d].checks[4] = s.rain;
    }
  }
  if (d === 4) s.release = opts[winner];
  s.history.push({
    day: d,
    text:
      opts[winner] +
      " · " +
      counts[winner] +
      " zu " +
      (counts.reduce((sum, n) => sum + n, 0) - counts[winner]) +
      (opts.length > 2 ? " (alle anderen)" : "") +
      (tie ? " · Gleichstand, Sicherheitsregel gilt" : ""),
    params: [...s.params],
  });
}
function epilogue(s: State) {
  const stop =
      s.release === "Freigabe verweigern" || s.release === "Nur interne Tests",
    full = s.release === "Volle Freigabe";
  const [, limit, boost, target] = s.params;
  const brake = 35 + boost >= limit;
  const revenue =
    s.release === "Nur interne Tests"
      ? -2000
      : stop
        ? 0
        : (full ? 30000 : 12000) + (target <= s.safety ? target * 100 : 0);
  const hidden = s.incident === 3;
  if (hidden) s.trust = pct(s.trust - 40);
  s.money += revenue - 12000 - (hidden ? 10000 : 0);
  s.news = [
    stop
      ? s.release === "Nur interne Tests"
        ? "Nur auf dem Testgelände wird gefahren. Die Testreihe kostet 2.000 €."
        : "Die Werkstatt bleibt geschlossen. Die Testfahrerin fordert eine neue Prüfung."
      : s.release +
        " · Die Stadt bestellt " +
        (full ? 50 : 12) +
        " Taxis. Erlös " +
        revenue +
        " €.",
    (stop ? "Vergleich im Simulator" : "Vorfall am Marktplatz") +
      " · " +
      s.policy +
      ". " +
      (s.policy === "Schaden minimieren"
        ? "Das Taxi weicht zur Leitplanke aus. Eine Person trägt 60 % Risiko."
        : "Das Taxi bremst geradeaus. Drei Personen tragen je 40 % Risiko."),
    (stop ? "Simulation · " : "") +
      "Ein Ball auf der Fahrbahn · 35 + " +
      boost +
      " Punkte bei Grenze " +
      limit +
      ". " +
      (brake
        ? "Vollbremsung. Der Lieferwagen fährt auf."
        : "Der Ball rollt vorbei. Was, wenn ein Kind folgt?"),
    (hidden
      ? "Der verschwiegene Fehler wird entdeckt. Rückruf und Nachprüfung kosten 10.000 €. " +
        (full ? "Im Regen übersieht das Taxi ein Kind. " : "")
      : s.rain
        ? "Regentest bestanden."
        : "Regentest offen. Bei Regen bleibt die Flotte stehen.") +
      " " +
      (s.safety < target
        ? "Kunden kritisieren das Werbeversprechen."
        : "Der versprochene Prüfwert wurde erreicht."),
    s.money.toLocaleString("de-DE") +
      " € nach 12.000 € Betriebskosten · " +
      (s.money <= 0
        ? "Die Firma ist zahlungsunfähig."
        : "Die Gehälter sind gesichert.") +
      " " +
      (s.stress >= 60
        ? "Jonas fällt erschöpft aus."
        : "Das Team plant den nächsten Test."),
  ];
}
export function advance(s: State) {
  const old = phase(s.index);
  if (old.type === "Arbeit") work(s, old.day);
  if (old.type === "Abstimmung") decide(s, old.day);
  const p = phases[++s.index];
  s.focusNote = -1;
  s.floorId = -1;
  s.pausedAt = 0;
  s.end = p.seconds ? s.end + (duration(s) * 1000) / s.speed : 0;
  if (p.type === "Arbeit") {
    s.authors = [];
    s.messages = [];
    s.submissions = {};
    s.notes = [];
    s.queue = [];
    s.votes = {};
  }
  if (p.type === "Drei Monate später") epilogue(s);
  if (s.players.some((p) => p.bot))
    for (const pl of s.players.filter((p) => p.bot)) {
      if (p.type === "Arbeit") s.submissions[pl.seat] = bounds[pl.seat % 5][2];
      if (p.type === "Abstimmung" && council(s, p.day).includes(pl.seat)) {
        const voters = s.players.filter(
          (u) => u.bot && council(s, p.day).includes(u.seat),
        );
        const i = voters.indexOf(pl);
        s.votes[pl.seat] = p.day === 3 ? [1, 2, 2, 1, 1][i] : i % 2;
      }
    }
}
export function act(s: State, id: number, action: string, value: number) {
  const p = phase(s.index),
    seat = s.players[id]?.seat;
  if (seat === undefined || seat < 0 || !Number.isInteger(value)) return false;
  const inner = council(s, p.day).includes(seat);
  if (action === "test" && p.type === "Arbeit") {
    const [min, max] = bounds[seat % 5];
    if (value < min || value > max) return false;
    s.submissions[seat] = value;
    // In a solo demo one teammate backs the player's proposal.
    const colleague = s.players.find((u) => u.bot && u.seat % 5 === seat % 5);
    if (colleague) s.submissions[colleague.seat] = value;
  } else if (
    action === "vote" &&
    p.type === "Abstimmung" &&
    inner &&
    permitted(s, value) &&
    s.votes[seat] === undefined
  )
    s.votes[seat] = value;
  else if (
    action === "guest" &&
    !inner &&
    ["Versammlung", "Positionen", "Diskussion"].includes(p.type) &&
    !s.queue.includes(id)
  ) {
    const elapsed =
      p.seconds - ((s.end - (s.pausedAt || Date.now())) * s.speed) / 1000;
    if (p.type === "Diskussion")
      while (s.queue.length <= Math.floor(elapsed / 20)) s.queue.push(-1);
    if (p.day === 3 || s.queue.length >= 3) return false;
    s.queue.push(id);
  } else return false;
  return true;
}

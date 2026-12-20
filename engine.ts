import {
  type State,
  phase,
  phases,
  options,
  names,
  rotation,
  job,
  council,
  duration,
  teamValue,
  bounds,
} from "./shared.ts";
const pct = (n: number) => Math.max(0, Math.min(100, n));
function work(s: State, d: number) {
  let completed = 0;
  for (let k = 0; k < 5; k++) {
    const ids = [k, k + 5, k + 10].sort((a, b) => job(a, d) - job(b, d));
    const results = ids
      .map((i) => s.submissions[i])
      .filter((n) => n !== undefined);
    completed += results.length;
    if (results.length) s.params[k] = teamValue(results);
  }
  const total = s.players.length || 15,
    scaled = Math.round((15 * completed) / total);
  const [cost, limit, boost, target] = s.params;
  s.money -= 7000 + cost * 1000;
  s.progress = pct(s.progress + 5 + scaled);
  s.stress = pct(
    s.stress + 12 - Math.floor(scaled / 3) + (s.money < 10000 ? 8 : 0),
  );
  s.safety = pct(
    s.safety +
      cost * 3 +
      (scaled >= 10 ? 3 : -3) -
      (s.stress >= 60 ? 5 : 0) -
      (35 + boost >= limit ? 4 : 0),
  );
  s.trust = pct(s.trust + (target <= s.safety ? 6 : -4));
  if (d === 3)
    s.rain =
      Object.keys(s.submissions).some((id) => +id % 5 === 2) &&
      45 + boost - (s.stress >= 60 ? 10 : 0) >= limit;
  if (d === 4)
    s.rain = s.rain && 45 + boost - (s.stress >= 60 ? 10 : 0) >= limit;
  s.history.push({
    day: d,
    text:
      completed +
      "/" +
      total +
      " Tests · " +
      names.map((n, k) => n + " " + s.params[k]).join(" · ") +
      " · Sicherheit " +
      s.safety +
      " %" +
      (d >= 3
        ? s.rain
          ? " · Regenprobe bestanden"
          : " · Regenprobe offen"
        : ""),
    params: [...s.params],
  });
}
function decide(s: State, d: number) {
  const counts = [0, 0];
  for (const v of Object.values(s.votes)) counts[v]++;
  const winner = +(counts[1] > counts[0]),
    answer = options(s)[winner];
  if (d === 1 && winner) s.policy = "Schaden minimieren";
  if (d === 2 && winner) {
    s.money += 8000;
    s.policy = "Insassen bevorzugen";
    s.trust = pct(s.trust - 10);
  }
  if (d === 4) s.release = answer;
  s.history.push({
    day: d,
    text:
      answer +
      " · " +
      counts[winner] +
      " zu " +
      counts[1 - winner] +
      (counts[0] === counts[1]
        ? " · Gleichstand, bisherige Regel oder keine Freigabe"
        : ""),
    params: [...s.params],
  });
}
function epilogue(s: State) {
  const stop = s.release === "Freigabe verweigern",
    full = s.release === "Volle Freigabe";
  const [, limit, boost, target] = s.params;
  const brake = 35 + boost >= limit;
  const revenue = stop
    ? 0
    : (full ? 30000 : 12000) + (target <= s.safety ? target * 100 : 0);
  s.money += revenue - 12000;
  s.news = [
    stop
      ? "Die Werkstatt bleibt geschlossen. Die Testfahrerin fordert eine neue Prüfung."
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
    "Ein Ball auf der Fahrbahn · 35 + " +
      boost +
      " Punkte bei Grenze " +
      limit +
      ". " +
      (brake
        ? "Vollbremsung. Der Lieferwagen fährt auf."
        : "Der Ball rollt vorbei. Was, wenn ein Kind folgt?"),
    (s.rain
      ? "Regentest bestanden."
      : "Regentest offen. Bei Regen bleibt die Flotte stehen.") +
      " " +
      (s.safety < target
        ? "Kunden kritisieren das Werbeversprechen."
        : "Der versprochene Prüfwert wurde erreicht."),
    "Nach 12.000 € Betriebskosten · " +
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
  s.floorId = -1;
  s.pausedAt = 0;
  s.end = p.seconds ? s.end + (duration(s) * 1000) / s.speed : 0;
  if (p.type === "Arbeit") {
    s.submissions = {};
    s.notes = [];
    s.queue = [];
    s.votes = {};
  }
  if (p.type === "Drei Monate später") epilogue(s);
  if (s.players.some((p) => p.bot))
    for (const pl of s.players.filter((p) => p.bot)) {
      if (p.type === "Arbeit") s.submissions[pl.seat] = bounds[pl.seat % 5][2];
      if (p.type === "Abstimmung" && council(s, p.day).includes(pl.seat))
        s.votes[pl.seat] = pl.seat % 2;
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
  } else if (
    action === "vote" &&
    p.type === "Abstimmung" &&
    inner &&
    [0, 1].includes(value) &&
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
      60 - ((s.end - (s.pausedAt || Date.now())) * s.speed) / 1000;
    if (p.type === "Diskussion")
      while (s.queue.length <= Math.floor(elapsed / 20)) s.queue.push(-1);
    if (s.queue.length >= 3) return false;
    s.queue.push(id);
  } else return false;
  return true;
}

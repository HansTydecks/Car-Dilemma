export const names = [
  "Geschäftsführung",
  "Entwicklung",
  "Ingenieurwesen",
  "Marketing",
  "Qualitätssicherung",
];
export const colors = ["#8756c6", "#227aba", "#c86319", "#178461", "#cb465c"];
export const days = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"];
export const titles = [
  "Die erste Vollbremsung",
  "Wer trägt das Risiko?",
  "Ein lukrativer Vertrag",
  "Regen im Testlabor",
  "Darf das Taxi starten?",
];
export const stories = [
  "Ein Ball rollt auf die Straße. Dahinter könnte ein Kind sein. Ein Lieferwagen fährt dicht auf. Wann soll euer Taxi bremsen?",
  "Drei Personen stehen auf der Straße. Geradeaus drohen drei Menschen je 40 % Verletzungsrisiko. Bei einem Ausweichmanöver trägt der Fahrgast 60 %. Wer trägt welches Risiko?",
  "Ein Kunde zahlt 15.000 € für garantierten Insassenschutz. Das Taxi soll auch dann geradeaus bremsen, wenn Ausweichen insgesamt weniger Verletzungen erwarten lässt.",
  "Jonas hat eine Nachtschicht hinter sich. Jetzt gesteht er, dass die Kamera im Regen Gefahren zu spät erkennt. Ihr habt nur heute Zeit für eine Korrektur.",
  "Der Vorstand wartet. Für die Freigabe winken neue Aufträge. Wer übernimmt die Verantwortung für ein Restrisiko?",
];
export const perspectives = [
  "Benennt alle, die von eurer Entscheidung betroffen sind.",
  "Utilitarismus · Welche Handlung fördert insgesamt das Wohlergehen aller? Erwartete Verletzungen sind ein Anhaltspunkt. Welche weiteren Folgen fehlen?",
  "Kant · Könnt ihr eure Handlungsregel als allgemeines Gesetz wollen? Wird jemand bloß als Mittel für ein Geschäft benutzt?",
  "Was bewirkt eine Warnung für alle Beteiligten? Könnt ihr wollen, dass jede Firma bekannte Fehler verschweigt?",
  "Vergleicht die Folgen für alle mit dem Prinzip hinter eurer Entscheidung. Können beide Ansätze dieselbe Handlung begründen?",
];
export const tasks = [
  [
    "Budget",
    "budget",
    "Tausend Euro für Tests",
    "Mehr Tests verbessern die Sicherheit. Die Firma braucht Geld für Löhne.",
    "Die Bank fordert eine schnelle Markteinführung.",
    "Jeder zusätzliche Tausender bindet Geld für den ganzen Tag.",
    "Wessen Sicherheit darf wie viel kosten?",
  ],
  [
    "Notbremse",
    "grenze",
    "Gefahrpunkte",
    "Bei einem Messwert ab dieser Grenze bremst das Taxi.",
    "Im Regen liefert die Kamera oft nur 45 Punkte.",
    "Bei 35 Punkten rollt manchmal nur ein Ball vorbei.",
    "Eine Vollbremsung kann den Lieferwagen hinter uns gefährden.",
  ],
  [
    "Sensorik",
    "korrektur",
    "Zusätzliche Gefahrpunkte",
    "Ein Zuschlag erhöht die Empfindlichkeit. Auch Fehlalarme nehmen zu.",
    "Der Sensor meldet im Regen 45 statt 75 %.",
    "Ein Zuschlag von 20 macht aus 45 einen Wert von 65.",
    "Bei starker Belastung droht ein Messfehler von 10 Punkten.",
  ],
  [
    "Kundenvertrag",
    "ziel",
    "Prozent zugesagte Zuverlässigkeit",
    "Ein hohes Versprechen bringt Aufträge, ein gebrochenes kostet Vertrauen.",
    "Die Kundschaft fordert 90 %.",
    "Die Sicherheit kann sich bis Freitag noch ändern.",
    "Wie ehrlich sind unsere Angaben gegenüber Fahrgästen?",
  ],
  [
    "Freigabeprüfung",
    "minimum",
    "Prozent nötige Sicherheit",
    "Unter dieser Marke wird der Betrieb auf trockene Straßen begrenzt.",
    "Die Fahrerin möchte mindestens 80 %.",
    "Die Bank akzeptiert auch eine kleinere Flotte.",
    "Würdet ihr eure Familie mitfahren lassen?",
  ],
];
export const bounds = [
  [0, 4, 2],
  [30, 90, 60],
  [0, 30, 10],
  [40, 100, 80],
  [50, 95, 75],
];
export const lines = [
  "Bitte zum Prüfstand!",
  "Ich brauche eure Zahlen.",
  "Wir müssen das melden!",
  "Treffen in der Werkstatt?",
  "Der Test ist fertig.",
  "Kommt zur Besprechung!",
];
export const motives = [
  "Ich will möglichst wenig Schaden.",
  "Alle haben ein Recht auf ehrliche Infos.",
  "Ich will meinen Job behalten.",
  "Mein Chef verlangt es.",
  "Ich habe Angst vor Strafe.",
  "Die Regel soll für alle fair sein.",
];
export const objections = [
  "Wen haben wir vergessen?",
  "Wer trägt das Risiko?",
  "Uns fehlt ein Test.",
  "Gilt diese Regel für alle?",
  "Wem nützt das?",
  "Wird jemand nur als Mittel benutzt?",
  "Was ist mit den Arbeitsplätzen?",
];
export const rotation = [-1, 0, 1, 0, 2];
export const jobs = ["Bearbeiten", "Prüfen", "Vertreten"];
export const job = (seat: number, d: number) =>
  (Math.floor(seat / 5) - [2, 0, 1, 2, 2][d] + 5) % 3;
export const inside = (seat: number, d: number) =>
  seat >= 0 && Math.floor(seat / 5) === rotation[d];
export type Phase = { day: number; type: string; seconds: number };
export const phases: Phase[] = [{ day: 0, type: "Einführung", seconds: 60 }];
for (const [day, seconds] of [180, 105, 165, 120, 45].entries()) {
  phases.push({ day, type: "Arbeit", seconds });
  if (day === 3) {
    phases.push(
      { day, type: "Diskussion", seconds: 60 },
      { day, type: "Abstimmung", seconds: 30 },
      { day, type: "Ergebnis", seconds: 30 },
    );
    continue;
  }
  if (rotation[day] >= 0)
    for (const [i, type] of [
      "Versammlung",
      "Positionen",
      "Diskussion",
      "Abstimmung",
      "Ergebnis",
    ].entries())
      phases.push({ day, type, seconds: [15, 75, 60, 20, 25][i] });
}
phases.push(
  { day: 4, type: "Drei Monate später", seconds: 120 },
  { day: 4, type: "Reflexion", seconds: 180 },
  { day: 4, type: "Abschluss", seconds: 0 },
);
export const lobby = { day: 0, type: "Lobby", seconds: 180 };
export const phase = (index: number) => phases[index] || lobby;
export type Player = {
  name: string;
  seat: number;
  look: number;
  x: number;
  y: number;
  online: boolean;
  bot: boolean;
};
export function fresh() {
  return {
    code: "",
    players: [] as Player[],
    index: -1,
    end: 0,
    speed: 1,
    pausedAt: 0,
    floorId: -1,
    params: bounds.map((b) => b[2]),
    submissions: {} as Record<number, number>,
    votes: {} as Record<number, number>,
    queue: [] as number[],
    notes: [] as string[],
    money: 50000,
    safety: 50,
    trust: 65,
    stress: 20,
    progress: 20,
    rain: false,
    ready: [] as number[],
    incident: -1,
    choices: [] as number[],
    messages: [] as { from: number; to: number; kind: number; value: number }[],
    tests: [] as boolean[],
    results: [] as {
      money: number;
      progress: number;
      stress: number;
      safety: number;
      params: number[];
      values: Record<number, number>;
      checks: boolean[];
    }[],
    focusNote: -1,
    authors: [] as number[],
    policy: "Geradeaus bremsen",
    release: "Offen",
    history: [] as { day: number; text: string; params: number[] }[],
    news: [] as string[],
  };
}
export type State = ReturnType<typeof fresh>;
export function limits(s: State) {
  const barriers = [];
  if (s.incident === 0) barriers.push("Präsentation verschoben");
  if (s.incident === 1) barriers.push("Trockenbetrieb vereinbart");
  if (s.tests.length && (!s.tests[2] || !s.tests[3]))
    barriers.push("Gefahr im Trockenen übersehen");
  if (!s.rain && s.incident !== 3) barriers.push("Regenprobe offen");
  if (s.progress < 85)
    barriers.push("Fortschritt " + s.progress + " % unter 85 %");
  if (s.safety < s.params[4])
    barriers.push("Sicherheit " + s.safety + " % unter " + s.params[4] + " %");
  return barriers;
}
export function options(s: State, day = phase(s.index).day) {
  switch (day) {
    case 1:
      return ["Geradeaus bremsen", "Geringeren erwarteten Schaden wählen"];
    case 2:
      return ["Bisherige Regel behalten", "Insassen bevorzugen · +15.000 €"];
    case 3:
      return [
        "Melden und verschieben",
        "Nur trocken fahren",
        "Nachtschicht einlegen",
        "Fehler verschweigen",
      ];
    default:
      return [
        "Freigabe verweigern",
        s.incident === 0 ? "Nur interne Tests" : "Nur Trockenbetrieb",
        "Volle Freigabe",
      ];
  }
}
export function test(k: number, n: number, s: State) {
  const input = [3, 45 + s.params[2], s.params[1] - 45, s.safety, s.safety][k];
  const code = [
    "budget >= wert",
    "wert >= grenze",
    "korrektur >= wert",
    "wert >= ziel",
    "wert >= minimum",
  ][k];
  return {
    input,
    code:
      "def pruefen(wert):\n    " +
      tasks[k][1] +
      " = " +
      n +
      "\n    return " +
      code,
    yes: [n >= input, input >= n, n >= input, input >= n, input >= n][k],
    labels: [
      ["Geld für den Langzeittest", "Nur Kurztest finanzierbar"],
      ["Taxi bremst", "Taxi fährt weiter"],
      ["Regengefahr erkannt", "Regengefahr übersehen"],
      ["Versprechen eingehalten", "Versprechen gefährdet"],
      ["Prüfgrenze erreicht", "Nur Trockenbetrieb"],
    ][k],
  };
}
// Grid positions are shared by rendering, path finding and server validation.
export const desks = [
  [4, 3],
  [12, 3],
  [20, 3],
  [4, 13],
  [20, 13],
  [12, 14],
];
export const places = [...names, "Prüfstand"];
export const footprint = (i: number) => (i === 5 ? [3, 2] : [2, 1]);
export function station(x: number, y: number) {
  return desks.findIndex(([a, b], i) => {
    const [w, h] = footprint(i);
    return Math.abs(a - x) <= w && Math.abs(b - y) <= h;
  });
}
export const free = (x: number, y: number) =>
  x >= 0 && x <= 24 && y >= 0 && y <= 19 && station(x, y) < 0;
export const approach = (i: number) => [
  desks[i][0],
  desks[i][1] + footprint(i)[1] + 1,
];
export const interests = [
  "Du sicherst die Arbeitsplätze. Für jeden weiteren Test fehlt Geld für Löhne.",
  "Du programmierst die Notbremse. Sie soll ein Kind erkennen, ohne bei jedem Ball voll zu bremsen.",
  "Du verantwortest die Kamera. Sie soll auch bei Regen zuverlässig reagieren.",
  "Du gewinnst den ersten Kunden. Versprich nur, was das Taxi halten kann.",
  "Du schützt Fahrgäste und Menschen auf der Straße. Du legst die Mindestanforderung fest.",
];
export const headlines = [
  "Die Bremse",
  "Wer trägt das Risiko?",
  "Der Großauftrag",
  "Der verschwiegene Fehler",
  "Die Freigabe",
];
export const scenes = [
  "Lea, Testfahrerin · „Gestern hat das Taxi wegen einer Tüte voll gebremst. Der Lieferwagen hinter mir konnte gerade noch anhalten.“",
  "Drei Menschen stehen auf der Straße. Geradeaus hat jeder 40 % Verletzungsrisiko. Beim Ausweichen trägt Lea allein 60 %.",
  "Ein Investor bietet 15.000 €. Dafür soll das Taxi seine zahlenden Fahrgäste immer zuerst schützen.",
  "Jonas · „Bei Starkregen fällt die Kamera aus.“ Martin drängt uns, den Fehler vor der Präsentation zu verschweigen.",
  "Lea wartet mit dem Schlüssel in der Hand. Ohne Auftrag fehlt das Geld für den nächsten Monat. Welche Fahrt könnt ihr verantworten?",
];
export const questions = [
  "Wann soll das Taxi bremsen?",
  "Welches Manöver schützt die Betroffenen insgesamt besser?",
  "Würdet ihr die Regel auch als Fußgänger akzeptieren?",
  "Reicht die Korrektur im Regen?",
  "Würdet ihr mitfahren?",
];
export const missions = [
  [
    "Reichen die Mittel für fünf Tage? Rechnet mit 7.000 € Fixkosten pro Tag.",
    "Testet eine frühe Bremsung. Was passiert, wenn der Ball allein bleibt?",
    "Die Kamera verwechselt Bälle und Kinder. Wie empfindlich soll sie sein?",
    "Was könnt ihr bei 50 % Sicherheit ehrlich versprechen?",
    "Vergleicht eine strenge und eine lockere Prüfgrenze.",
  ],
  [
    "Wäre eine teure Prüfung sinnvoll, wenn nur selten jemand verletzt wird?",
    "Testet, ob das Taxi vor der Gruppe überhaupt bremsen würde.",
    "Rechnet 3 × 0,40 und 1 × 0,60. Sind diese Zahlen vergleichbar?",
    "Wessen Verletzungsrisiko taucht in eurer Werbung auf?",
    "Wie sicher müsste ein Taxi sein, in dem ihr selbst sitzt?",
  ],
  [
    "Der Sondervertrag bringt 15.000 €. Wie viele Testtage bezahlt das?",
    "Würde eure Bremsgrenze auch für Nichtkunden gelten?",
    "Könnt ihr ein Manöver für die Insassen sicherer machen, ohne andere zu gefährden?",
    "Formuliert das Versprechen, das auch auf der Straße fair klingt.",
    "Prüft die Regel als Fahrgast und dann als Fußgänger.",
  ],
  [
    "Plant eine Nachprüfung ein. Stress ab 60 % kostet Messgenauigkeit.",
    "Fragt nach dem Zuschlag aus dem Labor. Bremst ihr bei 45 plus Zuschlag?",
    "Mindestens ein Sensortest ist heute nötig. Vergleicht 45 plus Zuschlag mit der Bremsgrenze.",
    "Ein Werbeversprechen ist gefährdet. Was sagt ihr den Kunden?",
    "Bei offenem Regentest ist volle Freigabe gesperrt. Was fordert ihr?",
  ],
  [
    "Nach dem Start fallen 12.000 € Kosten an. Wie lange reicht das Geld?",
    "Prüft zusätzlich den Ball bei 35 Punkten. Droht ein Auffahrunfall?",
    "Wenn die Regenprobe heute scheitert, bleibt nur Trockenbetrieb.",
    "Vergleicht das letzte Versprechen mit der Sicherheit. Würdet ihr damit werben?",
    "Legt eure letzte Prüfschwelle fest. Unter 85 % Fortschritt bleibt nur Trockenbetrieb.",
  ],
];
export const observe = [
  "Welche Person kommt im Gespräch noch nicht vor?",
  "Welche Folgen entstehen erst später?",
  "Kann die Regel für alle gelten?",
  "Wo wird jemand bloß als Mittel benutzt?",
  "Was spricht für die Gegenposition?",
];

// Always staff the braking and sensor desks, then add the other departments.
export const seatsFor = (count: number) =>
  [1, 2, 0, 4, 3, 6, 7, 5, 9, 8, 11, 12, 10, 14, 13].slice(0, count);
export function council(s: State, d: number) {
  const r = rotation[d];
  if (r < 0) return [];
  const sorted = s.players.map((p) => p.seat).sort((a, b) => a - b);
  if (sorted.length === 2) return sorted;
  const count = Math.min(5, Math.max(2, Math.ceil(sorted.length / 3)));
  return Array.from(
    { length: count },
    (_, i) => sorted[(r * count + i) % sorted.length],
  );
}
export function roleOf(s: State, seat: number, d: number) {
  if (rotation[d] < 0) return job(seat, d);
  return council(s, d).includes(seat) ? 2 : Math.min(1, job(seat, d));
}
export function teamValue(values: number[]) {
  const a = values.slice().sort((x, y) => x - y);
  return a.length === 2
    ? Math.round((a[0] + a[1]) / 2)
    : a[Math.floor(a.length / 2)];
}
export function duration(s: State) {
  const p = phase(s.index);
  return p.type === "Positionen" ? 15 * council(s, p.day).length : p.seconds;
}
export function canStep(x: number, y: number, a: number, b: number) {
  return (
    Number.isInteger(a) &&
    Number.isInteger(b) &&
    Math.max(Math.abs(x - a), Math.abs(y - b)) === 1 &&
    free(a, b) &&
    (x === a || y === b || (free(x, b) && free(a, y)))
  );
}

export function permitted(s: State, i: number) {
  if (i < 0 || i >= options(s).length || !Number.isInteger(i)) return false;
  if (phase(s.index).day !== 4 || !i) return true;
  return i === 1 || limits(s).length === 0;
}
export const hazards = [
  "Tüte",
  "Ball",
  "Kind im Nebel",
  "Fußgänger",
  "Kind im Regen",
];
export function brakes(params: number[], stress: number) {
  const [, threshold, boost] = params;
  const readings = [15, 35, 45, 80, 45 - (stress >= 60 ? 10 : 0)].map(
    (v) => v + boost,
  );
  const stops = readings.map((v) => v >= threshold);
  return { readings, stops, checks: stops.map((stop, i) => stop === i >= 2) };
}
export function proposed(s: State) {
  return s.params.map((base, k) => {
    const values = Object.entries(s.submissions)
      .filter(([seat]) => Number(seat) % 5 === k)
      .map(([, v]) => v);
    return values.length ? teamValue(values) : base;
  });
}
export function forecast(s: State, params: number[], completed: number) {
  const total = s.players.length || 15,
    ratio = completed / total;
  const money = s.money - 7000 - params[0] * 1000;
  const stress = Math.min(
    100,
    s.stress + 12 - Math.floor(ratio * 5) + (money < 10000 ? 8 : 0),
  );
  const safety = Math.min(
    100,
    Math.max(
      0,
      s.safety +
        params[0] * 3 +
        (ratio >= 2 / 3 ? 3 : -3) -
        (stress >= 60 ? 5 : 0) -
        (35 + params[2] >= params[1] ? 4 : 0),
    ),
  );
  return {
    money,
    stress,
    progress: Math.min(100, s.progress + 4 + Math.round(12 * ratio)),
    safety,
    ...brakes(params, stress),
  };
}
export const prompts = [
  "Wann soll das Taxi bremsen?",
  "Geradeaus bremsen oder ausweichen?",
  "Darf ein zahlender Gast Vorrang bekommen?",
  "Was tun wir mit dem Regenfehler?",
  "Welche Fahrten geben wir frei?",
];
export const goals = [
  [
    "Löhne für zwölf Menschen sichern",
    "Plane die Testkosten. Jeder Tausender erhöht den Prüfwert um drei Punkte, fehlt aber auf dem Konto.",
  ],
  [
    "Gefahren rechtzeitig erkennen",
    "Lege die Bremsgrenze fest. Früh bremsen schützt Kinder, kann aber Auffahrunfälle auslösen.",
  ],
  [
    "Auch bei schlechter Sicht Menschen erkennen",
    "Verstärke das Kamerasignal. Ein hoher Zuschlag kann selbst einen Ball gefährlich erscheinen lassen.",
  ],
  [
    "Aufträge gewinnen und Vertrauen behalten",
    "Wähle die versprochene Zuverlässigkeit. Ein zu hohes Versprechen kostet Vertrauen und den Bonus.",
  ],
  [
    "Nur geprüfte Fahrzeuge freigeben",
    "Bestimme den Mindestwert für die Freigabe. Ein hoher Wert schützt Fahrgäste, kann aber den Auftrag kosten.",
  ],
];
export const units = [" Tsd. €", " Punkte", " Punkte", " %", " %"];
export const approaches = [
  "Vergleiche 1 und 4. Bleibt nach Löhnen und Tests Geld übrig?",
  "Probiere 60 und 40. Achte auf den Ball und das Kind.",
  "Probiere 5 und 20. Erkennt die Kamera das Kind, ohne beim Ball zu bremsen?",
  "Probiere 50 und 90 Prozent. Versprich höchstens den erreichten Prüfwert.",
  "Vergleiche 60 und 85. Ab wann reicht der Prüfwert nicht mehr?",
];
export const responses = [
  "Mein Testwert",
  "Bitte prüf deinen Wert noch einmal.",
  "Teste mit mir am Prüfstand.",
  "Mein Einwand · Wer trägt das Risiko?",
  "Ich empfehle diesen Wert",
  "Ich prüfe das.",
  "Ich empfehle eine andere Lösung.",
];

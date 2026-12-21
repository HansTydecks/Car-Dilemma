import {
  days,
  motives,
  options,
  phase,
  prompts,
  type State,
} from "./shared.ts";
import { btn, verdict } from "./lesson";
export function memo(s: State, d: number, k: string, v?: number) {
  const key = "denken-" + s.code + "-" + d + "-" + k;
  if (v !== undefined) sessionStorage.setItem(key, String(v));
  return Number(sessionStorage.getItem(key) ?? -1);
}
export const changes = [
  "Ein Einwand aus dem Außenkreis",
  "Die Folgen für andere",
  "Eine Regel, die für alle gilt",
  "Ein neuer Testwert",
  "Ein anderer Grund",
];
export const short = [
  "",
  "Geradeaus oder ausweichen?",
  "Vorrang gegen Geld?",
  "Was tun bei Regen?",
  "Darf das Taxi starten?",
];
export const reasons = (action: string) =>
  motives.map((v, i) => btn(action + i, v, "light wide")).join("");
export function first(s: State, d: number) {
  const own = memo(s, d, "first");
  return own < 0
    ? '<section class="choice"><small>Nur für dich · vor dem Gespräch</small><h3>' +
        prompts[d] +
        "</h3>" +
        options(s)
          .map((v, i) => btn("first" + i, v, "wide light"))
          .join("") +
        "</section>"
    : '<p class="reason">Deine erste Meinung · ' +
        options(s, d)[own] +
        " " +
        btn("rethink", "Ändern", "text") +
        "</p>";
}
export function after(s: State, d: number) {
  const done = memo(s, d, "changed"),
    v = memo(s, d, "first"),
    m = memo(s, d, "motive");
  const before =
    v < 0 ? "" : "<p>Erste Meinung · <b>" + options(s, d)[v] + "</b></p>";
  const feedback =
    d === 3
      ? '<p class="reason"><b>Gleiche Tat, anderer Grund.</b> Zwei melden den Fehler. Eine aus Angst, einer aus Pflicht. Für Kant zählt, ob die Pflicht der Grund war.</p>'
      : "";
  return (
    (done >= 0
      ? '<p class="reason">' +
        (done
          ? "Geändert · " + changes[memo(s, d, "cause")]
          : "Du bleibst dabei.") +
        "</p>"
      : before +
        "<h3>Hat das Gespräch deine Meinung geändert?</h3>" +
        btn("same", "Nein", "light") +
        btn("changed", "Ja · Grund wählen")) +
    (m < 0 ? "" : "<p>Dein Grund · " + motives[m] + "</p>") +
    feedback
  );
}
const rule = [
  "zahlende Gäste zuerst schützen",
  "alle unabhängig vom Geld schützen",
];
const goal = [
  "den Auftrag zu bekommen",
  "allen den gleichen Schutz zu bieten",
  "die Jobs zu sichern",
];
const views = ["Gast", "Fußgängerin", "Radfahrer", "Angehörige"];
export function maxim(s: State) {
  const r = memo(s, 2, "rule"),
    g = memo(s, 2, "goal");
  return r < 0 || g < 0
    ? ""
    : "Wenn wir Geld brauchen, will ich " + rule[r] + ", um " + goal[g] + ".";
}
export function kantStep(s: State, step: number) {
  const pick = (key: string, list: string[]) =>
    list.map((v, i) => btn(key + i, v, "wide light")).join("");
  const paid = memo(s, 2, "rule") === 0,
    view = Math.max(0, memo(s, 2, "view"));
  const traffic = paid || s.choices[1] !== 1;
  const consequence = traffic
    ? [
        "Du bleibst im Taxi geschützt.",
        "Für dich auf der Straße bleiben 40 % Risiko.",
        "Auch auf dem Rad bist du draußen gefährdet.",
        "Dein Bruder geht zu Fuß. Er trägt 40 % Risiko.",
      ]
    : [
        "Du trägst als Gast 60 % Risiko.",
        "Das Taxi weicht dir aus.",
        "Das Taxi weicht der Gruppe aus.",
        "Dein Bruder auf der Straße bleibt verschont.",
      ];
  const intro =
    "<small>Mittwoch · " +
    ["Regel", "Ziel", "Alle Taxis", "Würde", "Kant"][step] +
    " · " +
    (step + 1) +
    "/5</small>";
  return (
    intro +
    [
      "<h2>Wie würdest du handeln?</h2><p>Wenn wir Geld brauchen, will ich …</p>" +
        pick("maxRule", rule),
      "<h2>Wozu?</h2><p>Ich will " +
        rule[memo(s, 2, "rule")] +
        ", um …</p>" +
        pick("maxGoal", goal),
      '<h2>Alle Firmen machen es so</h2><div class="focus">' +
        maxim(s) +
        '</div><p>Wechsle die Rolle.</p><div class="views">' +
        views
          .map((v, i) => btn("maxView" + i, v, i === view ? "dark" : "light"))
          .join("") +
        '</div><p class="reason">' +
        consequence[view] +
        "</p><b>Könntest du diese Regel für alle wollen?</b>" +
        '<div class="answers">' +
        pick("maxAll", ["Ja", "Nein", "Unsicher"]) +
        "</div>",
      "<h2>Wer zählt?</h2><p>" +
        maxim(s) +
        "</p><b>Wessen Rechte achtet deine Regel?</b>" +
        pick("maxRights", [
          "Die der Gäste",
          "Die der Menschen draußen",
          "Beide Seiten",
          "Das ist noch offen",
        ]),
      '<h2>Kants Prüfung</h2><p>Dein Satz ist deine <b>Maxime</b>. Könnte sie auch dann für alle gelten, wenn du selbst keinen Vorteil hast?</p><p class="reason">Du sagst „' +
        ["Ja", "Nein", "Unsicher"][memo(s, 2, "all")] +
        "“. " +
        [
          "Was ist mit den Rechten der Menschen draußen?",
          "Zählen die Rechte der Gäste auch?",
          "Wie schützt deine Regel beide Seiten?",
          "Wessen Rechte musst du noch prüfen?",
        ][memo(s, 2, "rights")] +
        "</p><p><b>Kategorischer Imperativ</b> · Handle nach Regeln, die du für alle wollen kannst. Benutze niemanden bloß als Mittel.</p>" +
        btn("continueLab", "Jetzt meinen Wert testen →"),
    ][step] +
    (step ? btn("maxBack" + (step - 1), "Zurück", "text") : "")
  );
}
export function review(s: State, d: number) {
  const contract = s.choices[2] === 1,
    hidden = s.incident === 3,
    stop = s.choices[4] === 0 || s.incident === 0;
  const both = [
    ["", ""],
    [
      s.choices[1]
        ? "Lea trägt allein 60 % Risiko. Bei 100 solchen Fahrten erwarten wir 60 Verletzungen statt 120. Wie schwer sind sie?"
        : "Drei Menschen tragen je 40 % Risiko. Das ergibt 120 erwartete Verletzungen je 100 Fahrten. Was würde Ausweichen für Lea ändern?",
      "Darf ein Taxi eine Person gegen ihren Willen in Gefahr bringen, um andere zu schützen? Welche Regel wäre für alle vertretbar?",
    ],
    [
      contract
        ? "15.000 € helfen bei den Löhnen. Was verlieren Menschen draußen an Schutz und Vertrauen?"
        : "Ihr verzichtet auf 15.000 €. Wie wiegen das Vertrauen der Kunden und die Sorge um Jobs zusammen?",
      (contract
        ? "Ihr gebt zahlenden Gästen Vorrang."
        : "Ihr macht Schutz nicht vom Geld abhängig.") +
        " Könntest du das für jede Firma wollen? Wessen Rechte zählen?",
    ],
    [
      hidden
        ? "Der Rückruf kostet 10.000 €. Welche Folgen hat das Schweigen für die Betroffenen?"
        : s.incident === 2
          ? "Die Nachtschicht kostet Kraft. " +
            (s.rain ? "Der Test gelang." : "Die Regenprobe blieb offen.") +
            " Wem hat sie geholfen?"
          : s.incident === 0
            ? "Verschieben kostet 5.000 €. Wer bleibt dadurch geschützt?"
            : "Weniger Fahrten schützen bei Regen. Wer verliert dabei Einkommen?",
      hidden
        ? "Stell dir vor, alle Firmen täuschen ihre Gäste. Könnte dann noch jemand ein Sicherheitsversprechen glauben?"
        : "Würdest du auch ohne Kontrolle ehrlich über den Fehler informieren? Was ist deine Pflicht?",
    ],
    [
      stop
        ? "Kein Gast ist gefährdet. Was bedeutet der Stopp für Beschäftigte und Kunden?"
        : s.news[1] + " Was bedeutet das für alle zusammen?",
      "Kannst du wollen, dass jede Firma bei diesem Prüfstand so handelt? Kann jeder Gast informiert entscheiden?",
    ],
  ][d];
  return (
    "<small>Ein Beschluss · zwei Prüfungen</small><h2>" +
    days[d] +
    "</h2><p>" +
    verdict(s, d) +
    '</p><div class="focus"><b>Utilitarismus · Folgen für alle</b><p>' +
    both[0] +
    (d === 1 && memo(s, 1, "impact") >= 0
      ? " Du wolltest auch darauf achten · " +
        [
          "Schwere der Verletzung",
          "Angst und Vertrauen",
          "Langfristige Folgen",
        ][memo(s, 1, "impact")] +
        "."
      : "") +
    '</p></div><div class="reason"><b>Kant · Regel und Würde</b><p>' +
    both[1] +
    "</p></div>" +
    (d === 2 && maxim(s) ? "<p>Deine Maxime · " + maxim(s) + "</p>" : "") +
    "<p>Gleiches Urteil, anderer Grund? Ehrlich warnen kann Leid vermeiden und zugleich Pflicht sein.</p>"
  );
}
export function departure(s: State) {
  const answer = memo(s, 4, "ride");
  return (
    "<small>Deine Schicht ist vorbei</small><h2>Würdest du einsteigen?</h2><p>Du sprichst jetzt für dich selbst.</p>" +
    ["Ja", "Nein", "Nur unter Bedingungen"]
      .map((v, i) =>
        btn("ride" + i, v, answer === i ? "wide dark" : "wide light"),
      )
      .join("") +
    (answer < 0 ? "" : btn("sheet", "Mein Urteil festhalten →")) +
    btn("reviews", "Beide Sichtweisen", "text") +
    btn("helpEthics", "Gründe üben", "text")
  );
}

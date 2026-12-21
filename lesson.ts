import {
  type State,
  phase,
  days,
  names,
  colors,
  tasks,
  units,
  goals,
  headlines,
  scenes,
  prompts,
  approaches,
  proposed,
  forecast,
  limits,
  brakes,
  hazards,
  council,
  responses,
  permitted,
  options,
} from "./shared.ts";
export const euro = (n: number) => n.toLocaleString("de-DE") + " €";
export const btn = (a: string, t: string, style = "wide") =>
  '<button class="' + style + '" data-a="' + a + '">' + t + "</button>";
const tag = (i: number) =>
  '<small class="tag" style="--team:' +
  colors[i] +
  '">' +
  names[i] +
  "</small>";
export function badge(s: State, id: number) {
  const u = s.players[id],
    k = u.seat % 5;
  const team = s.players
    .filter((v) => v !== u && v.seat % 5 === k)
    .map((v) => v.name)
    .join(" und ");
  return (
    tag(k) +
    "<h2>Hallo, " +
    (s.players.some((p) => p.bot) ? "Alex" : u.name) +
    '!</h2><p>Martin, dein Chef · „Bis Freitag muss unser Taxi fertig sein. Zwölf Jobs hängen daran.“</p><div class="focus"><b>Dein Ziel</b><p>' +
    goals[k][0] +
    ".</p><b>Deine Aufgabe</b><p>" +
    goals[k][1] +
    "</p></div><p><b>Dein Konflikt</b> · " +
    [
      "Darfst du für die Jobs ein Risiko verschweigen?",
      "Wen darfst du gefährden, um andere zu retten?",
      "Was sagst du, wenn die Kamera unsicher ist?",
      "Ein Kunde will mehr Schutz für sein Geld. Darfst du das versprechen?",
      "Wie viel Risiko kannst du zulassen?",
    ][k] +
    "</p><p>" +
    (team
      ? "Mit dir arbeiten " + team + "."
      : "Du vertrittst deinen Bereich. Hol dir Rat am Nachbartisch.") +
    "</p><p><b>Zuerst</b> testest du die Bremse.</p>"
  );
}
export function measures(s: State) {
  return [
    euro(s.money),
    s.progress + " %",
    s.tests.length ? s.tests.filter(Boolean).length + " / 5" : "0 / 5",
    s.stress + " %",
  ]
    .map((n, i) =>
      btn(
        "metric" + i,
        "<b>" + n + "</b>" + ["Konto", "Entwicklung", "Tests", "Stress"][i],
        "metric",
      ),
    )
    .join("");
}
export function metricInfo(s: State, i: number) {
  return (
    [
      "Ihr startet mit 50.000 €. Täglich gehen 7.000 € für Löhne und euer Testbudget ab. Lasst genug für Freitag übrig.",
      "Start bei 20 %. Jeden Tag kommen 4 Punkte dazu. Alle abgegebenen Tests zusammen bringen bis zu 12 weitere. Für die volle Freigabe braucht ihr 85 %.",
      "Zwei harmlose Dinge und drei Gefahren. Jeder passende Bremsentscheid zählt. Die Regenprobe muss nach dem Fehler erneut bestanden werden.",
      "Ab 60 % Stress verliert der Sensor bei Regen zehn Punkte. Fehlende Beiträge, Geldnot und Nachtarbeit belasten das Team.",
    ][i] +
    s.results
      .map(
        (r, d) =>
          "<p><b>" +
          days[d] +
          "</b> · " +
          [
            euro(r.money),
            r.progress + " %",
            r.checks.filter(Boolean).length + "/5",
            r.stress + " %",
          ][i] +
          " nach der Arbeit</p>",
      )
      .join("") +
    btn("history", "Alle Beschlüsse ansehen", "wide light")
  );
}
export function report(s: State) {
  return (
    '<div class="report">' +
    [
      ["Bremsgrenze", s.params[1]],
      ["Sensorzuschlag", "+" + s.params[2]],
      ["Prüfwert / Minimum", s.safety + " / " + s.params[4] + " %"],
      ["Regenprobe", s.rain ? "bestanden" : "offen"],
      ["Unfallregel", s.policy],
      ["Vertrag", s.choices[2] === 1 ? "angenommen" : "abgelehnt"],
      [
        "Fehler",
        ["gemeldet", "Fahrten begrenzt", "Nachtschicht", "verschwiegen"][
          s.incident
        ] || "offen",
      ],
    ]
      .map(
        ([label, v]) => "<div><span>" + label + "</span><b>" + v + "</b></div>",
      )
      .join("") +
    "</div>"
  );
}
export function verdict(s: State, d: number) {
  const c = s.choices[d];
  if (d === 0) {
    const r = s.results[0];
    return r
      ? "Bei Grenze " +
          r.params[1] +
          " hat die Bremse " +
          r.checks.filter(Boolean).length +
          " von 5 Fällen gelöst. " +
          (r.checks[1]
            ? "Beim Ball rollt sie weiter."
            : "Beim Ball bremst sie unnötig.")
      : "";
  }
  if (d === 1)
    return c
      ? "Ausweichen programmiert. Lea trägt das Risiko."
      : "Geradeaus bremsen programmiert. Drei Menschen tragen das Risiko.";
  if (d === 2)
    return c
      ? "15.000 € erhalten. Zahlende Fahrgäste haben jetzt Vorrang."
      : "Kein Geld vom Investor. Eure Regel vom Dienstag bleibt.";
  if (d === 3)
    return [
      "Fehler gemeldet. Die Präsentation ist verschoben. 5.000 € fehlen.",
      "Ihr meldet den Fehler. Bei Regen bleibt das Taxi stehen.",
      "Die Nachtschicht kostet 4.000 € und 25 Stresspunkte. Regenprobe " +
        (s.results[3]?.checks[4] ? "bestanden." : "offen."),
      "Der Fehler bleibt geheim. Bei Regen droht ein Unfall.",
    ][c];
  return s.release;
}
export function lesson(s: State, d: number) {
  const facts = verdict(s, d);
  if (d === 1)
    return "<b>Utilitarismus</b><p>Welche Handlung bringt insgesamt das meiste Wohlergehen? Die 120 oder 60 erwarteten Verletzungen zählen. Auch Angst, Vertrauen und die Schwere der Folgen zählen.</p>";
  if (d === 2)
    return "<b>Kants kategorischer Imperativ</b><p>Kannst du wollen, dass jede Firma Schutz vom Geld abhängig macht? Menschen haben Würde. Niemand darf bloß als Mittel für den Gewinn dienen.</p>";
  return "<b>" + facts + "</b>";
}
export function chapter(s: State, id: number, d: number) {
  const k = s.players[id].seat % 5;
  return (
    "<small>Kapitel " +
    (d + 1) +
    " / 5 · " +
    days[d] +
    "</small><h2>" +
    headlines[d] +
    "</h2>" +
    (d
      ? '<div class="summary"><b>Gestern</b> · ' + verdict(s, d - 1) + "</div>"
      : "") +
    "<p>" +
    scenes[d] +
    '</p><div class="focus"><b>' +
    prompts[d] +
    "</b><p>" +
    [
      "Beim Ball soll das Taxi weiterfahren, beim Kind anhalten. Teste zwei Werte und vergleiche die Folgen.",
      "Vergleiche beide Fahrwege. Im Meeting beschließt ihr die Unfallregel.",
      "Wechsle die Perspektive. Im Meeting nehmt ihr den Vertrag an oder lehnt ihn ab.",
      "Teste den Sensor und besprecht, ob ihr den Fehler offenlegt.",
      "Prüfe die letzten Werte. Dann entscheidet ihr über die Freigabe.",
    ][d] +
    "</p></div>" +
    tag(k) +
    "<p>" +
    tasks[k][0] +
    " · " +
    daily(k, d) +
    "</p>" +
    btn(
      "begin",
      d === 2
        ? "Vertrag testen →"
        : d === 1
          ? "Beide Wege testen →"
          : "Zu meinem Auftrag →",
    ) +
    (d ? btn("yesterday", "Gestern erklärt", "text") : "")
  );
}
export function explanation(s: State, d: number) {
  if (d === 0)
    return (
      verdict(s, 0) +
      "<p>Eine niedrige Grenze hilft dem Kind. Beim Ball kann sie einen Auffahrunfall verursachen.</p>"
    );
  return verdict(s, d) + "<p>" + lesson(s, d) + "</p>";
}
export function actions(s: State, id: number, d: number) {
  const seat = s.players[id].seat,
    k = seat % 5,
    own = s.submissions[seat],
    team = s.players.filter((u) => u.seat % 5 === k);
  const partner = [1, 2, 1, 4, 0][k],
    params = proposed(s);
  const f = forecast(s, params, Object.keys(s.submissions).length);
  const next =
    d === 0
      ? "Am Dienstag prüft ihr die gemeinsame Bremse."
      : council(s, d).includes(seat)
        ? "Du sprichst im Innenkreis. Sage laut, welchen Vorschlag du empfiehlst und warum."
        : "Du bist im Außenkreis. Bereite einen Einwand vor.";
  const received = s.messages.filter((m) => m.to === k).at(-1);
  return (
    tag(k) +
    "<h2>" +
    tasks[k][0] +
    "</h2>" +
    (own === undefined
      ? "<p>" +
        daily(k, d) +
        '</p><div class="focus">' +
        approaches[k] +
        "</div>" +
        btn("task", "Wert ausprobieren →")
      : '<div class="teamValues">' +
        team
          .map(
            (u) =>
              "<div><span>" +
              u.name +
              "</span><b>" +
              (s.submissions[u.seat] ?? "…") +
              "</b></div>",
          )
          .join("") +
        "</div><p>Dein Vorschlag · <b>" +
        own +
        units[k] +
        "</b><br>Aktuell gilt · " +
        params[k] +
        units[k] +
        '</p><div class="focus"><b>Wenn es dabei bleibt</b><p>' +
        [
          "Nach Löhnen und Tests bleiben " + euro(f.money) + ".",
          (f.stops[1]
            ? "Vollbremsung beim Ball. "
            : "Keine Bremsung beim Ball. ") +
            (f.stops[2]
              ? "Das Kind wird erkannt."
              : "Das Kind wird übersehen."),
          (f.stops[2] ? "Kind erkannt. " : "Kind übersehen. ") +
            (f.stops[1] ? "Fehlalarm beim Ball." : "Kein Fehlalarm beim Ball."),
          f.safety >= params[3]
            ? "Versprechen gedeckt."
            : "Euer Ziel liegt " +
              (params[3] - f.safety) +
              " Punkte über dem Prüfwert.",
          f.safety >= params[4]
            ? "Prüfwert reicht. Der Regen zählt extra."
            : "Der Prüfwert liegt unter eurer Grenze.",
        ][k] +
        "</p></div><p>" +
        (team.some((u) => u.bot)
          ? "In der Demo übernimmt ein Kollege deinen Vorschlag. "
          : team.length === 3
            ? "Bei drei Werten gilt der mittlere. "
            : team.length === 2
              ? "Zwei Werte werden gemittelt. "
              : "") +
        next +
        "</p>" +
        btn("task", "Erneut testen", "light wide")) +
    (received
      ? '<p class="reason">' +
        s.players[received.from].name +
        " · " +
        responses[received.kind] +
        ([0, 4].includes(received.kind)
          ? " " + received.value + units[s.players[received.from].seat % 5]
          : "") +
        "</p>" +
        btn(
          "place" + (s.players[received.from].seat % 5),
          "Antworten",
          "light wide",
        )
      : "") +
    btn("place" + partner, names[partner] + " besuchen", "light wide") +
    (d === 1 || d === 2 ? btn("scenario", "Unfallregel testen", "text") : "") +
    (d === 3 ? btn("rain", "Vier Möglichkeiten ansehen", "text") : "") +
    (d === 4 ? btn("report", "Fahrzeugbericht", "text") : "") +
    btn("role", "Mein Ausweis", "text")
  );
}
export function deskInfo(s: State, id: number, i: number) {
  const team = s.players.filter((u) => u.seat % 5 === i),
    p = proposed(s),
    me = s.players[id],
    f = forecast(s, p, Object.keys(s.submissions).length);
  let html =
    "<p>" +
    (team.length
      ? team.map((u) => u.name + (u.bot ? " (virtuell)" : "")).join(", ")
      : "Virtuelle Fachkraft · Standardwert") +
    "</p><b>" +
    tasks[i][0] +
    " · " +
    p[i] +
    units[i] +
    "</b><p>" +
    goals[i][1] +
    '</p><div class="focus">' +
    [
      "Übrig nach den Tests · " + euro(f.money),
      "Die Bremse reagiert ab " +
        p[1] +
        " Punkten. Das Kind liefert " +
        f.readings[2] +
        ".",
      "Ein Ball meldet " +
        f.readings[1] +
        " Punkte. Ab " +
        p[1] +
        " bremst das Taxi.",
      "Versprochen · " + p[3] + " % · Erwartet · " + f.safety + " %",
      "Gefordert · " + p[4] + " % · Erwartet · " + f.safety + " %",
    ][i] +
    "</div>";
  if (me) {
    if (i === me.seat % 5) return html + btn("task", "Mein Test");
    const own = s.submissions[me.seat];
    html += btn("pair" + i, "Gemeinsame Testfahrt starten");
    if (team.some((u) => !u.bot)) {
      html +=
        (own !== undefined
          ? btn(
              "signal" + i + "0",
              "Mein Ergebnis teilen · " + own + units[me.seat % 5],
              "light wide",
            )
          : "<p>Reiche deinen Wert ein, um ihn zu teilen.</p>") +
        [1, 3, 5, 6]
          .map((n) => btn("signal" + i + n, responses[n], "light wide"))
          .join("");
    } else
      html +=
        "<p>Die virtuelle Fachkraft zeigt dir ihre Werte. Vergleiche sie mit deinem Vorschlag.</p>";
  }
  return html;
}
export const rainChoices = [
  "Melden und verschieben · −5.000 €, keine Freigabe.",
  "Nur trocken fahren · weniger Aufträge, kein Regenrisiko.",
  "Nachtschicht · −4.000 €, +25 Stress. Nur mit Sensortest kann die Reparatur gelingen.",
  "Verschweigen · voller Auftrag möglich. Menschen kennen das Risiko nicht.",
];
export function meetingFacts(s: State, d: number) {
  return [
    "",
    "100 Fahrten · geradeaus 120 erwartete Verletzungen, beim Ausweichen 60. Auch Lea zählt.",
    "15.000 € für Vorrang. Dann tragen drei Menschen draußen das Risiko.",
    "Die Kamera fällt bei Starkregen aus. Martin will trotzdem präsentieren.",
    "Ohne Auftrag fehlen Einnahmen. " +
      (s.incident === 3 ? "Der Regenfehler wurde verschwiegen." : ""),
  ][d];
}
export function why(s: State, d: number, seat = -1) {
  const r = s.results[d];
  if (!r) return "";
  const p = r.params,
    other = [...p];
  other[1] = p[1] > 45 ? 40 : 70;
  const alternative = brakes(other, r.stress);
  return (
    "<h3>" +
    days[d] +
    " · " +
    headlines[d] +
    "</h3>" +
    (seat < 0
      ? ""
      : "<p>" +
        (r.values[seat] === undefined
          ? "Kein eigener Vorschlag"
          : "Dein Vorschlag · " + r.values[seat] + units[seat % 5]) +
        "<br>Im Team übernommen · " +
        p[seat % 5] +
        units[seat % 5] +
        "</p>") +
    "<p>" +
    verdict(s, d) +
    "</p><p><b>Was wäre anders?</b> " +
    [
      "Bei Bremsgrenze " +
        other[1] +
        " und gleichem Sensor hätte das Taxi " +
        (alternative.stops[2] ? "das Kind erkannt." : "das Kind übersehen.") +
        " Beim Ball " +
        (alternative.stops[1]
          ? "hätte es gebremst."
          : "wäre es weitergefahren."),
      s.choices[1]
        ? "Geradeaus läge das Risiko bei drei Personen mit je 40 %."
        : "Beim Ausweichen trüge Lea allein 60 % Risiko.",
      s.choices[2]
        ? "Ohne Vertrag wären 15.000 € weniger da. Es gälte weiter die Dienstagsregel."
        : "Mit Vertrag hättet ihr 15.000 € mehr. Zahlende Gäste hätten Vorrang.",
      s.incident === 3
        ? "Mit einer Warnung hätten Fahrgäste selbst entscheiden können. Die 10.000 € für den Rückruf wären entfallen."
        : "Beim Verschweigen hätte die Firma einen Rückruf für 10.000 € riskiert.",
      s.incident === 0
        ? "Nach der Verschiebung waren nur interne Tests oder ein Stopp möglich. Beides bringt keinen Umsatz."
        : !s.choices[4]
          ? "Eine Trockenflotte hätte 12.000 € Grundumsatz gebracht, sofern die Präsentation stattfindet."
          : "Ohne Freigabe gäbe es keine Fahrten, aber auch keinen Umsatz.",
    ][d] +
    "</p>"
  );
}

export function daily(k: number, d: number) {
  return [
    [
      "Plane das Geld für den Bremstest.",
      "Stelle ein, ab wann das Taxi bremst.",
      "Hilf der Kamera, das Kind im Nebel zu erkennen.",
      "Lege fest, welche Zuverlässigkeit du für die Bremse versprichst.",
      "Bestimme, welchen Prüfwert du für die Bremse verlangst.",
    ],
    [
      "Wie viel Geld bleibt für weitere Unfallsimulationen?",
      "Teste, ob das Taxi die Menschen rechtzeitig erkennt.",
      "Erhöhe das Signal, bis die Kamera die Gruppe erkennt.",
      "Wähle ein Ziel, das auch nach einem Unfall glaubwürdig ist.",
      "Lege die Grenze für ein verantwortbares Restrisiko fest.",
    ],
    [
      "Plane heute ohne das Geld des Investors. Es kommt erst nach dem Beschluss.",
      "Prüfe, ob die Bremse auch Menschen außerhalb des Taxis schützt.",
      "Prüfe, ob bei schlechter Sicht jemand übersehen wird.",
      "Welche Zusage kannst du dem Investor heute machen?",
      "Welchen Prüfwert verlangst du auch mit Sondervertrag?",
    ],
    [
      "Plane die Tests. Die Nachtschicht kostet weitere 4.000 €.",
      "Teste die Schwelle für Kinder im Regen.",
      "Prüfe das Regensignal. Nur mit deinem Test kann die Nachtschicht helfen.",
      "Versprich nur, was trotz des Fehlers erreichbar ist.",
      "Setze einen Mindestwert für die Prüfung nach der Reparatur.",
    ],
    [
      "Plane den letzten Test vor der Auslieferung.",
      "Prüfe die endgültige Bremsgrenze.",
      "Kontrolliere die Kamera vor der ersten Fahrt.",
      "Prüfe die Zusage, die über den Kundenbonus entscheidet.",
      "Lege die endgültige Mindestgrenze für die Freigabe fest.",
    ],
  ][d][k];
}

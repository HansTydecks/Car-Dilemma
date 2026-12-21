import {
  phase,
  type State,
  council,
  roleOf,
  rotation,
  job,
  names,
  titles,
  days,
  observe,
} from "./shared.ts";
export function guidance(
  s: State & { voted: number[] },
  id: number,
  seconds: number,
) {
  const p = phase(s.index),
    d = p.day,
    me = s.players[id],
    seat = me?.seat,
    k = seat % 5,
    circle = council(s, d),
    order = circle.indexOf(seat),
    inner = order >= 0;
  const next = phase(s.index + 1);
  const up =
    s.index < 0
      ? "Montag · Arbeitsbeginn"
      : p.type === "Abschluss"
        ? ""
        : next.day !== d
          ? days[next.day] + " · " + titles[next.day]
          : next.type === "Versammlung"
            ? "Alle wechseln zur Fishbowl"
            : next.type;
  const cue = (heading: string, detail: string, urgent = false) =>
    `<section class="cue ${urgent ? "now" : ""}" role="status"><small>${urgent ? "JETZT BIST DU DRAN" : "JETZT"}</small><b>${heading}</b><div>${detail}</div>${up ? '<div class="next">Danach · ' + up + "</div>" : ""}</section>`;
  if (p.type === "Einführung")
    return cue(
      "Lies deinen Ausweis",
      "Erkläre deinem Team, was du schützen willst.",
    );
  if (p.type === "Lobby")
    return me
      ? cue(
          "Finde deine Figur",
          "Deine Figur hat einen gelben Ring. Klicke auf den Boden zum Laufen. Die Lehrkraft startet.",
        )
      : cue(
          "Zeige den QR-Code",
          "Starte, sobald mindestens zwei Personen da sind.",
        );
  if (p.type === "Drei Monate später")
    return cue(
      "Lest die Nachrichten",
      "Findet eine Folge eurer Entscheidung. Welche Abstimmung hat dazu beigetragen?",
    );
  if (p.type === "Reflexion")
    return cue(
      "Fülle dein Blatt aus",
      "Vergleiche die Folgen für alle mit der Frage, ob eure Regel für alle gelten sollte.",
    );
  if (p.type === "Abschluss")
    return cue(
      "Sichert eure Antworten",
      "Druckt das Blatt aus oder speichert es als PDF. Tauscht eure Urteile aus.",
    );
  if (p.type === "Arbeit") {
    if (!me)
      return cue(
        "Begleite die Teams",
        "Jede Person testet einen Wert. Häkchen zeigen, wer schon eingereicht hat.",
      );
    const role = roleOf(s, seat, d);
    const done = s.submissions[seat] !== undefined;
    const peers = s.players.filter((u) => u.seat % 5 === k && u.seat !== seat);
    const rep = s.players.find(
      (u) => u.seat % 5 === k && circle.includes(u.seat),
    );
    const nextStep =
      rotation[d] < 0
        ? "Besprecht, wer das Risiko trägt."
        : role === 2
          ? "Du sprichst gleich für euer Team. Bereite einen Satz vor."
          : rep
            ? rep.name + " spricht für euch. Gib eine Empfehlung mit Grund."
            : "Bereite einen Einwand vor.";
    if (done)
      return cue(
        "Eingereicht · " + s.submissions[seat],
        (s.players.some((u) => u.bot)
          ? "Vergleiche deinen Wert mit den Bots. "
          : !peers.length
            ? "Erkläre deinen Wert. "
            : "Vergleiche mit " +
              peers.map((u) => u.name).join(" und ") +
              ". ") + nextStep,
      );
    return cue(
      ["Teste deinen Vorschlag", "Prüfe einen Grenzfall", "Teste und begründe"][
        role
      ],
      [
        "Wähle mit dem Regler einen Wert. Starte den Test und reiche ihn ein.",
        "Teste einen besonders hohen oder niedrigen Wert und reiche ihn ein.",
        "Frag dein Team nach einem Wert. Teste ihn und reiche ihn ein.",
      ][role],
    );
  }
  const turn = Math.min(
    circle.length - 1,
    Math.max(0, Math.floor(seconds / 15)),
  );
  const speaker = s.players.find((u) => u.seat === circle[turn]);
  const prompt = [
    "",
    "„Für alle zusammen wäre es besser, wenn …“",
    "„Ich könnte diese Regel für alle wollen, weil …“",
    "",
    "„Wir empfehlen …, weil …“",
  ][d];
  if (p.type === "Versammlung")
    return cue(
      "Die Plätze sind verteilt",
      !me
        ? "Erkläre die Rollen. Nur die Mitglieder des Innenkreises stimmen ab."
        : inner
          ? "Du bist an Stelle " +
            (order + 1) +
            " dran. Bereite 15 Sekunden Redezeit vor. " +
            prompt
          : "Höre auf Lücken in den Argumenten. Du kannst einen Einwand senden oder den Gastplatz anfragen.",
    );
  if (p.type === "Positionen") {
    const mine = inner && order === turn;
    return cue(
      mine
        ? "Sprich jetzt laut"
        : speaker?.name + " spricht · " + names[speaker!.seat % 5],
      mine
        ? [
            "„Für die Löhne bleibt …“",
            "„Mit unserer Grenze bremst es bei …“",
            "„Die Kamera erkennt …“",
            "„Den Kunden können wir … versprechen.“",
            "„Ich gebe nur frei, wenn …“",
          ][k] +
            " " +
            prompt
        : !me
          ? "Jede Abteilung hat 15 Sekunden."
          : inner
            ? order > turn
              ? "Du sprichst an Stelle " + (order + 1) + ". " + prompt
              : "Höre zu und vergleiche die Vorschläge."
            : observe[(k + d) % 5],
      mine,
    );
  }
  if (p.type === "Diskussion") {
    const j = Math.floor(seconds / 20),
      guest = s.floorId >= 0 ? s.floorId : s.queue[j],
      mine = guest === id && id >= 0;
    if (s.floorId >= 0)
      return cue(
        mine ? "Du hast das Wort" : s.players[guest].name + " hat das Wort",
        mine
          ? "Sprich jetzt laut und begründe deine Position."
          : "Hört zu. Die Lehrkraft moderiert.",
        mine,
      );
    return cue(
      mine
        ? "Du hast den Gastplatz"
        : s.players[guest]
          ? s.players[guest].name + " hat das Wort"
          : "Offene Diskussion",
      mine
        ? "Sag deinen Einwand laut. Zum Beispiel „Was passiert, wenn …?“"
        : !me
          ? "Du kannst das Wort gezielt vergeben."
          : inner
            ? s.players.length === 2
              ? "Tauscht die Rollen. Was spricht für die andere Seite?"
              : "Antwortet auf einen Einwand. Was könnte eure Meinung ändern?"
            : s.queue.indexOf(id) > j
              ? "Du bist vorgemerkt. Halte deinen Einwand bereit."
              : "Höre zu und schicke einen Einwand.",
      mine,
    );
  }
  if (p.type === "Abstimmung") {
    const cast = s.voted.includes(seat);
    return cue(
      !me
        ? "Abstimmung läuft"
        : inner
          ? cast
            ? "Stimme gespeichert"
            : "Stimme jetzt ab"
          : "Beobachte die Abstimmung",
      !me
        ? "Die Stimmen sind verdeckt."
        : inner
          ? cast
            ? "Warte kurz auf das Ergebnis."
            : "Wähle zuerst eine Option, dann deinen Grund."
          : "Nur der Innenkreis stimmt ab. Wie hättest du entschieden?",
      inner && !cast,
    );
  }
  return cue("Beschluss der Runde", s.history.at(-1)?.text || "");
}

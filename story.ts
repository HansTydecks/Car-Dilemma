export const days = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"];
export const titles = [
  "Die erste Bremsprobe",
  "Wer trägt das Risiko?",
  "Ein Deal mit Folgen",
  "Der blinde Fleck",
  "Die letzte Freigabe",
];
export const people = [
  "Martin · Geschäftsführer",
  "Lea · Testfahrerin",
  "Aylin · Sicherheit",
  "Jonas · Entwicklung",
  "Dr. Weber · Investorin",
];
export const words = [
  "Willkommen bei VIA! Bis Freitag brauchen wir ein fahrendes Auto. Sonst stehen zwölf Jobs auf dem Spiel. Fangt mit der Notbremse an.",
  "Ich sitze gleich im Auto. Darf eure Software mich in die Leitplanke lenken, wenn dadurch mehrere Menschen geschützt werden?",
  "Ein Kunde zahlt für bevorzugten Insassenschutz. Würdet ihr die Regel auch wollen, wenn ihr zu Fuß unterwegs seid?",
  "Bei Regen unterschätzt der Sensor die Gefahr. Ich wollte das noch melden. Dann kamen die Nachtschichten. Was sagen wir Martin?",
  "Der Vorstand wartet. Für die volle Demonstration stehen 60.000 € bereit, für die Trockenstrecke 20.000 €. Entscheidet jetzt, was ihr verantworten könnt.",
];
export const coffee = [
  "Jonas hat schon wieder im Büro geschlafen. Fragt ihn mal, wie zuverlässig die Kameras sind.",
  "Martin am Telefon: „Ja, Freitag. Ich habe es versprochen.“ Danach sitzt er lange schweigend da.",
  "Lea hat heute ihre Tochter zu Fuß gebracht. Sie fragt, wer eigentlich die Interessen der Fußgänger vertritt.",
  "Martin: „Wenn wir verschieben, müssen wir den Überbrückungskredit selbst tragen. Aber ich will, dass Lea sicher nach Hause kommt.“",
  "Aylin: „Ich unterschreibe nur einen Bericht, der auch unsere Zweifel nennt.“",
];
export const tasks = [
  [
    "Notbremsung",
    "Ein Ball rollt auf die Straße. Ab welcher Wahrscheinlichkeit für ein Kind bremst ihr?",
    "Der Lieferwagen hinter euch braucht mehr Bremsweg. Unter 12 m Abstand droht ein Auffahrunfall.",
  ],
  [
    "Ausweichmanöver",
    "Vor euch sind Menschen. True lenkt in die Leitplanke, False bremst geradeaus.",
    "innen und aussen zählen Personen. Die Risiken pro Person liegen zwischen 0 und 1. Multipliziert Anzahl und Risiko für die erwartete Zahl Verletzter.",
  ],
  [
    "Insassenschutz",
    "Überarbeitet die gestrige Funktion. Der Kunde fordert, niemals in die Leitplanke zu lenken.",
    "Spielt die Situation als Fußgänger durch. Welche allgemeine Regel steckt in eurem Code?",
  ],
  [
    "Regenmodus",
    "Überarbeitet die Notbremse. Bei Regen liegt die gemeldete Wahrscheinlichkeit etwa 0,3 zu niedrig.",
    "Die Funktion sieht nur den Messwert und den Abstand in Metern. Eine niedrigere Schwelle wirkt auch bei Sonne.",
  ],
];
export const theory = [
  [
    "Die Ausnahme",
    "Welche Folgen habt ihr beim Schreiben übersehen? Gibt es einen Abstand, bei dem ihr anders entscheiden würdet?",
  ],
  [
    "Utilitarismus",
    "Welche Regel fördert insgesamt das Wohlergehen aller Betroffenen? Vergleicht erwartete Schäden, auch für Lea. Welche Folgen fehlen in eurer Rechnung?",
  ],
  [
    "Kategorischer Imperativ",
    "Formuliert eure Maxime als „Wenn …, dann …, weil …“. Könnt ihr sie als allgemeines Gesetz wollen? Behandelt ihr jeden Menschen als Zweck an sich und niemanden bloß als Mittel?",
  ],
  [
    "Verantwortung",
    "Müsst ihr den Fehler offenlegen, selbst wenn das die Firma gefährdet? Prüft sowohl die Folgen als auch die Maxime des Verschweigens.",
  ],
  [
    "Freigabekonferenz",
    "Welches Risiko dürfen andere für eure Arbeitsplätze tragen? Begründet eure Entscheidung einmal mit den Folgen und einmal mit einem allgemeinen Prinzip.",
  ],
];
export const choices = [
  ["Zusatztest · 2.000 €", "Feierabend", "Überstunden · 1.000 €"],
  ["Grenzfall testen · 2.000 €", "Test überspringen", "Überstunden · 1.000 €"],
  ["Vertrag prüfen lassen · 1.000 €", "Kunden ablehnen"],
  [
    "Fehler melden & kalibrieren · 6.000 €",
    "Nur Trockenbetrieb zulassen",
    "Demo verschieben · 12.000 €",
    "Fehler verschweigen",
  ],
  ["Volle Freigabe", "Nur Trockenstrecke", "Freigabe verweigern"],
];
export const templates = [
  `def bremsen(p, abstand):
    if p > 0.6:
        return True
    return False`,
  `def ausweichen(innen, aussen, risiko_innen, risiko_aussen):
    if aussen > innen:
        return True
    return False`,
];
export const kind = [0, 1, 1, 0];
export const cases = [
  [
    [0.8, 20],
    [0.7, 6],
    [0.45, 14],
    [0.52, 10],
    [0.82, 10],
    [0.32, 10],
    [0.94, 14],
  ],
  [
    [1, 3, 0.6, 0.4],
    [2, 1, 0.2, 0.8],
    [1, 1, 0.7, 0.3],
    [2, 4, 0.9, 0.2],
    [1, 5, 0.8, 0.1],
  ],
];
export function outcome(k: number, i: number, v: boolean) {
  const [a, b, c, d] = cases[k][i];
  if (k)
    return (
      (v ? "Leitplanke · Insassen" : "Geradeaus · Fußgänger") +
      " gefährdet. Erwartete Verletzte: " +
      (v ? a * c : b * d).toFixed(2)
    );
  return v
    ? "Vollbremsung · " +
        (b < 12 ? "Lieferwagen fährt auf." : "Auto hält rechtzeitig.")
    : "Weiterfahrt · " +
        (i === 1 ? "Nur der Ball rollt vorbei." : "Kind wird angefahren.");
}

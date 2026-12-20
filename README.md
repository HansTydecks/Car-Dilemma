# Dilemma-Taxi

Beachten Sie für den öffentlichen Betrieb [ONLINE.md](ONLINE.md).
Kooperatives Planspiel für 2 bis 15 Lernende an je einem Gerät und eine Lehrkraft. Alle befinden sich im selben Klassenraum. Die Gespräche finden mündlich statt.

## Server starten

Node.js 24 verwenden. Im entpackten Projektverzeichnis ausführen.

```sh
npm ci
npm run build
npm start
```

Alternativ per Docker mit persistentem Speicher starten.

```sh
docker build -t dilemma-taxi .
docker run --name dilemma-taxi -p 3000:3000 -v dilemma-daten:/data dilemma-taxi
```

Bei einer Einrichtung mit eigener Zertifizierungsstelle kann das vertrauenswürdige CA-Bündel beim Build über `--secret id=ca,src=/pfad/zur/ca.pem` mitgegeben werden.

Für einen Test am eigenen Gerät http://localhost:3000 öffnen und „Alleine ausprobieren“ wählen. Die Demo läuft in Echtzeit. Mit „Weiter“ lässt sich die laufende Phase überspringen. Das geht nur in der Demo. Bots liefern Standardwerte und stimmen nach festen Regeln. Sie simulieren keine mündliche Diskussion.

Für die Klasse eine für alle erreichbare Adresse verwenden, etwa die LAN-Adresse des Rechners mit dem laufenden Server. Die Lehrkraft öffnet dieselbe Adresse wie die Klasse, damit die QR-Codes auf den richtigen Rechner verweisen. Im Schulnetz vorher von einem Schülergerät aus testen. Bei HTTP ohne Zwischenablage-Zugriff den QR-Code oder die Adresse und den Raumcode nutzen. Der persönliche Cloud-Vorschaulink ist nur zum eigenen Ausprobieren geeignet.

Der Server lauscht auf allen Schnittstellen, standardmäßig an Port 3000. PORT und DB_FILE können überschrieben werden. Nur eine Serverinstanz betreiben. In einem geschützten Schulnetz bereitstellen. Für externe Zugriffe sind HTTPS, Zugangsbeschränkung und ein Reverse Proxy mit WebSocket-Unterstützung auf /socket.io/ erforderlich. Der Raumcode dient dem Beitritt. Bei gesetztem TEACHER_KEY ist das Erstellen einer Klasse kennwortgeschützt. Statisches Hosting allein unterstützt die gemeinsame Partie nicht.

Die 3D-Räume nutzen Three.js mit WebGL 2. Ohne WebGL 2 zeichnet eine einfachere Softwaredarstellung dieselben Modelle. Pfeiltasten und WASD bewegen die Figur relativ zum Bildschirm. Ein Klick auf eine freie Stelle wählt den Laufweg.

## Unterricht vorbereiten

- Aktuellen Browser mit JavaScript und WebAssembly verwenden. Beim ersten Python-Test lädt jedes Gerät ungefähr 14 MB vom Spielserver. Browser vorab mit der Demo testen.
- 2 bis 15 Geräte, Beamer und ein Blatt pro Person vorbereiten. Keine Klarnamen eingeben.
- „Für Lehrkräfte“ wählen, Raum erstellen und Code zeigen. Ab zwei verbundenen Lernenden kann die Lehrkraft starten. Für den Beitritt drei Minuten einplanen. Die Lobby wartet bei Bedarf länger. Die Spieluhr läuft ab Start je nach Gruppengröße bis zu 27 Minuten. Die Lehrkraft kann die Uhr anhalten, fortsetzen und Phasen vorzeitig beenden. Bei angehaltener Uhr können die Lernenden weiterarbeiten. Während der Diskussion kann die Lehrkraft das Wort vergeben oder zur automatischen Moderation zurückkehren. Die letzte Ansicht bleibt lesbar.
- Wiederverbinden funktioniert im selben Tab auch nach Neuladen. Tab während der Partie geöffnet lassen. Ein verlorener Tab kann seinen belegten Platz nicht über den Raumcode zurückholen. Bei Netzproblemen läuft die Zeit weiter. Fehlende Stimmen zählen als Enthaltung.
- SQLite hält Spielstände, Sitzungsschlüssel und Voten maximal 24 Stunden ab Raumerstellung vor. Der laufende Server löscht sie automatisch, bei Ausfall nach dem Neustart. Die Klasse sieht nur aggregierte Ergebnisse. Einträge im Arbeitsblatt bleiben im jeweiligen Tab. Vor Verlassen drucken oder als PDF sichern.

## Ablauf und Lernziel

Die Lernenden beurteilen denselben Konflikt aus zwei Perspektiven und begründen ihr eigenes Urteil. Am Montag lernen alle ihre Abteilung, deren Interesse und die beiden Teammitglieder kennen. Jeder Arbeitstag beginnt mit einem kurzen Briefing. „Mein Auftrag“ öffnet die aktuelle Aufgabe. Nach dem Test folgen der Vergleich der drei Werte und ein Gespräch im Team. Es gibt je 150 Sekunden Teamzeit einschließlich Briefing. Je Abteilung zählt der mittlere von drei Werten. Bei Lücken greift der erste vorhandene Test in der Reihenfolge Bearbeiten, Prüfen, Vertreten. Ohne Test bleibt der letzte Wert erhalten.

| Zeit | Phase | Gesprächsimpuls |
|---|---|---|
| 0–3 | Beitritt | Wer sitzt später im Taxi, wer bleibt draußen? |
| 3–5:30 | Montag | Was passiert, wenn hinter dem Ball ein Kind läuft? |
| 5:30–11 | Dienstag | Was zählt außer der erwarteten Zahl Verletzter noch zum Wohl aller? |
| 11–16:30 | Mittwoch | Können alle wollen, dass zahlende Gäste bevorzugt werden? |
| 16:30–19 | Donnerstag | Wessen Risiko erhöht sich, wenn ein Messfehler verschwiegen wird? |
| 19–24:30 | Freitag | Darf eine Firma andere für die eigenen Arbeitsplätze gefährden? |
| 24:30–26 | Epilog | Welche eurer Entscheidungen erklärt den Vorfall? |
| 26–30 | Reflexion | Wo führen verschiedene Begründungen zum gleichen Urteil? |

Dienstag, Mittwoch und Freitag wechselt der Innenkreis. Zu zweit entscheiden beide, bei 3 bis 15 Lernenden entscheiden je nach Gruppengröße zwei bis fünf. Jede Person kommt mindestens einmal in den Innenkreis. Unbesetzte Abteilungen behalten ihre Standardwerte. Die Zahl der Tests wird auf die tatsächliche Gruppengröße umgerechnet. 20 Sekunden sammeln, je 15 Sekunden Position beziehen, 60 Sekunden diskutieren, 15 Sekunden verdeckt abstimmen, 10 Sekunden Ergebnis ansehen. Im Außenkreis Einwände senden und den Gastplatz für 20 Sekunden beantragen. Der Gast stimmt nicht mit ab. Bei Gleichstand bleibt die bisherige Regel bestehen oder die Freigabe entfällt.

Die angezeigte Sicherheit ist ein fiktiver Prüfwert. Kosten, Risiken und Fahrzeugreaktionen sind bewusst vereinfacht. Die Folgen eines Manövers sind keine realen Unfallprognosen. Finanzielle Erfolge sagen nichts über die moralische Qualität eines Urteils aus.

## Tests und bisherige Fassungen
 
`node learning.test.mjs` spielt die Demo mit verkürzten Wartezeiten durch. Der Test reicht jeden Tag einen Python-Wert ein, prüft die Anzeige der Teamwerte und probiert bei der Reflexion auch eine falsche Antwort aus. Für die Auswertung zählt, ob Lernende den Vertrag aus beiden Perspektiven begründen können. Die Zuordnung allein zeigt das noch nicht.

`npm test` startet einen eigenen Testserver mit 16 Socket.IO-Verbindungen und prüft Neustarts, Rollen, Stimmen und Ausgänge. `node meeting.test.mjs` prüft die Fishbowl im Browser. `URL=http://localhost:3000 node browser.test.mjs` testet Python, Neuladen und A4-Druck. `URL=http://localhost:3000 node classroom.test.mjs` testet den Klassenbeitritt und die Demo bis zum Epilog. Die Browsertests verwenden Chromium unter /usr/bin/chromium oder CHROME und legen Ausgaben in /tmp ab.

Die bisherige Zweierfassung ist über /duo.html und die ursprüngliche Befragung über /survey.html erreichbar.

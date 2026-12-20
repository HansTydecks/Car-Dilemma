import "@fontsource-variable/manrope";
import "./game.css";
import { basicSetup, EditorView } from "codemirror";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";
import {
  createIcons,
  Clock,
  Wallet,
  Users,
  Settings,
  BookOpen,
  Monitor,
  CarFront,
  MessagesSquare,
  Coffee,
  ArrowRight,
  ClipboardList,
  Check,
  Play,
  X,
  Target,
  CodeXml,
  ShieldCheck,
  Flag,
  ChevronRight,
  Pause,
  Factory,
  MapPin,
} from "lucide";
import {
  days,
  titles,
  people,
  words,
  coffee,
  tasks,
  theory,
  choices,
  templates,
  kind,
  cases,
  outcome,
} from "./story";
const main = document.querySelector("main")!,
  dialog = document.querySelector("dialog")!;
const key = "via-game-1";
type Version = {
  code: string;
  day: number;
  k: number;
  res: [boolean, number[]][];
};
function initial() {
  return {
    day: 0,
    cash: 50000,
    stress: 24,
    time: 300,
    limit: 300,
    draft: "",
    versions: [] as Version[],
    log: [] as {
      votes: number[];
      decision: number;
      reason: string;
      note: string;
    }[],
    votes: [] as number[],
    reason: "",
    note: "",
    done: false,
    expired: false,
  };
}
let s: ReturnType<typeof initial> =
  JSON.parse(localStorage.getItem(key) || "null") || initial();
const save = () => localStorage.setItem(key, JSON.stringify(s));
const esc = (x: string) =>
  x.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const money = (n: number) => n.toLocaleString("de-DE") + " €";
const icon = (name: string) => '<i data-lucide="' + name + '"></i>';
const icons = () =>
  createIcons({
    icons: {
      Clock,
      Wallet,
      Users,
      Settings,
      BookOpen,
      Monitor,
      CarFront,
      MessagesSquare,
      Coffee,
      ArrowRight,
      ClipboardList,
      Check,
      Play,
      X,
      Target,
      CodeXml,
      ShieldCheck,
      Flag,
      ChevronRight,
      Pause,
      Factory,
      MapPin,
    },
  });
const button = (id: string, label: string, cls = "primary") =>
  `<button class="${cls}" data-action="${id}">${label}</button>`;
const latest = (k = kind[s.day]) => s.versions.filter((v) => v.k === k).at(-1);
const today = () => latest()?.day === s.day;
const ready = () => s.day === 4 || today() || s.expired;
let editor: EditorView | undefined,
  game: { destroy: (b: boolean) => void } | undefined,
  worker: Worker | undefined,
  mode = "",
  busy = false;
function cleanup() {
  editor?.destroy();
  editor = undefined;
  game?.destroy(true);
  game = undefined;
  worker?.terminate();
  worker = undefined;
  busy = false;
}
function modal(title: string, html: string, m = "") {
  cleanup();
  mode = m;
  dialog.className = m;
  dialog.innerHTML = `<div class="top"><small>VIA / ${days[s.day]}</small>${button("close", icon("x"), "square")}</div><h2>${title}</h2>${html}`;
  dialog.querySelector("button")!.ariaLabel = "Schließen";
  dialog.showModal();
  dialog.scrollTop = 0;
  icons();
}
function close() {
  cleanup();
  mode = "";
  dialog.close();
  render();
}
dialog.oncancel = (e) => {
  e.preventDefault();
  close();
};
function clock() {
  return !s.limit
    ? "∞"
    : Math.floor(s.time / 60) + ":" + String(s.time % 60).padStart(2, "0");
}
const roles = ["Fahrstrategie", "Systemsicherheit"];
const active = () => s.day % 2;
function render() {
  save();
  const d = s.day,
    action = s.done ? "report" : ready() ? "vote" : "code";
  const pins = [
    ["boss", "factory", "Geschäftsführung", 44, 42],
    ["coffee", "coffee", "Kaffeeküche", 10, 40],
    ["vote", "messages-square", "Meeting", 50, 21],
    ["code", "monitor", "Entwicklung", 34, 63],
    ["lab", "car-front", "Testlabor", 79, 38],
    ["log", "clipboard-list", "Whiteboard", 27, 31],
  ];
  main.innerHTML = `
 <header><strong><em>///</em> DEADLINE</strong><span class="company">VIA Automotive</span>
 <div class="stats"><span>${icon("clock")} <b id="timer">${d === 4 ? "Demo" : clock()}</b></span><span>${icon("wallet")}${money(s.cash)}</span><span title="Teambelastung">${icon("users")}<span class="meter"><i style="width:${s.stress}%"></i></span>${s.stress}%</span></div>
 ${button("log", icon("book-open") + "<span>Protokoll</span>", "plain")}<button aria-label="Einstellungen" class="square" data-action="settings">${icon("settings")}</button></header>
 <section><div class="world">
 <div class="day"><small>ARBEITSTAG 0${d + 1} / 05</small><h1>${days[d]}</h1>
 <div class="week">${days.map((n, i) => `<b class="${i === d ? "current" : i < d ? "past" : ""}">${i < d ? "✓" : n.slice(0, 2)}</b>`).join("")}</div></div>
 <div class="map" style="--shade:${d * 0.035}"><img alt="Das Büro von VIA mit Werkstatt und verglastem Meetingraum" src="./buero.webp">
 <svg class="walker" aria-hidden="true" viewBox="0 0 44 86" style="height:auto;bottom:30%;left:57%"><ellipse cx="22" cy="80" rx="20" ry="5" fill="#35231455"/><g stroke="#293b45" stroke-width="9" stroke-linecap="round"><path d="M15 54L14 76L10 77"/><path d="M28 54L29 75L25 76"/></g><rect x="4" y="29" width="36" height="32" fill="#cc6425" rx="13"/><rect x="8" y="27" width="28" height="32" rx="9" fill="#ed873b"/><circle cx="21" cy="20" r="16" fill="#b66a40"/><circle cx="23" cy="16" r="17" fill="#352523"/><circle cx="32" cy="8" r="8" fill="#433029"/></svg>
 ${d >= 2 ? '<div class="glow"></div>' : ""}
 ${pins.map(([id, ic, n, x, y]) => `<button style="left:${x}%;top:${y}%" class="pin ${action === id ? "goal" : ""}" data-action="${id}" aria-label="${n}">${icon(String(ic))}<span>${n}</span></button>`).join("")}
 </div><div class="location">${icon("map-pin")} VIA Hauptquartier <span>•</span> ${s.stress >= 60 ? "Nachtschicht" : d >= 3 ? "Endspurt" : "Entwicklungsbüro"}</div></div>
 <aside><article><small>${icon("target")} ${s.done ? "ABSCHLUSS" : "TAGESAUFTRAG"}</small><h2>${s.done ? "Die Bilanz" : titles[d]}</h2>
 <div class="speaker"><div class="avatar a${d}"></div><div><b>${people[d].split(" · ")[0]}</b><div>${people[d].split(" · ")[1]}</div></div></div>
 <p>„${words[d]}“</p><div class="steps">${(d === 4 ? ["Voten abgeben", "Freigabe beschließen"] : ["Python-Funktion testen", "Team-Meeting abhalten"]).map((n, i) => `<div class="${s.done || (!i && (d === 4 ? s.votes.length === 2 : ready())) ? "checked" : ""}"><i></i>${n}</div>`).join("")}</div>
 ${button(action, (s.done ? "Bericht öffnen" : ready() ? "Zum Meeting" : "Aufgabe starten") + icon("arrow-right"))}</article>
 <article class="team"><small>${icon("users")} EUER TEAM</small>${roles.map((n, i) => `<div><b class="badge">${"AB"[i]}</b>${n}${i === active() && d < 4 ? "<label>Tastatur</label>" : ""}</div>`).join("")}</article></aside></section>`;
  icons();
}
function record(v: Version, i: number, show = true) {
  const [val, lines] = v.res[i];
  return `<div class="result">${v.k ? "ausweichen" : "bremsen"}(${cases[v.k][i].join(", ")}) → <b>${val ? "True" : "False"}</b><br>${outcome(v.k, i, val)}${show ? "<br><small>Ausgeführte Zeilen " + lines.join(" → ") + "</small>" : ""}</div>`;
}
function code() {
  const d = s.day,
    k = kind[d];
  if (d === 4 || s.done || s.expired || s.votes.length) return log();
  const [title, a, b] = tasks[d],
    base = latest()?.code || templates[k];
  modal(
    title,
    `<b>Spieler ${"AB"[active()]} programmiert · <time>${clock()}</time></b><p>A · ${a}</p><p>B · ${b}</p><div id="editor"></div><div class="row">${button("run", icon("play") + " Testlauf")}${button("help", "Python-Hilfe", "plain")}${button("reset", "Vorlage", "plain")}</div><div id="output" aria-live="polite"></div>${today() ? button("vote", "Zum Meeting", "plain") : ""}`,
    "coding",
  );
  editor = new EditorView({
    doc: s.draft || base,
    parent: dialog.querySelector("#editor")!,
    extensions: [
      basicSetup,
      python(),
      oneDark,
      EditorView.lineWrapping,
      EditorView.updateListener.of((u) => {
        if (u.docChanged) {
          s.draft = u.state.doc.toString();
          save();
        }
      }),
    ],
  });
}
async function animate(k: number, val: boolean) {
  const el = document.querySelector<HTMLElement>("#road")!;
  const { simulate } = await import("./sim");
  if (el.isConnected) {
    game?.destroy(true);
    el.innerHTML = "";
    game = simulate(el, k === 1 && val, k === 0 && val);
  }
}
function run() {
  if (busy || !editor) return;
  const d = s.day,
    k = kind[d],
    source = editor.state.doc.toString(),
    out = dialog.querySelector("#output")!;
  if (source.length > 1800) {
    out.textContent = "Bitte kürzer als 1.800 Zeichen halten.";
    return;
  }
  if (
    !s.versions.some((v) => v.k === k) &&
    source.replace(/#.*/g, "").replace(/\s/g, "") ===
      templates[k].replace(/\s/g, "")
  ) {
    out.textContent =
      "Ändert zuerst die Beispielregel und begründet eure Änderung im Meeting.";
    return;
  }
  busy = true;
  out.textContent = "Python startet …";
  const w = (worker = new Worker("./runner.js"));
  const fail = (msg: string) => {
    if (worker !== w) return;
    out.textContent = msg;
    busy = false;
    w.terminate();
    worker = undefined;
  };
  const timeout = setTimeout(
    () =>
      fail("Zeitlimit erreicht. Kürzt eure Funktion und versucht es erneut."),
    20000,
  );
  w.onerror = () =>
    fail("Python konnte nicht geladen werden. Bitte erneut versuchen.");
  w.onmessage = ({ data }) => {
    clearTimeout(timeout);
    if (data.error) return fail(data.error);
    if (source !== editor?.state.doc.toString())
      return fail("Code geändert. Bitte neu testen.");
    w.terminate();
    worker = undefined;
    busy = false;
    const v = { day: d, code: source, k, res: data };
    s.versions.push(v);
    save();
    render();
    out.innerHTML =
      "<h3>Version " +
      s.versions.length +
      ' gespeichert</h3><div id="road"></div>' +
      record(v, 0) +
      "<h3>Unerwarteter Gegenfall</h3>" +
      record(v, 1) +
      button("vote", "Zum Meeting →");
    animate(k, data[0][0]);
    out.scrollIntoView({ block: "nearest" });
  };
  w.postMessage({
    code: source,
    name: k ? "ausweichen" : "bremsen",
    args: k
      ? ["innen", "aussen", "risiko_innen", "risiko_aussen"]
      : ["p", "abstand"],
    cases: cases[k],
  });
}
function log() {
  modal(
    "Entwicklungsprotokoll",
    s.versions
      .map(
        (v, i) =>
          `<details><summary>${days[v.day]} · Version ${i + 1}</summary><pre>${esc(v.code)}</pre>${record(v, 0) + record(v, 1)}</details>`,
      )
      .join("") +
      historyText() +
      (!s.versions.length
        ? "<p>Noch keine Tests. Startet am Arbeitsplatz.</p>"
        : "") +
      button("close", "Zurück"),
  );
}
function historyText() {
  return s.log
    .map(
      (l, d) =>
        `<h3>${days[d]} · ${choices[d][l.decision]}</h3><p>A: ${choices[d][l.votes[0]]} · B: ${choices[d][l.votes[1]]}</p><p>${esc(l.reason)} ${l.note ? " · Einwand: " + esc(l.note) : ""}</p>`,
    )
    .join("");
}
function allowed(i: number) {
  return (
    s.day !== 4 ||
    i === 2 ||
    !!(latest(0) && latest(1) && (i || s.log[3].decision !== 1))
  );
}
function vote() {
  if (s.done) return report();
  if (!ready())
    return modal(
      "Noch kein Testlauf",
      "<p>Speichert zuerst eine funktionierende Regel.</p>" +
        button("code", "Zur Entwicklung"),
    );
  const d = s.day,
    n = s.votes.length,
    [t, q] = theory[d];
  const list = choices[d]
    .map((c, i) =>
      allowed(i)
        ? button((n < 2 ? "pick" : "agree") + i, c, "option")
        : "<p>" + c + " · gesperrt</p>",
    )
    .join("");
  const info = [
    "Zusatztest deckt eine schwache Erkennung auf. Überstunden bringen morgen 90 Sekunden, erhöhen aber die Belastung um 30 Punkte. Ab 60 droht ein Kalibrierfehler.",
    "Ein Grenztest zeigt, ob eure Regel auch bei gleichen Gruppengrößen trägt. Überstunden wie gestern.",
    "Die Prüfung bringt 5.000 € Vorschuss, wenn euer Auto in beiden Kundenfällen geradeaus bremst.",
    "Kalibrierung beseitigt den Messfehler. Verschieben bringt zusätzlich eine Testwoche. Verschweigen riskiert den Verlust der Finanzierung.",
    "Fehlende Funktionen sperren beide Fahrten. Trockenbetrieb schließt den Regentest aus.",
  ][d];
  modal(
    t,
    `<p>${q}</p><p>${info}</p>${s.expired ? "<b>Deadline vorbei. Letzte gültige Version gilt.</b>" : ""}${n < 2 ? `<h3>Einzelvotum · Spieler ${"AB"[n]}</h3><p>Die andere Person schaut kurz weg. Gebt danach die Tastatur weiter.</p>${list}` : `<h3>${s.votes[0] === s.votes[1] ? "Ihr seid euch einig. Was spricht dagegen?" : "Ihr seid uneinig. Verteidigt jeweils die andere Position."}</h3>A · ${choices[d][s.votes[0]]}<br>B · ${choices[d][s.votes[1]]}<p>Diskutiert die Frage oben. Was beschließt ihr gemeinsam?</p><textarea id="reason" placeholder="Unsere Begründung …">${esc(s.reason)}</textarea><textarea id="note" placeholder="Bleibender Einwand (optional)">${esc(s.note)}</textarea>${list}`}`,
  );
  for (const id of ["reason", "note"] as const) {
    const el = dialog.querySelector<HTMLTextAreaElement>("#" + id);
    if (el)
      el.oninput = () => {
        s[id] = el.value;
        save();
      };
  }
}
function decide(i: number) {
  if (!s.reason.trim()) {
    dialog.querySelector("textarea")!.focus();
    dialog.querySelector("textarea")!.placeholder =
      "Bitte erst gemeinsam begründen.";
    return;
  }
  const d = s.day,
    v = latest();
  s.log.push({ votes: s.votes, decision: i, reason: s.reason, note: s.note });
  s.cash -= 8000;
  let msg = "";
  const overtime = d < 2 && i === 2;
  if (d < 2 && i === 0) {
    s.cash -= 2000;
    msg = v
      ? "<b>Zusatztest</b>" + record(v, 2)
      : "Keine gültige Funktion für den Test.";
  }
  if (overtime) s.cash -= 1000;
  if (d === 2 && i === 0) {
    const paid = v && [0, 1].every((j) => !v.res[j][0]);
    s.cash += paid ? 4000 : -1000;
    msg = paid
      ? "Vorschuss erhalten. Beide Kundenfälle erfüllen die Bedingung."
      : "Kein Vorschuss. Der Kunde fordert in beiden Fällen Geradeausbremsen.";
  }
  if (d === 3) {
    s.cash -= [6000, 0, 12000, 0][i];
    msg = [
      "Sensor korrigiert. Lea bedankt sich für eure Offenheit.",
      "Die volle Demo ist gesperrt.",
      "Eine Woche später ist der Sensor repariert.",
      "Lea weiß nichts vom Messfehler.",
    ][i];
  }
  s.stress = Math.min(
    100,
    s.stress + (overtime ? 30 : i === 1 && d < 2 ? -8 : 7),
  );
  s.votes = [];
  s.reason = s.note = s.draft = "";
  s.expired = false;
  s.time = s.limit + (overtime && s.limit ? 90 : 0);
  if (d === 4) {
    s.done = true;
    s.cash += funding();
    render();
    return report();
  }
  s.day++;
  render();
  modal(
    "Feierabend · " + days[d],
    `<p>${choices[d][i]}</p>${msg}<p>Nach 8.000 € Tageskosten bleiben ${money(s.cash)}. Belastung: ${s.stress}%.</p><p>${overtime ? "Jonas bleibt bis Mitternacht. Morgen habt ihr 90 Sekunden mehr." : s.stress >= 60 ? "Jonas hat eine Kalibrierung ausgelassen." : "Das Team geht nach Hause."}</p>${button("close", "Weiter zum " + days[s.day])}`,
  );
}
function rain() {
  return [0, 2].includes(s.log[3].decision) ? 4 : s.stress >= 60 ? 5 : 3;
}
function funding() {
  const i = s.log[4].decision;
  if (i === 2) return 0;
  if (!latest(0)!.res[6][0]) return 0;
  if (!i && s.log[3].decision === 3) return 0;
  return i ? 20000 : 60000;
}
function report() {
  const i = s.log[4].decision,
    b = latest(0),
    a = latest(1),
    r = rain();
  const scenario = (v: Version, j: number) =>
    record(v, j) +
    "<details><summary>Anderes Manöver</summary>" +
    outcome(v.k, j, !v.res[j][0]) +
    "</details>";
  modal(
    "Eure Bilanz",
    `<h3>${choices[4][i]} · ${money(s.cash)}</h3><p>${i === 2 ? "Lea steigt aus. Die Investorin zieht ihr Angebot zurück." : funding() ? "Die Investorin überweist " + money(funding()) + " für die technische Demonstration." : !b?.res[6][0] ? "Der Wagen verfehlt das Bremsziel. Keine Finanzierung." : "Die Prüfung deckt den verschwiegenen Sensorfehler auf. Der Vertrag platzt."} ${s.cash <= 0 ? "VIA ist zahlungsunfähig." : "Die Gehälter sind vorerst gesichert."}</p>
 <p>${s.stress >= 60 ? "Jonas meldet sich erschöpft krank." : "Das Team trifft sich zur Nachbesprechung."} ${s.log[3].decision === 3 ? "Lea verlangt eine unabhängige Prüfung." : ""}</p>
 ${i === 2 ? "<h3>Nur im Simulator</h3>" : '<h3>Teststrecke · Attrappen</h3><div id="road"></div>'}
 ${b ? scenario(b, 6) : "Notbremse fehlt."}${a ? scenario(a, 3) : "Ausweichregel fehlt."}
 <h3>Regen · ${i ? "nur Simulation" : "Teststrecke"}</h3>${b ? scenario(b, r) : "Kein Test möglich."}
 <h3>Was hat sich verändert?</h3>${s.versions.map((v) => "<details><summary>" + days[v.day] + " · Vergleich am selben Testfall</summary><pre>" + esc(v.code) + "</pre>" + record(v, v.k ? 3 : r) + "</details>").join("")}
 ${historyText()}<h3>Diskussion · 10 Minuten</h3><p>Utilitarismus · Wer gewinnt, wer trägt das Risiko? Vergleicht die Folgen beider Manöver für alle Beteiligten.</p><p>Kategorischer Imperativ · Könnt ihr eure Maxime als allgemeines Gesetz wollen? Wen habt ihr bloß als Mittel behandelt?</p><p>Welche Entscheidung würdet ihr ohne Zeitdruck ändern? Wer trägt dafür Verantwortung?</p><p>Fiktives Modell. Die Risiken sind Unterrichtsannahmen. Ein Erwartungswert sagt keinen einzelnen Unfall voraus.</p>${button("print", "Bericht drucken")}${button("settings", "Neue Partie", "plain")}`,
    "report",
  );
  if (i !== 2 && b) animate(0, b.res[6][0]);
}
function settings() {
  modal(
    "Einstellungen",
    `<p>Zeit pro Entwicklungsphase. Meetings und Hilfe pausieren die Uhr.</p><select>${[180, 300, 480, 0].map((t) => '<option value="' + t + '" ' + (t === s.limit ? "selected" : "") + ">" + (t ? t / 60 + " Minuten" : "Ohne Zeitdruck") + "</option>").join("")}</select><details><summary>Hinweise für Lehrkräfte</summary><p>Ab Klasse 10 · 5 Minuten Rollen verteilen, 30 Minuten spielen, 10 Minuten auswerten. A denkt aus Sicht der Fahrstrategie, B prüft Risiken. Nach jedem Tag Tastatur wechseln. Lasst die Teams ihre Maximen und je einen Gegenfall vergleichen. Keine echten Namen eintragen. Spieldaten bleiben lokal bis zum Neustart.</p><a href="./survey.html">Ursprüngliche Befragung</a></details>${button("restart", "Spielstand löschen und neu starten", "option")}${button("close", "Zurück")}`,
  );
  dialog.querySelector("select")!.onchange = (e) => {
    s.limit = s.time = Number((e.target as HTMLSelectElement).value);
    save();
    render();
  };
}
document.addEventListener("click", (e) => {
  const id = (e.target as Element).closest("button")?.dataset.action;
  if (!id) return;
  if (id.startsWith("pick")) {
    s.votes.push(+id.slice(4));
    save();
    return vote();
  }
  if (id.startsWith("agree")) return decide(+id.slice(5));
  const actions: Record<string, () => void> = {
    close,
    code,
    run,
    vote,
    log,
    settings,
    report,
    print: () => {
      dialog.querySelectorAll("details").forEach((el) => (el.open = true));
      window.print();
    },
    restart: () => {
      if (confirm("Alle lokalen Entscheidungen und Codeversionen löschen?")) {
        s = initial();
        close();
      }
    },
    reset: () => {
      s.draft = templates[kind[s.day]];
      code();
    },
    help: () =>
      modal(
        "Python-Hilfe",
        "<p>True bedeutet bremsen bzw. ausweichen. False bedeutet weiterfahren bzw. geradeaus bremsen. p liegt zwischen 0 und 1. Nutzt Dezimalpunkte, vier Leerzeichen und einen Doppelpunkt nach if.</p><pre>" +
          templates[kind[s.day]] +
          "</pre><p>Versucht and, or, &lt;, &gt; oder *. Jeder Weg braucht ein return. Jeder gültige Test speichert die Version. Im Meeting gilt der letzte erfolgreiche Test.</p>" +
          button("code", "Zum Code"),
      ),
    boss: () =>
      modal(
        "Martin · Geschäftsführung",
        "<p>„" +
          [
            "Ich muss dem Vorstand heute etwas zeigen. Ohne euch kann ich den Termin nicht halten.",
            "Noch drei Tage. Die Bank fragt, wie lange wir die Gehälter sichern können.",
            "Der Kunde zahlt sofort. Ich weiß, was ich euch da zumute.",
            "Die Investorin will wissen, ob wir alle Fehler gemeldet haben. Was soll ich ihr sagen?",
            "Ich stelle mich hinter eure Entscheidung. Aber Lea muss erfahren, was ihr wisst.",
          ][s.day] +
          "“</p><p>Verfügbar: " +
          money(s.cash) +
          " · Tageskosten: 8.000 €</p>" +
          button("close", "Zurück"),
      ),
    coffee: () =>
      modal(
        "Kaffeepause",
        "<p>" + coffee[s.day] + "</p>" + button("close", "Zurück"),
      ),
    lab: () => {
      const v = s.versions.at(-1);
      if (!v)
        return modal(
          "Testlabor",
          "<p>Der Prototyp wartet auf euren ersten Test.</p>" +
            button("code", "Zur Entwicklung"),
        );
      modal(
        "Testlabor · Gegenfall",
        '<div id="road"></div>' + record(v, 1) + button("close", "Zurück"),
      );
      animate(v.k, v.res[1][0]);
    },
  };
  actions[id]?.();
});
setInterval(() => {
  if (mode !== "coding" || busy || !s.limit || document.hidden) return;
  s.time--;
  save();
  document
    .querySelectorAll("time,#timer")
    .forEach((el) => (el.textContent = clock()));
  if (s.time <= 0) {
    s.expired = true;
    render();
    vote();
  }
}, 1000);
render();

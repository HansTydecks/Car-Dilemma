import { guidance } from "./guidance.ts";
import "@fontsource-variable/manrope";
import "@fontsource-variable/baloo-2";
import "./taxi.css";
import { io } from "socket.io-client";
import QRCode from "qrcode";
import {
  createIcons,
  UsersRound,
  Timer,
  GraduationCap,
  ArrowRight,
  Play,
  BookOpen,
  Volume2,
  VolumeX,
  Printer,
  ArrowLeft,
  Plus,
  Minus,
  MessageCircle,
  CarTaxiFront,
  MapPin,
  Copy,
  X,
  Check,
  Radio,
  LogOut,
  Info,
} from "lucide";
import {
  headlines,
  interests,
  questions,
  scenes,
  missions,
  limits,
  observe,
  phase,
  type State,
  days,
  colors,
  names,
  tasks,
  lines,
  objections,
  jobs,
  council,
  duration,
  roleOf,
  teamValue,
  places,
  titles,
  test,
  options,
  stories,
  perspectives,
  bounds,
  rotation,
} from "./shared.ts";
const main = document.querySelector("main")!,
  dialog = document.querySelector("dialog")!;
const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
const icon = (name: string) => '<i data-lucide="' + name + '"></i>';
const icons = () =>
  createIcons({
    icons: {
      UsersRound,
      Timer,
      GraduationCap,
      ArrowRight,
      Play,
      BookOpen,
      Volume2,
      VolumeX,
      Printer,
      ArrowLeft,
      Plus,
      Minus,
      MessageCircle,
      CarTaxiFront,
      MapPin,
      Copy,
      X,
      Check,
      Radio,
      LogOut,
      Info,
    },
  });
const btn = (a: string, t: string, style = "") =>
  '<button class="' + style + '" data-a="' + a + '">' + t + "</button>";
const logo =
  '<div class="logo"><i>' + icon("car-taxi-front") + "</i>Dilemma-Taxi</div>";
const socket = io({ autoConnect: false });
let s: State & { voted: number[]; now: number },
  id = -2,
  offset = 0,
  world: ReturnType<typeof import("./world").office> | undefined,
  prev = -10,
  worker: Worker | undefined,
  editor: any,
  muted = true,
  audio: AudioContext | undefined,
  qr = "",
  slot = "",
  selected = 0;
const link = () => location.origin + "/?raum=" + s.code;
const key = "taxi-room-v1";
const looks = [
  "#613825",
  "#e69828",
  "#243547",
  "#8e4937",
  "#d8b558",
  "#59385c",
];
const code =
  new URLSearchParams(location.search).get("raum")?.match(/^\d{6}$/)?.[0] || "";
function home() {
  main.innerHTML = `<header>${logo}<nav>${btn("info", icon("book-open") + " Spielanleitung", "light")}${btn("teacher", icon("graduation-cap") + " Für Lehrkräfte", "dark")}</nav></header>
 <section class="hero"><div class="intro"><small><b class="checks"></b> DAS ETHIK-PLANSPIEL</small>
 <h1>Dilemma<span>-</span>Taxi</h1>
 <p>Ihr baut ein selbstfahrendes Taxi. In fünf Tagen entscheidet ihr, ob es auf die Straße darf.</p>
 <div class="facts">${icon("users-round")} 2–15 Spielende <i></i>${icon("timer")} 30 Minuten</div>
 <form id="room"><label for="code">Raumcode</label><div class="join"><input id="code" value="${code}" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required><button>Beitreten ${icon("arrow-right")}</button></div></form>
 ${btn("demo", icon("play") + " Alleine ausprobieren", "text")}</div>
 <div class="art"><img src="./prototyp.svg" alt="Prototyp des autonomen Taxis"></div></section>
 <footer><span><b class="checks"></b> VIA AUTOMOTIVE</span><a href="./duo.html">Zweiermodus</a><a href="./survey.html">Befragung</a></footer>`;
  icons();
  $("#room").onsubmit = (e) => {
    e.preventDefault();
    join();
  };
  if (code) join();
}
function sound(freq = 600) {
  if (muted || !audio) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.value = freq;
  osc.connect(gain);
  gain.connect(audio.destination);
  gain.gain.setValueAtTime(0.055, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22);
  osc.start();
  osc.stop(audio.currentTime + 0.23);
}
function message(text: string) {
  $("#toast")?.remove();
  const el = document.createElement("div");
  el.id = "toast";
  el.textContent = text;
  (dialog.open ? dialog : document.body).append(el);
  setTimeout(() => el.remove(), 3500);
}
function close() {
  worker?.terminate();
  worker = undefined;
  editor?.destroy();
  editor = undefined;
  dialog.close();
  dialog.innerHTML = "";
}
dialog.oncancel = (e) => {
  e.preventDefault();
  close();
};
function modal(title: string, html: string) {
  close();
  dialog.innerHTML =
    btn("close", icon("x"), "close light") + "<h2>" + title + "</h2>" + html;
  dialog.showModal();
  dialog.scrollTop = 0;
  icons();
}
function join() {
  modal(
    "Dein Mitarbeiterausweis",
    `<form id="join"><label for="nickname">Spitzname · keine echten Namen</label><input id="nickname" maxlength="14" required placeholder="z. B. Pixel"><p>Wähle deine Figur</p><div class="looks">${looks.map((c, i) => btn("look" + i, '<i style="--hair:' + c + '"></i>', selected === i ? "chosen" : "light")).join("")}</div><button class="wide">Ins Büro ${icon("arrow-right")}</button></form>`,
  );
  $("#join").onsubmit = (e) => {
    e.preventDefault();
    enter({
      mode: "join",
      code: ($("#code") as HTMLInputElement).value,
      look: selected,
      name: ($("#nickname") as HTMLInputElement).value,
    });
  };
}
let session: any;
function enter(data: any) {
  session = data;
  if (!socket.connected) socket.connect();
  else login();
}
function login() {
  socket.timeout(7000).emit("enter", session, (err: any, res: any) => {
    if (res?.locked) {
      session = { mode: "create" };
      modal(
        "Zugang für Lehrkräfte",
        '<form id="teacherLogin"><label for="teacherKey">Zugangskennwort der Lehrkraft</label><input id="teacherKey" type="password" autocomplete="current-password" required><p>Die Klasse bekommt nur den sechsstelligen Raumcode.</p><button class="wide">Raum erstellen →</button></form>',
      );
      $("#teacherLogin").onsubmit = (e) => {
        e.preventDefault();
        const field = $("#teacherKey") as HTMLInputElement;
        enter({ mode: "create", teacherKey: field.value });
        field.value = "";
      };
      $("#teacherKey").focus();
      if (res.error) message(res.error);
      return;
    }
    if (err || res.error) {
      if (session.mode === "resume" && res?.error) {
        close();
        sessionStorage.removeItem(key);
        home();
        modal(
          "Raum nicht mehr verfügbar",
          "<p>Die Sitzung ist abgelaufen oder der Server wurde neu gestartet. Die Lehrkraft erstellt einen neuen Raum und teilt den neuen Code.</p>" +
            btn("close", "Zur Startseite", "wide"),
        );
        return;
      }
      message(res?.error || "Keine Verbindung. Bitte erneut versuchen.");
      return;
    }
    id = res.id;
    session = { mode: "resume", token: res.token, code: res.code };
    sessionStorage.setItem(key, JSON.stringify(session));
    close();
    history.replaceState(null, "", "/");
  });
}
socket.on("connect", login);
socket.on("disconnect", () =>
  message("Verbindung unterbrochen. Versuche erneut zu verbinden …"),
);
socket.on("expired", leave);
function leave() {
  sessionStorage.removeItem(key);
  for (let i = 0; i < 5; i++) sessionStorage.removeItem(s.code + "q" + i);
  location.href = "/";
}
socket.on("reindex", (n) => {
  id = n;
});
socket.on("positions", (ps) =>
  ps.forEach(([x, y]: number[], i: number) => {
    if (s.players[i]) Object.assign(s.players[i], { x, y });
  }),
);
socket.on("bubble", (i, m) => {
  world?.bubble(i, m);
  message(s.players[i].name + " · " + m);
});
socket.on("state", (state) => {
  s = state;
  offset = s.now - Date.now();
  if (prev !== s.index) {
    close();
    slot = "";
    sound(820);
    prev = s.index;
    document.querySelector("aside")?.scrollTo(0, 0);
  }
  if (!$("#office")) {
    main.innerHTML = `<header>${logo}<div id="status"></div><nav>${btn("sound", icon("volume-x"), "light")}${btn("info", icon("info"), "light")}${btn("leave", icon("log-out"), "light")}</nav></header>
 <section class="game"><div class="board"><div id="metrics"></div><div id="office"></div><div id="tools">${btn("minus", icon("minus"), "light")}${btn("plus", icon("plus"), "light")}${btn("map", icon("map-pin") + " Orte", "light")}${id >= 0 ? btn("talk", icon("message-circle") + " Teamruf", "light") : ""}${btn("history", icon("book-open") + " Protokoll", "light")}</div></div><aside></aside></section>`;
    import("./world").then((m) => {
      world = m.office(
        $("#office"),
        () => s,
        () => id,
        (v) => socket.emit("action", "move", v),
        visit,
        (i) => {
          if (
            phase(s.index).type === "Arbeit" &&
            s.players[id]?.seat % 5 === i &&
            sessionStorage.getItem(
              "brief-" + s.code + "-" + phase(s.index).day,
            ) === "1" &&
            !dialog.open
          )
            task();
        },
        elapsed,
      );
    });
  }
  render();
});
function elapsed() {
  return (
    duration(s) -
    ((s.end - (s.pausedAt || Date.now() + offset)) * s.speed) / 1000
  );
}
function clock() {
  if (!s || !$("#clock")) return;
  const p = phase(s.index),
    n = Math.max(0, Math.ceil(duration(s) - elapsed()));
  $("#clock").textContent = !socket.connected
    ? "Offline"
    : s.pausedAt
      ? "Pausiert"
      : !s.end
        ? ""
        : Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
  const turn =
    p.type === "Positionen"
      ? Math.floor(elapsed() / 15)
      : p.type === "Diskussion"
        ? Math.floor(elapsed() / 20)
        : -1;
  if ($("#timeLeft")) $("#timeLeft").textContent = $("#clock").textContent;
  $("#clock").classList.toggle("late", n > 0 && n <= 20);
  if ($("#guestTime"))
    $("#guestTime").textContent =
      Math.ceil(20 - (elapsed() % 20)) + " Sekunden bis zum Wechsel";
  if ($("#speech"))
    $("#speech").textContent =
      Math.ceil(15 - (elapsed() % 15)) +
      (Math.ceil(15 - (elapsed() % 15)) === 1 ? " Sekunde" : " Sekunden");
  if (slot !== String(turn)) {
    slot = String(turn);
    if (turn >= 0) {
      sound(485);
      panel();
      $("aside").scrollTop = 0;
    }
  }
}
setInterval(clock, 250);
function render() {
  const p = phase(s.index);
  const demo = s.players.some((u) => u.bot);
  $("#status").innerHTML =
    `<b>${demo ? "Demo" : "Raum " + s.code}</b> · ${s.index < 0 ? "Lobby" : days[p.day] + " / " + (p.type === "Arbeit" ? "Teamzeit" : p.type)} <strong id="clock"></strong>${demo && s.end ? btn("skip", "Weiter →", "light") : ""}`;
  $("#metrics").innerHTML =
    s.index < 0
      ? "<b>Empfang</b>"
      : s.news.length
        ? "<b>Fahrzeugprotokoll · drei Monate später</b>"
        : days
            .map(
              (name, i) =>
                '<span class="' +
                (p.day === i ? "today" : i < p.day ? "past" : "") +
                '">' +
                (i < p.day ? "✓ " : "") +
                name +
                "</span>",
            )
            .join("");
  panel();
  clock();
  icons();
}
function panel() {
  const p = phase(s.index),
    d = p.day,
    me = s.players[id],
    seat = me?.seat,
    k = seat % 5,
    circle = council(s, d),
    inner = circle.includes(seat);
  let html = "";
  const roster = s.players
    .map(
      (u) =>
        '<span style="border-color:' +
        (colors[u.seat % 5] || looks[u.look]) +
        '">' +
        (u.online || u.bot ? "" : "○ ") +
        u.name +
        (s.submissions[u.seat] !== undefined ? " ✓" : "") +
        "</span>",
    )
    .join("");
  if (s.index < 0) {
    html =
      "<small>EMPFANG · " +
      s.players.filter((u) => u.online).length +
      " online</small><h2>" +
      (me ? "Hallo, " + me.name + "!" : "Raum " + s.code) +
      "</h2>";
    if (!me) {
      html +=
        '<img id="qr" alt="QR-Code zum Beitritt" src="' +
        qr +
        '">' +
        btn("copy", icon("copy") + " Einladungslink kopieren", "light wide") +
        "<p>Plant 3 Minuten für den Beitritt ein. Die Partie dauert bis zu 27 Minuten plus Pausen.</p>" +
        (s.players.filter((u) => u.online).length >= 2
          ? btn("start", "Partie starten →", "wide")
          : "<b>Ab zwei Personen kannst du starten.</b>");
      if (!qr)
        QRCode.toDataURL(link(), { margin: 1 }).then((v) => {
          qr = v;
          if ($("#qr")) ($("#qr") as HTMLImageElement).src = v;
        });
    } else
      html +=
        "<p>Laufe mit den Pfeiltasten oder klicke auf den Boden. Sobald die Lehrkraft startet, erhältst du deine Rolle.</p>";

    html += '<div class="roster">' + roster + "</div>";
  } else if (s.news.length) {
    const outcome = p.type === "Drei Monate später";
    html = outcome
      ? `<small>Fahrbericht · 3 Monate später</small><h2>${s.release}</h2><p>${s.news[1]}</p><p class="reason">${s.history
          .filter((l) => l.text.includes(" zu ") && l.day < 4)
          .map((l) => days[l.day] + " · " + l.text)
          .join(
            "<br>",
          )}</p><h3>Diskutiert zu zweit</h3><p>Wem hilft eure Regel? Wer trägt das Risiko?</p>`
      : ethics();
    if (outcome)
      html +=
        btn("news", "Folgen für die Firma", "wide") +
        btn("sheet", "Arbeitsblatt ansehen", "light wide");
    else if (!html.includes('data-a="sheet"'))
      html += btn("sheet", "Direkt zum Arbeitsblatt", "text");
  } else if (p.type === "Arbeit") {
    const dayResult = recap(d);
    if (!me) {
      html = `<small>Spielleitung</small><h2>${headlines[d]}</h2><p>${scenes[d]}</p><b>${Object.keys(s.submissions).length} von ${s.players.length} Tests</b><div class="roster">${roster}</div><p>${rotation[d] < 0 ? "Die Teams besprechen ihre Testwerte." : "Gleich beginnt die Fishbowl. Jedes Mitglied des Innenkreises hat 15 Sekunden."}</p>`;
    } else {
      const role = roleOf(s, seat, d),
        done = s.submissions[seat] !== undefined;
      const team = s.players
        .filter((u) => u.seat % 5 === k)
        .sort((a, b) => a.seat - b.seat);
      const rep = team.find((u) => circle.includes(u.seat))!;
      const members = team
        .filter((u) => u !== me)
        .map((u) => u.name)
        .join(" und ");
      const action =
        rotation[d] >= 0 && !rep
          ? "Du bist im Außenkreis. Bereite einen Einwand vor."
          : s.players.some((u) => u.bot)
            ? "Vergleiche deinen Wert mit beiden Bots. Welchen Wert würdest du dem Team empfehlen?"
            : rotation[d] < 0
              ? "Besprecht im Team, was euer Wert für Lea bedeutet."
              : role === 2
                ? "Du sprichst gleich im Innenkreis. Bereite eine Empfehlung vor."
                : "Gib " + rep.name + " einen Grund für eure Empfehlung.";
      const identity = `<small class="tag" style="--team:${colors[k]}">${names[k]}</small>`;
      const summary = `<div class="summary"><b>Gestern</b> ${dayResult}<br>Team · ${s.stress >= 60 ? "erschöpft" : s.stress >= 40 ? "unter Druck" : "im Zeitplan"}</div>`;
      const assignment = btn(
        "task",
        done
          ? "Erneut testen · " + s.submissions[seat]
          : "Zum Test · " + tasks[k][0] + " →",
        done ? "light wide" : "wide",
      );
      if (
        !done &&
        sessionStorage.getItem("brief-" + s.code + "-" + d) !== "1"
      ) {
        html =
          identity +
          "<h2>" +
          (d === 0 ? "Willkommen bei VIA" : headlines[d]) +
          "</h2>" +
          (d === 0
            ? "<p>Bis Freitag muss das Taxi fahren. Zwölf Jobs stehen auf dem Spiel.</p><h3>Deine Rolle</h3><p>" +
              interests[k] +
              "</p><p>" +
              (members
                ? "Dein Team · " + members
                : "Du vertrittst deinen Bereich allein. Tausche dich mit den anderen aus.") +
              "</p>"
            : summary) +
          '<div class="focus"><b>Heute · ' +
          (d === 0 ? headlines[d] : tasks[k][0]) +
          "</b><p>" +
          scenes[d] +
          "</p></div>" +
          btn("begin", "Mein Auftrag " + icon("arrow-right"), "wide");
      } else {
        html =
          identity +
          "<h2>" +
          (done ? "Wert eingereicht" : tasks[k][0]) +
          "</h2>" +
          (done
            ? "<p>" +
              action +
              "</p><b>" +
              tasks[k][2] +
              '</b><div class="teamValues">' +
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
              '</div><p class="muted">' +
              (team.every((u) => s.submissions[u.seat] !== undefined)
                ? (team.length === 3
                    ? "Mittlerer Wert · "
                    : team.length === 2
                      ? "Gerundeter Durchschnitt · "
                      : "Dein Wert gilt · ") +
                  teamValue(team.map((u) => s.submissions[u.seat])) +
                  "."
                : "Noch fehlen Tests. Zwei Werte werden gemittelt, bei drei gilt der mittlere.") +
              "</p>"
            : "<p>" +
              [
                "Pro 1.000 € für Tests steigt die Sicherheit um drei Punkte. Das Geld fehlt für die nächsten Tage.",
                "Du legst fest, ab wann das Taxi bremst. Eine kleine Zahl bedeutet früheres Bremsen.",
                "Die Kamera sieht bei Regen zu wenig. Wie viele Punkte soll sie dazurechnen?",
                "Du wählst, welchen Prüfwert ihr dem Kunden versprecht. Zu viel versprochen? Dann sinkt das Vertrauen.",
                "Dein Mindestwert entscheidet mit, ob das Taxi auch bei Regen fahren darf.",
              ][k] +
              '</p><div class="focus"><b>' +
              [
                "Mach einen Vorschlag",
                "Prüfe einen Grenzfall",
                "Stimme dich ab",
              ][role] +
              "</b><p>" +
              (!members
                ? "Teste deinen Wert, reiche ihn ein und erkläre den anderen deine Wahl."
                : [
                    "Wähle einen Wert, teste ihn und reiche ihn ein.",
                    "Teste einen besonders hohen oder niedrigen Wert und reiche ihn ein.",
                    s.players.some((u) => u.bot)
                      ? "Teste einen eigenen Wert. Vergleiche ihn nach der Abgabe mit den beiden anderen."
                      : "Frag " +
                        members +
                        " nach einem Wert. Teste ihn und reiche ihn ein.",
                  ][role]) +
              "</p></div>") +
          assignment +
          "<h3>Gespräch im Team</h3><p>" +
          (done ? questions[d] : missions[d][k]) +
          "</p>" +
          (done ? "" : '<p class="muted">' + action + "</p>");
      }
      html += btn("role", "Rolle & Tagesrückblick", "text");
    }
  } else {
    const optionsNow = options(s),
      cast = s.voted.includes(seat),
      poll = p.type === "Abstimmung";
    const voting = poll && inner && !cast;
    const outside =
      me &&
      !inner &&
      ["Versammlung", "Positionen", "Diskussion"].includes(p.type);
    html =
      "<small>" +
      (!me
        ? "Spielleitung"
        : inner
          ? "Innenkreis · Stimmrecht"
          : "Außenkreis · ohne Stimme") +
      "</small><h2>" +
      headlines[d] +
      "</h2>";
    if (p.type === "Versammlung")
      html +=
        "<p>" +
        scenes[d] +
        "</p><p class=reason>Ihr sprecht im Klassenraum. Der Innenkreis stimmt ab. Heute im Innenkreis · " +
        s.players
          .filter((u) => circle.includes(u.seat))
          .map((u) => u.name)
          .join(", ") +
        ".</p>";
    if (p.type === "Positionen" || p.type === "Abstimmung")
      html +=
        "<p>" +
        [
          "",
          "Geradeaus riskieren drei Menschen je 40 %. Beim Ausweichen trägt Lea 60 % allein.",
          "Dürfen Fahrgäste für 8.000 € immer Vorrang bekommen?",
          "",
          "Dürfen wir Fahrgäste mitnehmen?",
        ][d] +
        "</p>";
    if (d === 4 && p.type !== "Ergebnis")
      html +=
        '<p class="limit">' +
        (limits(s).length
          ? "Nur trocken möglich · " + limits(s).join(", ")
          : "Alle Prüfgrenzen erreicht. Das Team entscheidet.") +
        "</p>";
    if ((d === 1 || d === 2) && p.type === "Diskussion")
      html +=
        '<p class="limit">' +
        (d === 1
          ? "Utilitarismus · Bei 100 gleichen Fahrten wären im Mittel 120 Verletzte zu erwarten oder 60 beim Ausweichen. Was zählt außer der Zahl noch?"
          : "Kant · Könnt ihr wollen, dass jede Firma nach dieser Regel handelt? Behandelt ihr jemanden bloß als Mittel?") +
        "</p>";
    html += guidance(s, id, elapsed());
    if (p.type === "Positionen") html += '<b id="speech"></b>';
    if (p.type === "Diskussion" && s.floorId < 0 && s.players.length > 2)
      html += '<b id="guestTime"></b>';
    if (voting)
      html += optionsNow.map((t, i) => btn("vote" + i, t, "wide")).join("");
    else if (!poll && p.type !== "Ergebnis")
      html +=
        '<div class="alternatives"><div>A　' +
        optionsNow[0] +
        "</div><div>B　" +
        optionsNow[1] +
        "</div></div>";
    if (outside) {
      html +=
        btn("note", "Einwand einreichen", "wide") +
        (s.queue.includes(id)
          ? "<p>Gastplatz · Runde " + (s.queue.indexOf(id) + 1) + " von 3</p>"
          : s.queue.length >= 3
            ? "<p>Alle Gastplätze sind vergeben.</p>"
            : btn("guest", "Gastplatz anfragen", "light wide"));
    }
    if (!poll && p.type !== "Ergebnis")
      html += s.notes
        .slice(-2)
        .reverse()
        .map((t) => '<p class="reason">' + t + "</p>")
        .join("");
    if (poll)
      html += "<p>" + s.voted.length + " von " + circle.length + " Stimmen</p>";
    if (p.type !== "Ergebnis" && !voting)
      html += btn("caseinfo", "Fall & Perspektive", "text");
  }
  if (!me && s.index >= 0 && s.end) {
    const floor =
      p.type === "Diskussion"
        ? '<details id="floor" ' +
          ($("#floor")?.hasAttribute("open") ? "open" : "") +
          "><summary>Wort erteilen</summary>" +
          btn("autoFloor", "Automatisch", "light") +
          s.players
            .map((u, i) =>
              u.online
                ? btn("floor" + i, u.name, s.floorId === i ? "" : "light")
                : "",
            )
            .join("") +
          "</details>"
        : "";
    html =
      '<section class="moderation"><small>Moderation</small><div>' +
      btn(
        s.pausedAt ? "resume" : "pause",
        s.pausedAt ? "Fortsetzen" : "Zeit anhalten",
        "dark",
      ) +
      btn("nextPhase", "Weiter →", "light") +
      "</div>" +
      floor +
      "</section>" +
      html;
  }
  $("aside").innerHTML = html;
  $("#tools").classList.toggle(
    "meeting",
    !["Lobby", "Arbeit"].includes(p.type),
  );
  icons();
}
function recap(d: number) {
  if (!d) return "Freitag entscheidet ihr über die erste Taxifahrt.";
  const logs = s.history.filter((l) => l.day === d - 1);
  const vals = logs[0]?.params || s.params;
  return [
    "",
    "Die Bremse reagiert ab " +
      vals[1] +
      " Punkten. Bei einem Ball meldet die Kamera " +
      (35 + vals[2]) +
      ". " +
      (35 + vals[2] >= vals[1]
        ? "Der Lieferwagen fährt auf."
        : "Der Ball rollt vorbei."),
    "Ihr habt entschieden · " + logs.at(-1)?.text,
    "Kundenvertrag · " + logs.at(-1)?.text,
    s.rain
      ? "Der Regentest ist bestanden. Prüft heute die letzte Version."
      : "Die Kamera hat den Regentest nicht bestanden. Nur Trockenbetrieb kommt infrage.",
  ][d];
}
function explainTest(k: number, v: number) {
  const { input, yes } = test(k, v, s);
  const amount = (n: number) => n.toLocaleString("de-DE") + " €";
  return [
    "Mit " +
      amount(v * 1000) +
      " für Tests bleiben heute nach den Löhnen " +
      amount(s.money - 7000 - v * 1000) +
      ". " +
      (yes
        ? "Der längere Test ist bezahlbar."
        : "Für den langen Test braucht ihr 3.000 €."),
    "Die Kamera meldet " +
      input +
      " Punkte. Ab " +
      v +
      " bremst das Taxi. " +
      (yes
        ? "Eine frühe Bremsung kann auch den Wagen dahinter gefährden."
        : "Eine niedrigere Grenze löst die Bremse früher aus."),
    "45 Punkte plus " +
      v +
      " ergeben " +
      (45 + v) +
      ". Die Bremse reagiert ab " +
      s.params[1] +
      ". " +
      (yes
        ? "Auch ein Ball kann jetzt einen Fehlalarm auslösen."
        : "Erhöht den Zuschlag oder bittet die Entwicklung, früher zu bremsen."),
    "Du versprichst " +
      v +
      " %, der Prüfwert liegt bei " +
      input +
      " %. " +
      (yes
        ? "Das könnt ihr heute belegen."
        : input < bounds[k][0]
          ? "Selbst das kleinste Ziel liegt darüber. Frag die Geschäftsführung, wie viel Geld für weitere Tests bleibt."
          : "Bleibt der Prüfwert darunter, verliert ihr Vertrauen. Versuche ein kleineres Versprechen."),
    "Du verlangst " +
      v +
      " %, das Taxi erreicht " +
      input +
      " %. " +
      (yes
        ? "Deine Grenze ist erfüllt. Die Regenprobe zählt zusätzlich."
        : "Mit deiner Grenze dürfte es nur bei trockenem Wetter fahren."),
  ][k];
}
function ethics() {
  const accepted = s.policy === "Insassen bevorzugen";
  const key = "argument-" + s.code;
  const i = Number(sessionStorage.getItem(key) || 0);
  const examples = [
    "„Ich lehne ab, weil mehr Menschen verletzt werden könnten, als wir durch den Vertrag schützen.“",
    "„Ich lehne ab, weil ich nicht wollen kann, dass alle Firmen den Schutz eines Menschen vom Geld abhängig machen.“",
  ];
  return (
    "<small>Mittwoch · " +
    (accepted ? "Vertrag angenommen" : "Vertrag abgelehnt") +
    "</small><h2>Wer bekommt Vorrang?</h2><p>8.000 € dafür, dass Fahrgäste immer zuerst geschützt werden. Zwei Kollegen lehnen ab.</p>" +
    (i < 2
      ? '<div class="focus"><b>Argument ' +
        (i + 1) +
        " von 2</b><p>" +
        examples[i] +
        "</p></div><b>Welche Denkweise erkennst du?</b>" +
        btn("consequence", "Utilitarismus · Folgen", "wide light") +
        btn("rule", "Kant · allgemeine Regel", "wide light") +
        '<div id="why" role="status"></div>'
      : "<p>Du darfst anders urteilen. Begründe deine Entscheidung aus beiden Blickwinkeln.</p>" +
        lens(1) +
        lens(2) +
        btn("sheet", "Mein Urteil festhalten", "wide") +
        btn("repeat", "Argumente noch einmal", "text"))
  );
}
function classify(chosen: number) {
  const key = "argument-" + s.code,
    i = Number(sessionStorage.getItem(key) || 0);
  if (i >= 2) return;
  const right = i === chosen;
  $("#why").innerHTML =
    '<p class="reason">' +
    (right ? "Genau. " : "Schau auf das „weil“. ") +
    (i === 0
      ? "Hier zählen die Folgen für alle. Auch Arbeitsplätze und das Risiko für Lea gehören in die Abwägung."
      : "Hier wird geprüft, ob alle nach derselben Regel handeln sollten. Geld allein entscheidet nicht, was erlaubt ist.") +
    "</p>" +
    (right
      ? btn(
          "continueEthics",
          i === 0 ? "Zweites Argument →" : "Zum Vergleich →",
          "wide",
        )
      : "Versuche es noch einmal.");
  $("#why").scrollIntoView({ block: "nearest" });
}
function lens(d: number) {
  return (
    '<div class="focus"><b>' +
    (d === 1 ? "Utilitarismus" : "Kants kategorischer Imperativ") +
    "</b><p>" +
    (d === 1
      ? "Vergleiche Nutzen und Schaden für alle. Wiegen die gesicherten Jobs und der Schutz der Fahrgäste das Risiko für andere auf?"
      : "Kannst du wollen, dass jede Firma zahlenden Gästen Vorrang gibt? Werden Menschen auf der Straße bloß als Mittel benutzt?") +
    "</p></div>"
  );
}
function roleCard() {
  const d = phase(s.index).day,
    seat = s.players[id].seat,
    k = seat % 5;
  modal(
    names[k],
    "<p>" +
      interests[k] +
      "</p><b>Heute · " +
      jobs[roleOf(s, seat, d)] +
      "</b><p>" +
      scenes[d] +
      "</p><p>" +
      tasks[k][4 + roleOf(s, seat, d)] +
      "</p><p>" +
      recap(d) +
      "</p>",
  );
}
function visit(i: number) {
  world?.go(i);
  if (
    s.index >= 0 &&
    phase(s.index).type === "Arbeit" &&
    s.players[id]?.seat % 5 === i
  ) {
    message("Unterwegs zu " + places[i]);
    return;
  }
  const detail = [...interests, "Teststand · " + s.progress + " % fertig."];
  message(places[i] + " · " + detail[i]);
}
async function task() {
  if (phase(s.index).type !== "Arbeit" || id < 0) return;
  const seat = s.players[id].seat,
    k = seat % 5,
    t = tasks[k],
    b = bounds[k];
  let n = s.submissions[seat] ?? s.params[k];
  modal(
    t[0],
    '<b id="timeLeft">' +
      $("#clock").textContent +
      "</b><p>" +
      t[3] +
      '</p><b id="step">1 · Wert einstellen</b><div id="py">Editor lädt …</div><label>' +
      t[2] +
      ' · <b id="num">' +
      n +
      '</b></label><input type="range" min="' +
      b[0] +
      '" max="' +
      b[1] +
      '" value="' +
      n +
      '"><p id="sample"></p>' +
      btn("run", icon("play") + " 2 · Testlauf", "wide") +
      '<div id="res" aria-live="polite"></div><p>Du kannst den Regler bis zum Einreichen beliebig oft verändern und neu testen.</p>',
  );
  const el = $("#py");
  const [{ EditorView, basicSetup }, { python }, { oneDark }] =
    await Promise.all([
      import("codemirror"),
      import("@codemirror/lang-python"),
      import("@codemirror/theme-one-dark"),
    ]);
  if (!el.isConnected) return;
  el.innerHTML = "";
  const range = $("input[type=range]") as HTMLInputElement;
  const sample = test(k, n, s);
  $("#sample").textContent =
    "Testwert: " +
    sample.input +
    " · " +
    [
      "Kosten des Langzeittests",
      "Kamerawert mit Zuschlag",
      "Nötiger Zuschlag",
      "Aktuelle Sicherheit",
      "Aktuelle Sicherheit",
    ][k];
  const valid = () => {
    const str = editor.state.doc.toString(),
      num = Number(str.split("\n")[1]?.split(" = ")[1]);
    return Number.isInteger(num) &&
      num >= b[0] &&
      num <= b[1] &&
      str === test(k, num, s).code
      ? num
      : null;
  };
  editor = new EditorView({
    doc: sample.code,
    parent: el,
    extensions: [
      basicSetup,
      python(),
      oneDark,
      EditorView.updateListener.of((u) => {
        if (u.docChanged) {
          const v = valid();
          $("#num").textContent = String(v ?? "–");
          if (v !== null) range.value = String(v);
          $("#res").innerHTML = "";
          sound(220);
        }
      }),
    ],
  });
  range.oninput = () =>
    editor.dispatch({
      changes: {
        from: 0,
        to: editor.state.doc.length,
        insert: test(k, +range.value, s).code,
      },
    });
  $("[data-a=run]").onclick = () => {
    const v = valid();
    if (v === null)
      return message(
        "Nur die Zahl in Zeile 2 ändern. Der Regler stellt die Vorlage wieder her.",
      );
    const data = test(k, v, s);
    worker?.terminate();
    const w = (worker = new Worker("./runner.js"));
    $("#res").textContent = "Python startet …";
    const fail = () => {
      if (worker === w) {
        w.terminate();
        worker = undefined;
        $("#res").textContent =
          "Python konnte nicht starten. Versuche es erneut.";
      }
    };
    setTimeout(fail, 20000);
    w.onerror = fail;
    w.onmessage = (e) => {
      if (worker !== w) return;
      if (e.data.error || e.data[0][0] !== data.yes) return fail();
      w.terminate();
      worker = undefined;
      if (valid() !== v) return;
      $("#res").innerHTML =
        '<div class="focus"><b>' +
        data.labels[+!data.yes] +
        " (" +
        (data.yes ? "True" : "False") +
        ")</b><p>" +
        explainTest(k, v) +
        "</p></div>" +
        btn("submit" + v, "3 · Testwert einreichen", "dark wide");
      $("#res").scrollIntoView({ block: "nearest" });
    };
    w.postMessage({
      code: data.code,
      name: "pruefen",
      args: ["wert"],
      cases: [[data.input]],
    });
  };
}
function sheet() {
  modal(
    "Dilemma-Taxi · Mein Urteil",
    "<p>" +
      s.history
        .filter((l) => l.text.includes(" zu "))
        .map((l) => days[l.day] + " · " + l.text)
        .join("<br>") +
      "</p>" +
      [
        "1. Meine Rolle · Wen wollte ich schützen?",
        "2. 8.000 € für Vorrang der Fahrgäste. Unser Team entschied …",
        "3a. Utilitarismus · Wer gewinnt, wer trägt das Risiko? Insgesamt …",
        "3b. Kant · Könnte ich wollen, dass jedes Taxi so handelt? Warum?",
        "4. Mein Urteil · Ich würde den Vertrag …, weil …",
      ]
        .map(
          (q, i) =>
            "<label>" +
            q +
            '<textarea id="q' +
            i +
            '" maxlength="220"></textarea></label>',
        )
        .join("") +
      btn("print", icon("printer") + " Drucken / PDF", "wide"),
  );
  dialog.querySelectorAll("textarea").forEach((el) => {
    const k = s.code + el.id;
    el.value = sessionStorage.getItem(k) || "";
    el.oninput = () => sessionStorage.setItem(k, el.value);
  });
}
document.addEventListener("click", (e) => {
  const el = (e.target as Element).closest("button"),
    a = el?.dataset.a;
  if (!a) return;
  e.preventDefault();
  const num = Number(a.match(/\d+$/)?.[0]);
  if (
    ["pause", "resume", "nextPhase", "autoFloor"].includes(a) ||
    a.startsWith("floor")
  ) {
    const op =
      a === "nextPhase"
        ? "next"
        : a === "autoFloor" || a.startsWith("floor")
          ? "floor"
          : a;
    if (
      op === "next" &&
      !confirm(
        "Phase jetzt beenden? Es zählen die bisher eingegangenen Beiträge.",
      )
    )
      return;
    socket.emit("action", "moderate", [
      s.index,
      op,
      a === "autoFloor" ? -1 : num,
    ]);
    return;
  }
  if (a.startsWith("look")) {
    selected = num;
    document
      .querySelectorAll(".looks button")
      .forEach((b) => (b.className = b === el ? "chosen" : "light"));
    return;
  }
  if (a.startsWith("place")) {
    close();
    visit(num);
    return;
  }
  if (a.startsWith("say")) {
    socket.emit("action", "say", num);
    close();
    return;
  }
  const kind = a.replace(/\d+$/, "");
  if (["start", "vote", "guest", "submit", "noteItem"].includes(kind)) {
    socket.emit(
      "action",
      kind === "submit" ? "test" : kind === "noteItem" ? "note" : kind,
      Number.isFinite(num) ? num : 0,
      (ok: boolean) => {
        if (ok) {
          close();
          sound();
          if (kind === "submit") $("aside").scrollTop = 0;
          if (kind === "submit")
            message("Test gespeichert. Besprecht die Folgen!");
        } else message("Zurzeit nicht möglich. Prüfe Phase und Plätze.");
      },
    );
    return;
  }
  const actions: Record<string, () => void> = {
    consequence: () => classify(0),
    rule: () => classify(1),
    continueEthics: () => {
      const key = "argument-" + s.code;
      sessionStorage.setItem(
        key,
        String(Number(sessionStorage.getItem(key) || 0) + 1),
      );
      panel();
      $("aside").scrollTop = 0;
    },
    repeat: () => {
      sessionStorage.removeItem("argument-" + s.code);
      panel();
      $("aside").scrollTop = 0;
    },
    begin: () => {
      sessionStorage.setItem("brief-" + s.code + "-" + phase(s.index).day, "1");
      panel();
      $("aside").scrollTop = 0;
    },
    role: roleCard,
    skip: () => socket.emit("action", "skip", s.index),
    news: () =>
      modal(
        "Drei Monate später",
        s.news.map((t) => "<p>" + t + "</p>").join(""),
      ),
    caseinfo: () => {
      const d = phase(s.index).day;
      modal(
        headlines[d],
        "<p>" +
          scenes[d] +
          "</p>" +
          (d === 4 ? lens(1) + lens(2) : lens(d)) +
          "<p>" +
          s.notes.slice(-5).join("<br>") +
          "</p>",
      );
    },
    close,
    task,
    sheet,
    print: () => window.print(),
    leave: () => {
      if (confirm("Zur Startseite? Zum Fortsetzen diesen Tab nur neu laden."))
        leave();
    },
    demo: () => enter({ mode: "demo" }),
    teacher: () =>
      modal(
        "Partie für die Klasse",
        "<p>2–15 Lernende, je ein Gerät und eine gemeinsame Diskussion im Klassenraum. Teile nach dem Erstellen den QR-Code. Diese Ansicht bleibt deine Spielleitung.</p>" +
          btn("create", "Raum erstellen →", "wide"),
      ),
    create: () => enter({ mode: "create" }),
    copy: () =>
      navigator.clipboard
        .writeText(link())
        .then(() => message("Link kopiert"))
        .catch(() => message(link())),
    plus: () => world?.zoom(0.25),
    minus: () => world?.zoom(-0.25),
    sound: () => {
      muted = !muted;
      if (!muted) {
        audio ??= new AudioContext();
        audio.resume();
        sound();
      }
      el!.innerHTML = icon(muted ? "volume-x" : "volume-2");
      icons();
    },
    map: () =>
      modal(
        "Orte",
        places.map((n, i) => btn("place" + i, n, "light wide")).join(""),
      ),
    talk: () =>
      modal(
        "Sprechblase",
        lines.map((l, i) => btn("say" + i, l, "light wide")).join(""),
      ),
    note: () =>
      modal(
        "Einwand wählen",
        objections.map((l, i) => btn("noteItem" + i, l, "light wide")).join(""),
      ),
    history: () =>
      modal(
        "Firmenprotokoll",
        [
          "Budget · " + s.money.toLocaleString("de-DE") + " €",
          "Teamlast · " + s.stress + " %",
          "Fortschritt · " + s.progress + " %",
          "Sicherheit · " + s.safety + " %",
          "Vertrauen · " + s.trust + " %",
        ].join("<br>") +
          s.history
            .map((l) => "<h3>" + days[l.day] + "</h3><p>" + l.text + "</p>")
            .join("") +
          "<p>Reihenfolge der Werte: Budget in Tausend Euro, Bremsgrenze, Sensorzuschlag, Werbeziel und Sicherheitsminimum.</p>" +
          btn("sheet", "Arbeitsblatt", "wide"),
      ),
    info: () =>
      modal(
        "So spielt ihr",
        "<h3>1 · Ankommen</h3><p>Die Lehrkraft erstellt einen Raum. 2 bis 15 Personen treten mit Spitznamen bei. In der Demo spielen 14 Bots mit. Mit „Weiter“ überspringst du eine Phase.</p><h3>2 · Entwickeln</h3><p>Bewege dich mit WASD, Pfeiltasten oder Klick. Besuche deine Abteilung. Ändere einen Python-Wert, teste ihn und reiche ihn ein. Besprecht die Folgen im Team.</p><h3>3 · Diskutieren</h3><p>Ihr sprecht im Klassenraum. Jedes Mitglied des Innenkreises hat 15 Sekunden. Der Außenkreis kann Einwände senden und 20 Sekunden lang den Gastplatz besetzen. Nur die Mitglieder des Innenkreises stimmen ab. Bei Gleichstand bleibt die Regel bestehen oder das Taxi in der Garage.</p><h3>4 · Urteilen</h3><p>Prüft die Folgen eurer Regel für alle und fragt, ob ihr sie als allgemeines Gesetz wollen könnt. Die Zahlen sind fiktive Modellannahmen.</p>",
      ),
  };
  actions[a]?.();
});
const saved = JSON.parse(sessionStorage.getItem(key) || "null");
if (saved && (!code || saved.code === code)) enter(saved);
else home();

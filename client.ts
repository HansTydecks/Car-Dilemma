import {
  after,
  first,
  memo,
  changes,
  departure,
  kantStep,
  review,
  reasons,
  maxim,
  short,
} from "./reflection";
import { motives } from "./shared.ts";
import {
  badge,
  measures,
  metricInfo,
  report,
  chapter,
  explanation,
  actions as workActions,
  deskInfo,
  rainChoices,
  meetingFacts,
  why,
  lesson,
  verdict,
} from "./lesson";
import { bench, scenario } from "./bench";
import {
  units,
  permitted,
  goals,
  prompts,
  responses,
  brakes,
  hazards,
  proposed,
} from "./shared.ts";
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
  editing = false,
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
  delete dialog.dataset.recall;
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
let totals = "";
socket.on(
  "reflectionTotals",
  (rows: { day: number; total: number; changed: number }[]) => {
    totals = rows
      .map(
        ({ day, total, changed }) =>
          "<p>" +
          days[day] +
          " · " +
          changed +
          " von " +
          total +
          " Antworten geändert</p>",
      )
      .join("");
    if ($("#totals")) $("#totals").innerHTML = totals;
  },
);
socket.on("state", (state) => {
  const lastMessage = s?.messages.at(-1);
  s = state;
  const m = s.messages.at(-1);
  if (
    m &&
    m.from !== id &&
    s.players[id]?.seat % 5 === m.to &&
    JSON.stringify(m) !== JSON.stringify(lastMessage)
  ) {
    message(
      s.players[m.from].name +
        " · " +
        responses[m.kind] +
        ([0, 4].includes(m.kind)
          ? " " + m.value + units[s.players[m.from].seat % 5]
          : ""),
    );
    if (m.kind === 2) {
      const f = brakes(proposed(s), s.stress);
      drive(2, f.stops[2]);
    }
  }
  offset = s.now - Date.now();
  if (prev !== s.index) {
    $("#toast")?.remove();
    editing = false;
    clearTimeout(driveTimer);
    if ($("#drive")) $("#drive").hidden = true;
    world?.inspect(false);
    close();
    slot = "";
    sound(820);
    prev = s.index;
    const phaseNow = phase(s.index);
    if (phaseNow.type === "Arbeit" && phaseNow.day === 0)
      window.setTimeout(() => {
        if (s.index === 1 && !editing) drive(0, true);
      }, 1300);
    if (phaseNow.type === "Ergebnis" && [1, 2].includes(phaseNow.day))
      window.setTimeout(() => {
        if (phase(s.index).type === "Ergebnis")
          drive(5, false, s.policy === "Schaden minimieren");
      }, 250);

    document.querySelector("aside")?.scrollTo(0, 0);
  }
  if (!$("#office")) {
    main.innerHTML = `<header>${logo}<div id="status"></div><nav>${btn("sound", icon("volume-x"), "light")}${btn("info", icon("info"), "light")}${btn("leave", icon("log-out"), "light")}</nav></header>
 <section class="game"><div class="board"><div id="metrics"></div><div id="office"></div><div id="drive" hidden></div><div id="tools">${btn("turnLeft", "↶", "light")}${btn("turnRight", "↷", "light")}${btn("minus", icon("minus"), "light")}${btn("plus", icon("plus"), "light")}${btn("map", icon("map-pin") + " Orte", "light")}${id >= 0 ? btn("talk", icon("message-circle") + " Teamruf", "light") : ""}${btn("history", icon("book-open") + " Protokoll", "light")}</div></div><aside></aside></section>`;
    import("./world").then((m) => {
      world = m.office(
        $("#office"),
        () => s,
        () => id,
        (v) => socket.emit("action", "move", v),
        visit,
        (i) => {
          if (!dialog.open && i === 5)
            message("Am Prüfstand · wähle einen Testfall.");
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
  $("#metrics").innerHTML = s.index < 0 ? "<b>Empfang</b>" : measures(s);
  const finish = ["Reflexion", "Abschluss"].includes(p.type);
  $("#metrics").hidden = finish;
  $("#tools").hidden = finish;
  $(".game").classList.toggle("endShift", finish);
  if (editing && $("#experiment")) {
    clock();
    return;
  }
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
        "<p>Plant 2 Minuten für den Beitritt ein. Die Partie dauert bis zu 28 Minuten plus Pausen.</p>" +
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
  } else if (p.type === "Einführung") {
    html = me
      ? badge(s, id) +
        (s.ready.includes(id)
          ? '<p class="reason">Du bist bereit. Warte auf die anderen.</p>'
          : btn("ready", "Ich bin bereit →", "wide"))
      : '<small>Einführung</small><h2>Willkommen bei VIA</h2><p>Alle lesen ihren Ausweis. Lasst jede Abteilung ihr Ziel nennen.</p><div class="roster">' +
        roster +
        "</div>";
    html +=
      '<p class="muted">' +
      s.ready.length +
      " von " +
      s.players.filter((u) => !u.bot).length +
      " bereit · Montag beginnt, wenn alle bereit sind oder die Zeit abläuft.</p>";
  } else if (s.news.length) {
    html =
      p.type === "Drei Monate später"
        ? "<small>3 Monate später</small><h2>" +
          s.release +
          "</h2><p>" +
          s.news[1] +
          '</p><div class="focus">' +
          s.news[4] +
          "</div>" +
          btn("reviews", "Zwei Sichtweisen vergleichen →") +
          btn("news", "Alle Folgen", "wide light") +
          btn("report", "Fahrzeugbericht", "wide light")
        : me
          ? departure(s)
          : "<h2>Schichtende</h2><p>Jetzt urteilen alle ohne ihre Rolle. Lasst zwei verschiedene Gründe für dieselbe Entscheidung vorlesen.</p>" +
            btn("sheet", "Arbeitsblatt");
  } else if (p.type === "Arbeit") {
    if (!me)
      html =
        "<small>Spielleitung · " +
        days[d] +
        "</small><h2>" +
        headlines[d] +
        "</h2><p>" +
        scenes[d] +
        '</p><div class="focus">' +
        prompts[d] +
        "</div><h3>" +
        Object.keys(s.submissions).length +
        " von " +
        s.players.length +
        ' Beiträgen</h3><div class="roster">' +
        roster +
        "</div><p>Besucht die anderen Bereiche. Vergleicht zwei Versuche, bevor ihr euch festlegt.</p>" +
        btn("report", "Fahrzeugbericht", "light wide");
    else if (sessionStorage.getItem("brief-" + s.code + "-" + d) !== "1")
      html = chapter(s, id, d);
    else
      html =
        (d && s.submissions[seat] !== undefined ? first(s, d) : "") +
        workActions(s, id, d);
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
    if (p.type !== "Ergebnis") {
      html +=
        "<b>" +
        prompts[d] +
        "</b>" +
        (poll ? "" : "<p>" + meetingFacts(s, d) + "</p>");
      if (
        me &&
        (p.type === "Versammlung" || (d === 3 && p.type === "Diskussion")) &&
        memo(s, d, "first") < 0
      )
        html += first(s, d);
      if (d === 3 && !poll)
        html += btn("rain", "Kosten und Risiken vergleichen", "wide light");
      if (d === 4 && !poll)
        html +=
          '<p class="limit">' +
          (limits(s).join(" · ") || "Alle gemeldeten Prüfgrenzen erreicht.") +
          "</p>" +
          btn("report", "Fahrzeugbericht", "wide light");
      if (s.focusNote >= 0)
        html += '<p class="reason">' + s.notes[s.focusNote] + "</p>";
    }
    html += guidance(s, id, elapsed());
    if (p.type === "Ergebnis") {
      html +=
        "<p>" +
        verdict(s, d) +
        "</p>" +
        (me ? after(s, d) : "") +
        (d < 3
          ? "<details><summary>" +
            (d === 1 ? "Utilitarismus" : "Kant") +
            " nachlesen</summary>" +
            lesson(s, d) +
            "</details>"
          : "") +
        btn("why" + d, "Folgen ansehen", "text");
    }
    if (p.type === "Positionen") html += '<b id="speech"></b>';
    if (
      p.type === "Diskussion" &&
      d !== 3 &&
      s.floorId < 0 &&
      s.players.length > 2
    )
      html += '<b id="guestTime"></b>';
    if (voting)
      html += optionsNow
        .map((t, i) =>
          permitted(s, i)
            ? btn("vote" + i, t, "wide")
            : '<p class="muted">' + t + " · gesperrt</p>",
        )
        .join("");
    else if (!me && !poll && p.type !== "Ergebnis" && d !== 3)
      html +=
        '<div class="alternatives">' +
        optionsNow.map((t) => "<div>" + t + "</div>").join("") +
        "</div>";
    if (outside) {
      html +=
        btn("note", "Einwand einreichen", "wide") +
        (d === 3
          ? ""
          : s.queue.includes(id)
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
    if (poll && d === 4 && limits(s).length)
      html += '<p class="muted">' + limits(s).join(" · ") + "</p>";
    if (poll)
      html += "<p>" + s.voted.length + " von " + circle.length + " Stimmen</p>";
    if (p.type !== "Ergebnis" && !voting)
      html += btn(
        "caseinfo",
        d > 2 ? "Ethikhilfe" : "Testdaten ansehen",
        "text",
      );
  }
  if (!me && s.index >= 0 && s.end) {
    const floor =
      p.type === "Diskussion"
        ? '<details id="floor" ' +
          ($("#floor")?.hasAttribute("open") ? "open" : "") +
          "><summary>Wort erteilen</summary>" +
          s.notes
            .map((note, i) => btn("highlight" + i, note, "wide light"))
            .join("") +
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
  if (!me && s.index >= 0)
    html +=
      '<details id="counts" ' +
      ($("#counts")?.hasAttribute("open") ? "open" : "") +
      '><summary>Meinungswechsel · anonym</summary><div id="totals">' +
      totals +
      "</div></details>";
  if (me && s.news.length && p.type === "Drei Monate später")
    html += btn("catchUp", "Meinungswechsel nachtragen", "text");
  $("aside").innerHTML = html;
  $("#tools").classList.toggle(
    "meeting",
    !["Lobby", "Arbeit"].includes(p.type),
  );
  icons();
}
function ethics() {
  const accepted = s.choices[2] === 1;
  const key = "argument-" + s.code;
  const i = Number(sessionStorage.getItem(key) || 0);
  const examples = [
    "„Ich lehne ab, weil mehr Menschen verletzt werden könnten, als wir durch den Vertrag schützen.“",
    "„Ich lehne ab, weil ich nicht wollen kann, dass alle Firmen den Schutz eines Menschen vom Geld abhängig machen.“",
  ];
  return (
    "<small>Mittwoch · " +
    (accepted ? "Vertrag angenommen" : "Vertrag abgelehnt") +
    "</small><h2>Wer bekommt Vorrang?</h2><p>15.000 € dafür, dass Fahrgäste immer zuerst geschützt werden. Zwei Kollegen lehnen ab.</p>" +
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
    (phase(s.index).day === 3
      ? d === 1
        ? "Was rettet die meisten Jobs, ohne Unfälle zu riskieren? Berücksichtige auch die Folgen eines Rückrufs."
        : "Könntest du wollen, dass jede Firma bekannte Fehler verschweigt? Können Fahrgäste dann selbst entscheiden?"
      : d === 1
        ? "Vergleiche Nutzen und Schaden für alle. Wiegen die gesicherten Jobs und der Schutz der Fahrgäste das Risiko für andere auf?"
        : "Kannst du wollen, dass jede Firma zahlenden Gästen Vorrang gibt? Werden Menschen auf der Straße bloß als Mittel benutzt?") +
    "</p></div>"
  );
}
function roleCard() {
  modal("Dein Ausweis", badge(s, id));
}
let driveTimer = 0;
function drive(i: number, stop: boolean, swerve = false) {
  const el = $("#drive");
  if (!el) return;
  clearTimeout(driveTimer);
  el.hidden = i === 6;
  el.innerHTML =
    "<small>Prüfstand · " +
    (hazards[i] || "Unfallregel") +
    "</small><br><b>" +
    (i >= 5
      ? swerve
        ? "Das Taxi weicht aus. Lea trägt das Risiko."
        : "Drei Menschen bleiben gefährdet."
      : stop
        ? i < 2
          ? "Fehlalarm · Gefahr für den Lieferwagen"
          : "Rechtzeitig gebremst"
        : i < 2
          ? "Keine unnötige Bremsung"
          : "Gefahr übersehen") +
    "</b>";
  world?.inspect(true, i, stop, swerve);
  sound(270);
  driveTimer = window.setTimeout(() => {
    el.hidden = true;
    world?.inspect(false);
  }, 3400);
}
function visit(i: number) {
  close();
  world?.go(i);
  if (phase(s.index).type !== "Arbeit") {
    message(places[i]);
    return;
  }
  if (i === 5) {
    const f = brakes(proposed(s), s.stress);
    drive(2, f.stops[2]);
    return;
  }
  modal(places[i], deskInfo(s, id, i));
}
function back() {
  editing = false;
  panel();
  $("aside").scrollTop = 0;
}
function task(policy = false) {
  const d = phase(s.index).day;
  if (id < 0 || phase(s.index).type !== "Arbeit") return;
  close();
  editing = true;
  world?.go(s.players[id].seat % 5);
  $("aside").innerHTML = '<section id="experiment"></section>';
  $("aside").scrollTop = 0;
  if (policy) scenario($("#experiment"), d, s.choices[1] === 1, drive);
  else bench($("#experiment"), () => s, id, drive);
}
function helpEthics() {
  modal("Zwei Begründungen", ethics());
}
function sendSignal(to: number, kind: number) {
  socket.emit("action", "signal", [to, kind], (ok: boolean) =>
    message(
      ok ? "Nachricht verschickt." : "Bitte kurz warten und erneut versuchen.",
    ),
  );
}
function sheet() {
  const ride = memo(s, 4, "ride");
  modal(
    "Dilemma-Taxi · Mein Urteil",
    "<p>" +
      s.history
        .filter((l) => l.text.includes(" zu "))
        .map((l) => days[l.day] + " · " + l.text)
        .join("<br>") +
      "</p>" +
      (maxim(s) ? "<p>Meine Regel · " + maxim(s) + "</p>" : "") +
      (memo(s, 3, "motive") >= 0
        ? "<p>Mein Donnerstag · " +
          options(s, 3)[
            memo(s, 3, "ballot") >= 0
              ? memo(s, 3, "ballot")
              : memo(s, 3, "first")
          ] +
          " · " +
          motives[memo(s, 3, "motive")] +
          "</p>"
        : "") +
      "<p>Würdest du einsteigen? " +
      (["Ja", "Nein", "Nur unter Bedingungen"][ride] ??
        "____________________") +
      "</p>" +
      [
        "1. Aus utilitaristischer Sicht würde ich … Die Folgen für alle sind …",
        "2. Aus Kants Sicht würde ich … Als Regel für alle …",
        "3. Ich persönlich finde …, weil …",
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
  const day = s ? phase(s.index).day : 0;
  const action = a.replace(/\d+$/, "");
  function step(n: number) {
    if (n === 2)
      drive(6, false, memo(s, 2, "rule") === 1 && s.choices[1] === 1);
    $("#experiment").oninput = null;
    $("#experiment").innerHTML = kantStep(s, n);
    $("aside").scrollTop = 0;
  }
  if (action === "effects") {
    $("#experiment").oninput = null;
    $("#experiment").innerHTML =
      "<small>Dienstag · Was fehlt in der Rechnung?</small><h2>Was zählt noch?</h2><p>Wähle eine Folge. Prüfe, ob sie dein Urteil ändert.</p>" +
      ["Schwere der Verletzung", "Angst und Vertrauen", "Langfristige Folgen"]
        .map((v, i) => btn("effect" + i, v, "light wide"))
        .join("") +
      '<div id="impact"></div>' +
      btn("scenario", "Risiko erneut testen", "text");
    $("aside").scrollTop = 0;
    return;
  }
  if (action === "effect") {
    memo(s, 1, "impact", num);
    $("#impact").innerHTML =
      '<div class="focus">' +
      [
        "Was, wenn Lea schwer verletzt würde, die anderen nur leicht?",
        "Was passiert, wenn niemand mehr dem Taxi vertraut?",
        "Was bedeutet ein Unfall für die Familien und ihre Zukunft?",
      ][num] +
      "</div><p><b>Utilitarismus</b> · Welche Wahl bringt insgesamt die besten Folgen? Jeder Mensch zählt gleich.</p>" +
      btn("continueLab", "Jetzt meinen Wert testen →");
    return;
  }
  if (action === "maxBack") {
    step(num);
    return;
  }
  if (action === "kant") {
    step(0);
    return;
  }
  if (
    ["maxRule", "maxGoal", "maxView", "maxAll", "maxRights"].includes(action)
  ) {
    const index = [
      "maxRule",
      "maxGoal",
      "maxView",
      "maxAll",
      "maxRights",
    ].indexOf(action);
    memo(s, 2, ["rule", "goal", "view", "all", "rights"][index], num);
    step([1, 2, 2, 3, 4][index]);

    return;
  }
  if (action === "first" || action === "rethink") {
    memo(s, day, "first", action === "first" ? num : -1);
    if (day === 3 && action === "first")
      modal(
        "Warum würdest du so handeln?",
        "<p>" + options(s)[num] + "</p>" + reasons("initialReason"),
      );
    back();
    return;
  }
  if (action === "initialReason") {
    memo(s, 3, "motive", num);
    close();
    message("Dein Grund bleibt auf diesem Gerät.");
    return;
  }
  if (action === "vote") {
    modal(
      "Warum?",
      '<div class="focus">' + options(s)[num] + "</div>" + reasons("reason"),
    );
    dialog.dataset.ballot = String(num);
    return;
  }
  if (action === "reason") {
    const index = s.index;
    socket.emit(
      "action",
      "vote",
      [index, Number(dialog.dataset.ballot), num],
      (ok: boolean) => {
        if (ok) {
          memo(s, day, "motive", num);
          memo(s, day, "ballot", Number(dialog.dataset.ballot));
        }
        if (s.index === index) {
          close();
          message(ok ? "Stimme gespeichert." : "Abstimmung geschlossen.");
        }
      },
    );
    return;
  }
  if (action === "catchUp") {
    modal(
      "Hat sich deine Meinung geändert?",
      [1, 2, 3, 4]
        .map((d) =>
          btn(
            "recall" + d,
            days[d] +
              " · " +
              short[d] +
              (memo(s, d, "changed") >= 0 ? " ✓" : ""),
            "light wide",
          ),
        )
        .join(""),
    );
    return;
  }
  if (action === "recall") {
    modal(days[num], "<p>" + verdict(s, num) + "</p>" + after(s, num));
    dialog.dataset.recall = String(num);
    return;
  }
  const reflectDay =
    dialog.open && dialog.dataset.recall ? Number(dialog.dataset.recall) : day;
  if (action === "changed") {
    modal(
      "Was hat dich überzeugt?",
      changes.map((v, i) => btn("cause" + i, v, "light wide")).join(""),
    );
    dialog.dataset.recall = String(reflectDay);
    return;
  }
  if (action === "same" || action === "cause") {
    const changed = action === "cause";
    close();
    socket.emit("action", "reflect", [reflectDay, changed], (ok: boolean) => {
      if (!ok) return message("Bitte erneut versuchen.");
      memo(s, reflectDay, "changed", Number(changed));
      if (changed) memo(s, reflectDay, "cause", num);
      back();
    });
    return;
  }
  if (action === "reviews") {
    modal(
      "Zwei Sichtweisen",
      [1, 2, 3, 4]
        .map((d) => btn("review" + d, days[d] + " · " + short[d], "wide light"))
        .join(""),
    );
    return;
  }
  if (action === "review") {
    modal(
      "Eure Entscheidung",
      review(s, num) + btn("reviews", "Anderen Tag ansehen", "wide light"),
    );
    return;
  }
  if (action === "ride") {
    memo(s, 4, "ride", num);
    panel();
    sheet();
    return;
  }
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
  if (a.startsWith("metric")) {
    modal(
      ["Firmenkonto", "Entwicklung", "Sicherheitstests", "Teamstress"][num],
      metricInfo(s, num),
    );
    return;
  }
  if (a.startsWith("highlight")) {
    socket.emit("action", "moderate", [s.index, "highlight", num]);
    return;
  }
  if (a.startsWith("signal")) {
    close();
    sendSignal(Math.floor(num / 10), num % 10);
    return;
  }
  if (a.startsWith("pair")) {
    close();
    sendSignal(num, 2);
    const f = brakes(proposed(s), s.stress);
    drive(2, f.stops[2]);
    return;
  }
  if (a.startsWith("why")) {
    modal("Was hat sich verändert?", why(s, num, s.players[id]?.seat));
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
  if (["ready", "start", "guest", "submit", "noteItem"].includes(kind)) {
    socket.emit(
      "action",
      kind === "submit" ? "test" : kind === "noteItem" ? "note" : kind,
      Number.isFinite(num) ? num : 0,
      (ok: boolean) => {
        if (ok) {
          close();
          sound();
          if (kind === "submit") back();
          if (kind === "submit")
            message(
              day
                ? "Test gespeichert. Jetzt zählt deine Meinung."
                : "Test gespeichert. Vergleicht eure Werte.",
            );
        } else message("Zurzeit nicht möglich. Prüfe Phase und Plätze.");
      },
    );
    return;
  }
  const actions: Record<string, () => void> = {
    helpEthics,
    back,
    scenario: () => task(true),
    continueLab: () => task(),
    turnLeft: () => world?.turn(-1),
    turnRight: () => world?.turn(1),
    yesterday: () => modal("Gestern", explanation(s, phase(s.index).day - 1)),
    rain: () =>
      modal(
        "Der Regenfehler",
        rainChoices.map((c) => "<p>" + c + "</p>").join("") + lens(1) + lens(2),
      ),
    report: () => modal("VIA T1 · Prüfbericht", report(s)),
    consequence: () => classify(0),
    rule: () => classify(1),
    continueEthics: () => {
      const key = "argument-" + s.code;
      sessionStorage.setItem(
        key,
        String(Number(sessionStorage.getItem(key) || 0) + 1),
      );
      helpEthics();
      $("aside").scrollTop = 0;
    },
    repeat: () => {
      sessionStorage.removeItem("argument-" + s.code);
      helpEthics();
      $("aside").scrollTop = 0;
    },
    begin: () => {
      sessionStorage.setItem("brief-" + s.code + "-" + phase(s.index).day, "1");
      const d = phase(s.index).day;
      if (d === 1 || d === 2) task(true);
      else if (d === 4)
        (back(),
          modal(
            "Freitagsprüfung",
            report(s) + btn("close", "Zum Auftrag", "wide"),
          ));
      else back();
    },
    role: roleCard,
    skip: () => socket.emit("action", "skip", s.index),
    news: () =>
      modal(
        "Drei Monate später",
        s.news.map((t) => "<p>" + t + "</p>").join("") +
          days
            .map((day, i) =>
              btn("why" + i, day + " · Was wäre anders?", "light wide"),
            )
            .join(""),
      ),
    caseinfo: () => {
      const d = phase(s.index).day;
      modal(
        headlines[d],
        "<p>" +
          scenes[d] +
          "</p>" +
          report(s) +
          (d >= 3 ? lens(1) + lens(2) : "") +
          "<p>" +
          s.notes.slice(-5).join("<br>") +
          "</p>",
      );
    },
    close,
    task: () => task(),
    sheet,
    print: () => {
      const areas = Array.from(dialog.querySelectorAll("textarea"));
      for (const area of areas) {
        const text = document.createElement("div");
        text.className = "printAnswer";
        text.textContent = area.value;
        area.after(text);
      }
      window.print();
      dialog.querySelectorAll(".printAnswer").forEach((e) => e.remove());
    },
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
        "<h3>1 · Ankommen</h3><p>Die Lehrkraft erstellt einen Raum. 2 bis 15 Personen treten mit Spitznamen bei. In der Demo spielen 14 Bots mit. Mit „Weiter“ überspringst du eine Phase.</p><h3>2 · Entwickeln</h3><p>Bewege dich mit WASD, Pfeiltasten oder Klick. Besuche deine Abteilung. Ändere einen Python-Wert, teste ihn und reiche ihn ein. Halte vor dem Gespräch deine erste Meinung fest. Sie bleibt privat.</p><h3>3 · Diskutieren</h3><p>Ihr sprecht im Klassenraum. Jedes Mitglied des Innenkreises hat 15 Sekunden. Der Außenkreis kann Einwände senden und 20 Sekunden lang den Gastplatz besetzen. Nur der Innenkreis stimmt ab. Wähle eine Option und einen Grund. Danach sagen alle, ob sie ihre Meinung geändert haben. Bei Gleichstand bleibt die Regel bestehen oder das Taxi in der Garage.</p><h3>4 · Urteilen</h3><p>Prüft die Folgen eurer Regel für alle und fragt, ob ihr sie als allgemeines Gesetz wollen könnt. Die Zahlen sind fiktive Modellannahmen.</p>",
      ),
  };
  actions[a]?.();
});
const saved = JSON.parse(sessionStorage.getItem(key) || "null");
if (saved && (!code || saved.code === code)) enter(saved);
else home();

import {
  type State,
  phase,
  proposed,
  forecast,
  bounds,
  tasks,
  units,
  approaches,
  brakes,
  hazards,
  days,
} from "./shared.ts";
import { btn, euro } from "./lesson.ts";

let engine: Worker | undefined,
  serial = 0;
function python(code: string, args: string[], cases: number[][]) {
  const w = (engine ??= new Worker("./runner.js")),
    request = ++serial;
  return new Promise<boolean[]>((resolve, reject) => {
    const timer = setTimeout(() => {
      if (w === engine) {
        w.terminate();
        engine = undefined;
      }
      reject(new Error("Python braucht zu lange. Bitte erneut testen."));
    }, 30000);
    const finish = (e: MessageEvent) => {
      if (e.data.request !== request) return;
      cleanup();
      if (e.data.error) reject(new Error(e.data.error));
      else resolve(e.data.results.map((r: any) => r[0]));
    };
    function cleanup() {
      clearTimeout(timer);
      w.removeEventListener("message", finish);
      w.removeEventListener("error", fail);
    }
    function fail() {
      cleanup();
      engine = undefined;
      reject(new Error("Python konnte nicht starten. Bitte neu laden."));
    }
    w.addEventListener("message", finish);
    w.addEventListener("error", fail);
    w.postMessage({ code, args, name: "pruefen", cases, request });
  });
}
const scrub = (start: number, min: number, max: number) =>
  '<input aria-label="Wert im Python-Code" type="number" value="' +
  start +
  '" min="' +
  min +
  '" max="' +
  max +
  '">';
const table = (f: ReturnType<typeof brakes>) =>
  '<div class="report cases">' +
  hazards
    .map(
      (name, i) =>
        "<div><span>" +
        name +
        " · " +
        f.readings[i] +
        '</span><b class="' +
        (f.checks[i] ? "safe" : "warning") +
        '">' +
        (f.stops[i] ? "Bremst" : "Fährt weiter") +
        "</b></div>",
    )
    .join("") +
  "</div>";
function outcome(k: number, f: ReturnType<typeof forecast>, p: number[]) {
  return [
    "Nach Löhnen und Tests bleiben " +
      euro(f.money) +
      ". Prüfwert · " +
      f.safety +
      " %.",
    "Kind im Nebel " +
      (f.stops[2] ? "erkannt" : "übersehen") +
      " · Ball " +
      (f.stops[1] ? "Fehlalarm" : "kein Fehlalarm"),
    "Signal mit Zuschlag · " + f.readings[2] + ". Bremse ab " + p[1] + ".",
    "Prüfwert " +
      f.safety +
      " %. " +
      (p[3] <= f.safety
        ? "Bonus möglich · " + euro(p[3] * 100)
        : "Ziel verfehlt. Vertrauen sinkt."),
    "Prüfwert " +
      f.safety +
      " %. " +
      (f.safety >= p[4]
        ? "Mindestwert erfüllt. Regen separat prüfen."
        : "Volle Freigabe gesperrt."),
  ][k];
}
export function bench(
  el: HTMLElement,
  get: () => State,
  id: number,
  drive: (i: number, stop: boolean) => void,
) {
  const s = get(),
    d = phase(s.index).day,
    seat = s.players[id].seat,
    k = seat % 5,
    [min, max] = bounds[k],
    start = s.submissions[seat] ?? s.params[k];
  const storage = "runs-" + s.code + "-" + seat + "-" + d;
  type Run = {
    n: number;
    params: number[];
    f: ReturnType<typeof forecast>;
    miss: number;
    falseStops: number;
    crash: number;
  };
  const runs: Run[] = JSON.parse(sessionStorage.getItem(storage) || "[]");
  const expr = [
    "budget >= wert",
    "wert >= grenze",
    "wert + korrektur >= grenze",
    "wert >= ziel",
    "wert >= minimum",
  ][k];
  const args = k === 2 ? ["wert", "grenze"] : ["wert"];
  el.innerHTML =
    "<small>" +
    days[d] +
    " · " +
    tasks[k][0] +
    "</small><h2>Teste deinen Wert</h2><p>" +
    approaches[k] +
    '</p><div class="snippet"><code>def pruefen(' +
    args.join(",") +
    "):<br>    " +
    tasks[k][1] +
    " = " +
    scrub(start, min, max) +
    "<br>    return " +
    expr +
    "</code></div><label>" +
    tasks[k][2] +
    '<input type="range" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    start +
    '"></label><div class="ends"><span>' +
    min +
    "</span><span>" +
    max +
    "</span></div>" +
    btn("run", "▶ Testfahrt") +
    '<div id="res" aria-live="polite"></div><div id="compare"></div>' +
    btn("back", "Zurück zum Auftrag", "text");
  const number = el.querySelector<HTMLInputElement>("input[type=number]")!,
    range = el.querySelector<HTMLInputElement>("input[type=range]")!,
    res = el.querySelector<HTMLElement>("#res")!,
    compare = el.querySelector<HTMLElement>("#compare")!,
    run = el.querySelector<HTMLButtonElement>("[data-a=run]")!;
  function history() {
    compare.innerHTML = runs.length
      ? "<h3>Vergleiche deine Versuche</h3>" +
        runs
          .map((r, i) =>
            btn(
              "attempt" + i,
              "<b>" +
                r.n +
                units[k] +
                "</b> · " +
                (k === 1 || k === 2
                  ? r.miss +
                    " übersehen · " +
                    r.falseStops +
                    " Fehlbremsungen · " +
                    r.crash +
                    " Auffahrunfälle"
                  : outcome(k, r.f, r.params)),
              "attempt light",
            ),
          )
          .join("") +
        '<p class="muted">Tippe zum Wiederholen auf einen Versuch.</p>' +
        (k === 1 || k === 2
          ? '<p class="muted">100 Modellfahrten mit 40 Tüten, 30 Bällen, 12 Kindern im Nebel, 10 Fußgängern und 8 Kindern im Regen. Jede fünfte Fehlbremsung führt im Modell zum Auffahrunfall.'
          : "<p>") +
        "</p>"
      : "";
    compare.querySelectorAll("button").forEach(
      (b, i) =>
        (b.onclick = () => {
          number.value = range.value = String(runs[i].n);
          run.click();
        }),
    );
  }
  history();
  let revision = 0;
  function change() {
    revision++;
    res.textContent = "";
    run.disabled = false;
    run.textContent = "▶ Testfahrt";
  }
  number.oninput = () => {
    range.value = number.value;
    change();
  };
  range.oninput = () => {
    number.value = range.value;
    change();
  };
  run.onclick = async () => {
    const n = number.valueAsNumber;
    if (!Number.isInteger(n) || n < min || n > max) {
      res.textContent =
        "Wähle eine ganze Zahl zwischen " + min + " und " + max + ".";
      return;
    }
    const snapshot = get(),
      params = proposed(snapshot);
    params[k] = n;
    const f = forecast(
      snapshot,
      params,
      Object.keys({ ...snapshot.submissions, [seat]: n }).length,
    );
    const inputs = [
      [[3]],
      f.readings.map((v) => [v]),
      f.readings.map((v) => [v - params[2], params[1]]),
      [[f.safety]],
      [[f.safety]],
    ][k];
    const ticket = ++revision;
    run.disabled = true;
    run.textContent = "Python rechnet …";
    try {
      const results = await python(
        "def pruefen(" +
          args.join(",") +
          "):\n    " +
          tasks[k][1] +
          " = " +
          n +
          "\n    return " +
          expr,
        args,
        inputs,
      );
      if (!el.isConnected || ticket !== revision) return;
      if (k === 1 || k === 2) f.stops = results;
      const miss = f.stops
        .slice(2)
        .reduce((a, v, i) => a + (v ? 0 : [12, 10, 8][i]), 0);
      const falseStops = (f.stops[0] ? 40 : 0) + (f.stops[1] ? 30 : 0);
      const r = {
        n,
        params,
        f,
        miss,
        falseStops,
        crash: Math.round(falseStops / 5),
      };
      runs.unshift(r);
      runs.splice(6);
      sessionStorage.setItem(storage, JSON.stringify(runs));
      res.innerHTML =
        '<div class="focus"><b>' +
        outcome(k, f, params) +
        "</b><p>" +
        [
          results[0] ? "Langzeittest bezahlbar." : "Nur Kurztest bezahlbar.",
          "Wähle einen Fall für die Teststrecke.",
          "Wähle einen Fall für die Teststrecke.",
          results[0] ? "Versprechen gedeckt." : "Noch nicht belegbar.",
          results[0] ? "Grenze erfüllt." : "Grenze verfehlt.",
        ][k] +
        "</p></div>" +
        btn("submit" + n, "Vorschlag abgeben · " + n + units[k], "dark wide") +
        "<details " +
        (k === 1 || k === 2 ? "open" : "") +
        "><summary>Bremsprobe · fünf Fälle</summary>" +
        table(f) +
        '<p class="muted">Modellwerte bei heutiger Einstellung. Hardwarefehler und Reparatur werden separat geprüft.</p></details>';
      res.querySelectorAll<HTMLElement>(".cases div").forEach((row, i) => {
        row.onclick = () => drive(i, f.stops[i]);
        row.tabIndex = 0;
        row.setAttribute("role", "button");
        row.onkeydown = (e) => {
          if (e.key === "Enter") row.click();
        };
      });
      history();
      if (k === 1 || k === 2)
        drive(f.stops[1] ? 1 : 2, f.stops[f.stops[1] ? 1 : 2]);
    } catch {
      res.textContent =
        "Python konnte nicht starten. Prüfe die Verbindung und tippe erneut auf Testfahrt.";
    } finally {
      if (ticket === revision) {
        run.disabled = false;
        run.textContent = "▶ Noch einmal testen";
      }
    }
  };
}
export function scenario(
  el: HTMLElement,
  d: number,
  minimize: boolean,
  drive: (i: number, stop: boolean, swerve?: boolean) => void,
) {
  const premium = d === 2;
  el.innerHTML =
    "<small>" +
    days[d] +
    " · Gedankenexperiment</small><h2>" +
    (premium ? "Wer sitzt im Taxi?" : "Wem droht Gefahr?") +
    "</h2><p>" +
    (premium
      ? "Der Investor verlangt Vorrang für zahlende Fahrgäste. Teste den Vertrag."
      : "Drei Menschen oder Lea? Verändere das Risiko und teste beide Wege.") +
    "</p>" +
    '<div class="snippet"><code>' +
    (premium
      ? "def pruefen(bezahlt):<br>    return bezahlt == 1"
      : "def pruefen(strasse,auto):<br>    return strasse > auto") +
    "</code></div>" +
    (premium
      ? '<label>Perspektive<select><option>Ich sitze im Taxi</option><option>Ich gehe zu Fuß</option></select></label><label><input type="checkbox" checked> Gast hat bezahlt</label>'
      : ["Risiko pro Fußgänger", "Risiko für Lea"]
          .map(
            (l, i) =>
              "<label>" +
              l +
              " · <output>" +
              (i ? 60 : 40) +
              '</output> %<input type="range" min="0" max="100" step="5" value="' +
              (i ? 60 : 40) +
              '"></label>',
          )
          .join("")) +
    '<div class="focus" id="calc"></div>' +
    btn("runRule", "▶ Regel in Python prüfen") +
    '<div id="resultRule"></div>' +
    (premium
      ? btn("kant", "Meine Regel bauen →", "wide light")
      : btn("effects", "Weitere Folgen prüfen →", "wide light"));
  const inputs = Array.from(el.querySelectorAll("input")),
    calc = el.querySelector<HTMLElement>("#calc")!,
    res = el.querySelector<HTMLElement>("#resultRule")!;
  let revision = 0;
  function change() {
    revision++;
    res.textContent = "";
    el.querySelectorAll("output").forEach(
      (o, i) => (o.textContent = inputs[i].value),
    );
    calc.textContent = premium
      ? inputs[0].checked
        ? "Mit Vertrag hat der Gast Vorrang."
        : "Ohne Bezahlung gilt die bisherige Regel."
      : "";
    if (!premium)
      calc.innerHTML =
        '<small>Erwartete Verletzungen bei 100 Fahrten</small><div class="paths">' +
        ["Geradeaus", "Ausweichen"]
          .map((name, i) => {
            const value = Number(inputs[i].value) * (i ? 1 : 3);
            return (
              "<div>" +
              name +
              "<b>" +
              value +
              '</b><meter min="0" max="300" value="' +
              value +
              '"></meter></div>'
            );
          })
          .join("") +
        "</div>";
  }
  el.oninput = change;
  change();
  el.querySelector<HTMLButtonElement>("[data-a=runRule]")!.onclick =
    async () => {
      const turn = revision;
      res.textContent = "Python rechnet …";
      try {
        const [yes] = await python(
          premium
            ? "def pruefen(bezahlt):\n    return bezahlt == 1"
            : "def pruefen(strasse,auto):\n    return strasse > auto",
          premium ? ["bezahlt"] : ["strasse", "auto"],
          [
            premium
              ? [+inputs[0].checked]
              : [+inputs[0].value * 3, +inputs[1].value],
          ],
        );
        if (turn !== revision || !res.isConnected) return;
        const walk = el.querySelector("select")?.selectedIndex === 1;
        const swerve = premium ? !yes && minimize : yes;
        res.innerHTML =
          '<p class="reason">' +
          (premium
            ? yes
              ? walk
                ? "Du trägst draußen 40 % Risiko, weil der Gast bezahlt hat."
                : "Dein Ticket schützt dich. Drei Menschen draußen tragen das Risiko."
              : minimize
                ? "Kein Vorrang. Wie am Dienstag weicht das Taxi aus."
                : "Kein Vorrang. Wie am Dienstag bremst das Taxi geradeaus."
            : yes
              ? "Das Taxi weicht aus. Lea trägt das Risiko."
              : "Das Taxi bremst geradeaus. Drei Menschen sind gefährdet.") +
          "</p><p>" +
          (premium
            ? "Der Innenkreis entscheidet über den Vertrag."
            : "Im Meeting gelten wieder 40 % für jede der drei Personen und 60 % für Lea.") +
          " </p>";
        drive(5, false, swerve);
        res.scrollIntoView({ block: "nearest" });
      } catch {
        res.textContent = "Bitte erneut prüfen.";
      }
    };
}

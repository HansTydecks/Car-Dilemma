import Phaser from "phaser";
import {
  type State,
  desks,
  names,
  places,
  colors,
  free,
  phase,
  inside,
  approach,
  footprint,
  station,
} from "./shared.ts";
export const hair = [
  "#47271d",
  "#e09032",
  "#202f3b",
  "#793725",
  "#e3c782",
  "#402f46",
];
const point = (x: number, y: number) => [
  572 + 27 * (x - y),
  166 + 13.5 * (x + y),
];
function route(x: number, y: number, a: number, b: number) {
  const todo = [{ x, y, path: [] as number[][] }],
    seen = new Set<string>();
  while (todo.length) {
    const n = todo.shift()!,
      key = n.x + "," + n.y;
    if (seen.has(key)) continue;
    seen.add(key);
    if (n.x === a && n.y === b) return n.path;
    for (const [i, j] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ])
      if (free(n.x + i, n.y + j))
        todo.push({
          x: n.x + i,
          y: n.y + j,
          path: [...n.path, [n.x + i, n.y + j]],
        });
  }
  return [];
}
export function office(
  parent: HTMLElement,
  get: () => State,
  id: number,
  move: (v: number[]) => void,
  visit: (i: number) => void,
  arrive: (i: number) => void,
  elapsedTime: () => number,
) {
  let zoom = 1,
    path: number[][] = [],
    last = 0,
    target = -1;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bubbles = new Map<number, [string, number]>();
  const layer = document.createElement("canvas");
  layer.width = 1280;
  layer.height = 800;
  let c = layer.getContext("2d")!;
  function poly(col: string, ...ps: number[][]) {
    c.beginPath();
    ps.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    col: string,
    r = 0,
  ) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = col;
    c.fill();
  }
  function dot(x: number, y: number, r: number, col: string, h = r) {
    c.beginPath();
    c.ellipse(x, y, r, h, 0, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
  }
  function label(
    x: number,
    y: number,
    str: string,
    col = "#153e42",
    size = 14,
  ) {
    c.font = "800 " + size + "px Manrope Variable, sans-serif";
    const w = c.measureText(str).width + 18;
    rect(x - w / 2, y - 17, w, 24, col, 9);
    c.fillStyle = "white";
    c.textAlign = "center";
    c.fillText(str, x, y);
  }
  const model = new Image();
  model.src = "./lab-taxi.svg";
  function light(x: number, y: number, w: number, h: number, tint: string) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, tint);
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  const taxi = new Image();
  taxi.src = "./prototyp.svg";
  function block(
    x: number,
    y: number,
    w: number,
    h: number,
    z: number,
    rise: number,
    top: string,
    front: string,
    side: string,
  ) {
    const at = (a: number, b: number, up: number) => {
      const [u, v] = point(a, b);
      return [u, v - up];
    };
    const t = z + rise;
    const A = at(x, y, t),
      B = at(x + w, y, t),
      C = at(x + w, y + h, t),
      D = at(x, y + h, t);
    poly(front, D, C, at(x + w, y + h, z), at(x, y + h, z));
    poly(side, B, C, at(x + w, y + h, z), at(x + w, y, z));
    poly(top, A, B, C, D);
  }
  function lab() {
    c.clearRect(0, 0, 1280, 800);
    light(612, 466, 635, 320, "#13344966");
    c.save();
    c.shadowColor = "#172d3a44";
    c.shadowBlur = 27;
    c.shadowOffsetY = 17;
    block(-0.5, -0.5, 25, 20, -21, 21, "#e1e6e1", "#899b9f", "#627781");
    c.restore();
    for (let x = 0; x < 25; x += 5)
      for (let y = 0; y < 20; y += 5)
        block(
          x - 0.49,
          y - 0.49,
          4.96,
          4.96,
          0,
          0,
          (x + y) % 10 === 0 ? "#dbdcd4" : "#e0e1da",
          "",
          "",
        );
    for (let i = 0; i < 5; i++) {
      const v = 1 + i * 3.6;
      poly(
        "#fff4c284",
        point(0, v),
        point(0, v + 3),
        point(8, v + 4.1),
        point(8, v + 1.1),
      );
      poly(
        "#7a8a921e",
        point(0, v + 1.5),
        point(0, v + 1.62),
        point(8, v + 2.72),
        point(8, v + 2.6),
      );
    }
    block(-0.5, -0.5, 25, 0.22, 0, 128, "#60777c", "#789398", "#7e9799");
    block(-0.5, -0.5, 0.22, 20, 0, 128, "#889a9d", "#657c80", "#ddd5c1");
    block(-0.4, -0.23, 24.9, 0.14, 0, 10, "#b2c2bf", "#486370", "#284a54");
    block(-0.4, -0.23, 24.9, 0.14, 110, 5, "#abc3c4", "#415f68", "#304a54");
    for (let i = 0; i < 25; i += 8)
      block(i, -0.18, 0.19, 0.26, 0, 125, "#d7e4dc", "#9ab0b1", "#526971");
    for (let i = 0; i < 5; i++) {
      block(
        -0.25,
        1 + i * 3.6,
        0.15,
        3.35,
        29,
        81,
        "#7b939b",
        "#5f7c82",
        "#8baeb9",
      );
      block(
        -0.09,
        1.08 + i * 3.6,
        0.06,
        3.14,
        36,
        68,
        "#def4ff",
        "#c6e4ed",
        "#eafbff",
      );
      block(
        -0.09,
        1.08 + i * 3.6,
        0.06,
        3.14,
        35,
        18,
        "#c7e3ed",
        "#c6e4ed",
        "#bddde5",
      );
      block(
        -0.15,
        1 + i * 3.6,
        0.28,
        3.35,
        26,
        4,
        "#fff",
        "#8aa0a9",
        "#8aa0a9",
      );
      block(
        -0.02,
        2.6 + i * 3.6,
        0.09,
        0.09,
        32,
        74,
        "#bad0ce",
        "#658892",
        "#92a9ac",
      );
      block(
        -0.02,
        1.08 + i * 3.6,
        0.09,
        3.14,
        78,
        3,
        "#e6f4f1",
        "#658892",
        "#92a9ac",
      );
      light(
        ...(point(1, 2.5 + i * 3.6) as [number, number]),
        104,
        58,
        "#fff6bc77",
      );
    }
    for (let i = 0; i < 3; i++) {
      block(
        2 + i * 7.5,
        -0.23,
        5.4,
        0.15,
        44,
        55,
        "#506770",
        "#2e505d",
        "#527985",
      );
      const [x, y] = point(4.7 + i * 7.5, -0.06);
      c.save();
      c.translate(x, y - 72);
      c.transform(1, 0.5, 0, 1, 0, 0);
      if (i === 0) {
        c.fillStyle = "#ebf6f7";
        c.font = "900 22px Manrope Variable";
        c.textAlign = "center";
        c.fillText("VIA   /   01", 0, 7);
      }
      if (i === 1) {
        rect(-71, -26, 142, 52, "#eff2e8");
        c.strokeStyle = "#487180";
        c.lineWidth = 2;
        c.stroke(
          new Path2D("M-51 9 V-3 L-31 -5 L-19 -17 H14 L32 -5 L51 0 V10 Z"),
        );
        for (const u of [-30, 30]) {
          dot(u, 9, 9, "#43626c");
          dot(u, 9, 5, "#eee");
        }
        rect(-12, -14, 3, 10, "#527680");
      }
      if (i === 2) {
        for (let j = 0; j < 7; j++) {
          rect(-60 + 18 * j, -12, 5, 27, j < 3 ? "#ffc169" : "#bcd5d3", 2);
          rect(-62 + 18 * j, 0, 9, 18, j < 3 ? "#cd6032" : "#4c9798", 3);
          dot(-58 + 18 * j, -11, 5, "#d2dee1");
        }
      }
      rect(-49, -39, 98, 6, "#354e53", 3);
      c.shadowColor = "#fff9ce";
      c.shadowBlur = 14;
      rect(-47, -36, 94, 4, "#fff7c0", 2);
      c.restore();
    }
    block(0, 8.85, 24, 0.09, 0, 0, "#f3bb35", "", "");
    block(0, 9.23, 24, 0.09, 0, 0, "#fff", "", "");
  }
  function bench(i: number, progress: number) {
    const [x, y] = desks[i],
      [a, b] = point(x, y),
      [w, h] = footprint(i);
    const X = x - w - 0.5,
      Y = y - h - 0.5;
    light(a + 8, b + 12, i === 5 ? 168 : 132, i === 5 ? 77 : 56, "#122c3d89");
    if (i === 5) {
      block(X, Y, 7, 5, 0, 5, "#546771", "#2b444e", "#374e56");
      for (let j = 0; j < 7; j++)
        block(
          X + j,
          Y + 4.6,
          0.56,
          0.18,
          5,
          1,
          "#ffcb43",
          "#e4a126",
          "#bc871c",
        );
      for (const j of [-1, 1])
        block(
          x - 3,
          y + j * 1.35,
          6,
          0.45,
          5,
          8,
          "#899fa3",
          "#324450",
          "#273841",
        );
      block(
        X + 0.1,
        Y + 0.15,
        1.4,
        0.85,
        5,
        37,
        "#f8a150",
        "#bf5132",
        "#963b29",
      );
      for (let z = 12; z < 40; z += 9)
        block(
          X + 0.22,
          Y + 1,
          1.14,
          0.06,
          z,
          2,
          "#ced4cd",
          "#e5e5df",
          "#866042",
        );
      light(a, b, 116, 48, "#041220c9");
      if (model.naturalWidth) c.drawImage(model, a - 104, b - 114, 216, 151);
      rect(a - 48, b + 46, 96, 7, "#20343b", 4);
      if (progress)
        rect(a - 47, b + 47, (94 * progress) / 100, 5, "#ffb93d", 3);
      return;
    }
    const col = colors[i];
    block(X, Y, 5, 3, 0, 1, "#203f451c", "#bac9cd", "#bac9cd");
    for (const k of [-2, 1.8])
      block(x + k, y - 1, 0.24, 1.48, 0, 35, "#87a0a8", "#48616a", "#32464f");
    block(X, y - 1.42, 5, 1.98, 33, 7, "#f1cd9b", "#cc9762", "#ae8051");
    block(X, y + 0.55, 5, 0.05, 30, 4, col, col, col);
    block(
      x - 2.45,
      y - 0.95,
      0.84,
      1.32,
      2,
      29,
      "#53636a",
      "#eae6d9",
      "#84969b",
    );
    for (let j = 0; j < 2; j++)
      block(
        x - 2.28,
        y + 0.38,
        0.5,
        0.06,
        12 + j * 10,
        2,
        "#394d51",
        "#6e8385",
        "#556973",
      );
    for (const j of [-1.6, 0, 1.6]) {
      const u = x + j;
      block(
        u - 0.44,
        y - 0.85,
        0.88,
        0.49,
        40,
        4,
        "#788d93",
        "#384e56",
        "#435561",
      );
      block(
        u - 0.08,
        y - 0.72,
        0.16,
        0.12,
        42,
        16,
        "#4e646a",
        "#38474d",
        "#293d45",
      );
      const [px, py] = point(u, y - 0.72);
      c.save();
      light(px + 5, py - 40, 25, 9, "#20344388");
      c.translate(px, py - 65);
      c.transform(1, 0.5, 0, 1, 0, 0);
      rect(-19, -14, 38, 28, "#243944", 3);
      rect(-16, -11, 32, 21, "#375d70", 1);
      if (i === 0 || i === 3) {
        for (let q = 0; q < 5; q++) {
          const h = 4 + (i === 0 ? q : 4 - q) * 3;
          rect(-13 + q * 5, 7 - h, 3, h, "#94dae0");
        }
      } else if (i === 2) {
        dot(0, 0, 9, "#73dbd5", 7);
        dot(0, 0, 7, "#375d70", 5);
        dot(3, 0, 2, "#fecf70");
      } else
        for (let l = 0; l < 4; l++)
          rect(
            -13,
            -8 + l * 4,
            11 + ((l + i) % 4) * 4,
            1.8,
            l === 1 ? "#ffd27a" : "#93e3df",
          );
      c.restore();
      block(
        u - 0.53,
        y - 0.06,
        1.04,
        0.38,
        40,
        2,
        "#445760",
        "#32434e",
        "#223640",
      );
      block(u - 0.46, y + 0.59, 0.92, 0.78, 15, 7, col, "#364c54", "#24363e");
      block(u - 0.46, y + 1.23, 0.92, 0.17, 14, 30, col, col, "#293b49");
    }
  }
  function conference() {
    c.clearRect(0, 0, 1280, 800);
    rect(48, 38, 1184, 722, "#b1bfc0", 38);
    rect(48, 25, 1184, 719, "#233e4a", 38);
    rect(68, 47, 1144, 675, "#355363", 26);
    for (let j = 0; j < 9; j++) {
      rect(90 + j * 128, 62, 70, 6, "#9cc0c5", 3);
      rect(90 + j * 128, 700, 70, 6, "#9cc0c5", 3);
    }
    dot(640, 412, 475, "#466874", 263);
    dot(640, 412, 468, "#293f4c", 256);
    dot(640, 412, 288, "#628b8b", 169);
    dot(640, 412, 283, "#376661", 164);
    dot(640, 421, 150, "#23343b", 86);
    dot(640, 402, 150, "#ae7547", 86);
    dot(640, 392, 150, "#efc892", 86);
    rect(571, 372, 138, 39, "#36484b", 9);
    label(640, 399, "VIA  /  05", "#36484b", 18);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      dot(640 + 120 * Math.cos(a), 392 + 58 * Math.sin(a), 6, "#765437", 4);
    }
  }
  function replay(s: State, time: number) {
    const avoid = s.policy === "Schaden minimieren";
    rect(65, 75, 1150, 660, "#e5e9e9", 40);
    label(
      640,
      153,
      s.release === "Freigabe verweigern"
        ? "Simulation ohne Freigabe"
        : "Fahrbericht · Marktplatz",
      "#284655",
      24,
    );
    rect(65, 235, 1150, 310, "#4e616b");
    for (let i = 0; i < 11; i++) rect(90 + 105 * i, 383, 58, 7, "#d9e3df");
    for (let i = 0; i < 8; i++) rect(895, 244 + 38 * i, 133, 18, "#bac9c9");
    rect(605, 222, 412, 12, "#88969c", 4);
    const t = reduced ? 1 : Math.min(1, time / 3);
    const x = 135 + 490 * (1 - (1 - t) ** 2),
      y = 461 - (avoid ? 167 * t * t : 0);
    c.strokeStyle = "#ffcb36";
    c.lineWidth = 5;
    c.setLineDash([12, 10]);
    c.beginPath();
    c.moveTo(100, 461);
    c.quadraticCurveTo(585, 461, x, y);
    c.stroke();
    c.setLineDash([]);
    if (taxi.naturalWidth) {
      c.save();
      c.translate(x, y);
      c.rotate(avoid ? -0.26 * t : 0);
      c.drawImage(taxi, -108, -70, 216, 121);
      c.restore();
    }
    for (let i = 0; i < 3; i++)
      person(
        962 + (i - 1) * 53,
        474 + (i % 2) * 37,
        "",
        "#284656",
        i + 1,
        false,
        0,
        false,
        "",
      );
    label(640, 610, s.policy, "#173f43", 22);
    label(
      640,
      665,
      avoid ? "1 Fahrgast · 60 % Risiko" : "3 Menschen · je 40 % Risiko",
      "#526978",
      20,
    );
  }
  function person(
    a: number,
    b: number,
    name: string,
    col: string,
    look: number,
    moving: boolean,
    time: number,
    me: boolean,
    speech: string,
    sit = false,
    variant = 0,
  ) {
    c.save();
    c.translate(a, b);
    const scale = [1, 0.94, 1.1, 1.02, 0.96][variant % 5];
    c.scale(scale, scale);
    const style = (look + variant * 2) % 8;
    const step = moving && !reduced ? Math.sin(time / 65) * 5 : 0;
    c.save();
    c.translate(11, 2);
    c.transform(1, 0.22, 0, 1, 0, 0);
    dot(0, 0, 28, "#27404a28", 8);
    c.restore();
    dot(0, 0, 24, "#34180333", 9);
    if (me) {
      dot(0, 0, 30, "#fff6ca", 13);
      dot(0, 0, 26, "#ffb400", 10);
    }
    c.translate(0, (sit ? 6 : 0) - Math.abs(step) * 0.65);
    const skin = [
      "#edaa71",
      "#f4be8a",
      "#a35c36",
      "#78422d",
      "#efb47f",
      "#ce8550",
    ][look];
    for (const dir of [-1, 1]) {
      rect(dir * 7 - 5, -16, 11, 15 + dir * step, "#293948", 4);
      rect(dir * 7 - 8, -7 + dir * step, 15, 8, "#232e38", 4);
      rect(dir * 7 - 8, -2 + dir * step, 15, 3, "#fdf1cf", 2);
      rect(dir * 15 - 5, -35, 11, 18 + step * dir, col, 6);
      dot(
        dir * 15,
        -18 + step * dir + (sit && !reduced ? Math.sin(time / 130) * 2 : 0),
        5,
        skin,
      );
    }
    rect(-15, -39, 30, 27, col, 10);
    const shade = c.createLinearGradient(-14, -22, 14, -22);
    shade.addColorStop(0, "#ffffff33");
    shade.addColorStop(0.4, "#ffffff00");
    shade.addColorStop(1, "#130d284d");
    c.fillStyle = shade;
    c.beginPath();
    c.roundRect(-15, -39, 30, 27, 10);
    c.fill();
    poly("#fff6de", [-9, -34], [0, -23], [7, -34]);
    rect(5, -25, 7, 6, "#fff8df", 1);
    rect(6, -24, 5, 2, "#f3a717");
    for (const i of [-18, 18]) dot(i, -46, 5, skin, 6);
    dot(0, -49, 20, skin, 20);
    const cap = hair[look];
    if (style === 0 || style === 5) {
      rect(-22, -67, 9, 38, cap, 6);
      rect(14, -66, 10, 37, cap, 6);
    }
    if (style === 7) {
      dot(0, -37, 14, cap, 10);
      dot(0, -41, 10, skin, 6);
    }
    if (style === 1 || style === 5) dot(15, -67, 10, cap);
    dot(0, -61, 21, cap, 12);
    dot(15, -55, 7, cap, 12);
    if (style === 2 || style === 6)
      for (let i = 0; i < 5; i++)
        dot(-15 + i * 8, -65 + Math.abs(2 - i) * 2, 8, cap);
    if (style === 4) {
      dot(0, -63, 21, "#e2a330", 12);
      rect(-26, -62, 48, 7, "#ffca4f", 3);
    }
    if (style === 6) {
      rect(-25, -56, 8, 19, "#38404c", 4);
      rect(16, -56, 8, 19, "#38404c", 4);
    }
    if (variant % 3 === 0) rect(-12, -27, 4, 14, "#f6ead0", 1);
    if (variant % 3 === 1) rect(-14, -16, 28, 4, "#e4b54a", 1);
    dot(-10, -67, 7, "#ffffff24", 3);
    for (const i of [-10, 5]) {
      if (style === 0 || style === 3) {
        dot(i, -46, 7, "#253537");
        dot(i, -46, 5.5, skin);
      }
      dot(i, -46, 2.4, "#251f22", 3.3);
      dot(i - 0.6, -47, 1, "white");
      dot(i, -40, 3, "#e26f5444", 2);
    }
    if (style === 0 || style === 3) rect(-4, -47, 4, 2, "#253537");
    c.beginPath();
    c.arc(-3, -40, 4, 0.2, 2.92);
    c.strokeStyle = "#73392c";
    c.lineWidth = 1.6;
    c.stroke();
    if (me) {
      const y = -86 + (reduced ? 0 : Math.sin(time / 265) * 4);
      poly("#ffbd0b", [-10, y], [10, y], [0, y + 10]);
      label(0, y - 3, name === "Du" ? "DU" : "DU · " + name, "#123b3a", 17);
    } else if (name) label(0, -80, name, col, 14);
    c.restore();
    if (speech) talks.push([a, b - 122, speech]);
  }
  let talks: [number, number, string][] = [];
  const game = new Phaser.Game({
    parent,
    type: Phaser.CANVAS,
    transparent: true,
    width: 1280,
    height: 800,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    fps: { target: 30, forceSetTimeOut: true },
    scene: {
      create(this: Phaser.Scene) {
        const tex = this.textures.createCanvas("room", 1280, 800)!;
        this.add.image(0, 0, "room").setOrigin(0);
        const keys = this.input.keyboard!.addKeys(
          "W,A,S,D,UP,LEFT,RIGHT,DOWN",
          false,
        ) as any;
        const positions: number[][] = [];
        let stamp = -10;
        this.input.on("pointerdown", (ptr: Phaser.Input.Pointer) => {
          const s = get(),
            p = s.players[id];
          if (!p || !["Lobby", "Arbeit"].includes(phase(s.index).type)) return;
          const a = (ptr.worldX - 572) / 54 + (ptr.worldY - 166) / 27,
            b = (ptr.worldY - 166) / 27 - (ptr.worldX - 572) / 54;
          const x = Math.round(a),
            y = Math.round(b);
          let index = station(x, y);
          if (index < 0)
            index = desks.findIndex(([a, b], i) => {
              const [px, py] = point(a, b);
              const dx = ptr.worldX - px,
                dy = ptr.worldY - py - dx * 0.5;
              return i === 5
                ? Math.abs(dx) < 112 && dy < 0 && dy > -75
                : Math.abs(dx) < 70 && dy < 0 && dy > -73;
            });
          if (index >= 0) {
            visit(index);
            return;
          }
          if (free(x, y)) {
            target = -1;
            path = route(p.x, p.y, x, y);
          }
        });
        this.events.on("update", (time: number) => {
          const s = get(),
            p = phase(s.index),
            me = s.players[id],
            meet = !["Arbeit", "Lobby"].includes(p.type);
          const elapsed = elapsedTime();
          if (stamp !== s.index) {
            stamp = s.index;
            path = [];
            target = -1;
            positions.length = 0;
            c = layer.getContext("2d")!;
            if (meet) conference();
            else lab();
          }
          c = tex.context;
          c.clearRect(0, 0, 1280, 800);
          const cam = this.cameras.main;
          cam.setBounds(0, 0, 1280, 800);
          cam.setZoom(meet ? 1 : zoom);
          if (me && !meet)
            cam.centerOn(...(point(me.x, me.y) as [number, number]));
          else cam.centerOn(640, 400);
          if (s.news.length) {
            replay(s, Math.max(0, elapsed));
            tex.refresh();
            return;
          }
          c.drawImage(layer, 0, 0);
          talks = [];
          if (
            me &&
            !meet &&
            time - last > 150 &&
            !document.querySelector("dialog[open]")
          ) {
            const dx =
              +(keys.D.isDown || keys.RIGHT.isDown) -
              +(keys.LEFT.isDown || keys.A.isDown);
            const dy =
              +(keys.S.isDown || keys.DOWN.isDown) -
              +(keys.W.isDown || keys.UP.isDown);
            if (dx || dy) {
              path = [];
              target = -1;
            }
            if (target >= 0) {
              const [x, y] = approach(target);
              if (me.x === x && me.y === y) {
                arrive(target);
                target = -1;
              } else path = route(me.x, me.y, x, y);
            }
            const next =
              dx || dy ? [me.x + dx, me.y + (dx ? 0 : dy)] : path.shift();
            if (next && free(next[0], next[1])) {
              last = time;
              move(next);
            }
          }
          const guest =
            p.type === "Diskussion" ? s.queue[Math.floor(elapsed / 20)] : -1;
          const outer = s.players
            .map((_, i) => i)
            .filter((i) => !inside(s.players[i].seat, p.day));
          const atSeat = (n: number, inner: boolean) => {
            const a = (n * Math.PI) / (inner ? 3 : 5) + (inner ? 0.1 : 0.16);
            return [
              640 + Math.cos(a) * (inner ? 213 : 405),
              414 + Math.sin(a) * (inner ? 121 : 222),
            ];
          };
          if (meet) {
            const [a, b] = atSeat(5, true);
            if (!(guest >= 0)) {
              dot(a, b, 35, "#ffca50", 16);
              label(a, b - 24, "Gastplatz", "#82541b", 18);
            }
          }
          const items: { depth: number; draw: () => void }[] = [];
          if (!meet)
            desks.forEach(([x, y], i) =>
              items.push({
                depth: x + y + 0.1,
                draw: () => bench(i, s.progress),
              }),
            );
          s.players.forEach((u, i) => {
            const inner = inside(u.seat, p.day),
              k = inner ? u.seat % 5 : outer.indexOf(i);
            let x = u.x,
              y = u.y;
            if (u.bot && !meet) {
              const [a, b] = approach(u.seat % 5);
              x = a + 2 * (Math.floor(u.seat / 5) - 1);
              y = b + (reduced ? 0 : Math.max(0, Math.sin(time / 4600 + i)));
            }
            const dst = meet
              ? atSeat(guest === i ? 5 : k, inner || guest === i)
              : point(x, y);
            const old = positions[i] || dst;
            const moving = Math.hypot(old[0] - dst[0], old[1] - dst[1]) > 2;
            const [a, b] = (positions[i] = reduced
              ? dst
              : dst.map((v, j) => old[j] + (v - old[j]) * 0.55));
            const speaking =
              meet &&
              ((inner &&
                p.type === "Positionen" &&
                Math.floor(elapsed / 15) === k) ||
                guest === i);
            const ptr = this.input.activePointer,
              hover = Math.hypot(ptr.worldX - a, ptr.worldY - b + 40) < 30;
            const talk = bubbles.get(i);
            items.push({
              depth: meet ? b : x + y,
              draw: () => {
                if (meet) {
                  rect(
                    a - 24,
                    b - 38,
                    48,
                    42,
                    inner ? "#a0b7bc" : "#607e89",
                    12,
                  );
                  dot(a, b, 29, "#14293366", 13);
                }
                if (speaking) dot(a, b, 43, "#ffb813", 21);
                person(
                  a,
                  b,
                  (i === id || meet || hover ? u.name : "") +
                    (u.online || u.bot ? "" : " · offline"),
                  colors[u.seat % 5] || "#176168",
                  u.look,
                  moving,
                  time,
                  i === id,
                  talk && talk[1] > Date.now() ? talk[0] : "",
                  meet,
                  i,
                );
              },
            });
          });
          if (!meet && s.index >= 0) {
            const u = reduced
              ? 0
              : Math.max(
                  0,
                  Math.min(1, (elapsed - 12) / 7, (39 - elapsed) / 7),
                );
            const [a, b] = point(6 + 6 * u, 8 - 2 * u);
            items.push({
              depth: 14 + 3 * u,
              draw: () =>
                person(
                  a,
                  b,
                  "Martin",
                  "#244656",
                  0,
                  u > 0 && u < 1,
                  time,
                  false,
                  u === 1
                    ? [
                        "Freitag ist Abgabe!",
                        "Welche Regel testen wir?",
                        "8.000 € sichern unsere Löhne.",
                        "Wer prüft den Sensor?",
                        "Lea wartet auf uns.",
                      ][p.day]
                    : "",
                  false,
                  15,
                ),
            });
          }
          items.sort((a, b) => a.depth - b.depth).forEach((o) => o.draw());
          if (!meet && me && s.index >= 0) {
            const [x, y] = point(...(desks[me.seat % 5] as [number, number]));
            label(x, y - 111, "Dein Platz", "#133d46", 18);
            poly("#eaae14", [x - 9, y - 101], [x + 9, y - 101], [x, y - 90]);
          }
          for (const [x, y, t] of talks.slice(-1))
            label(
              Math.max(198, Math.min(1080, x)),
              Math.max(y, 38),
              t,
              "#1b3842",
              17,
            );
          tex.refresh();
        });
      },
    },
  });
  return {
    zoom: (n: number) => (zoom = Math.max(1, Math.min(2.5, zoom + n))),
    bubble: (i: number, msg: string) =>
      bubbles.set(i, [msg, Date.now() + 3500]),
    go: (i: number) => {
      if (desks[i]) target = i;
    },
    destroy: () => game.destroy(true),
  };
}

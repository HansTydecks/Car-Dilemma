import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { desks, colors } from "./shared.ts";

const ink = "#203545",
  steel = "#55707c",
  trim = "#bdd1d4",
  white = "#fff7df",
  gold = "#ffb416",
  oak = "#d59555",
  glass = "#24516a";
const palette = new Map<string, T.MeshStandardMaterial>();
const solid = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.72,
});
type Parent = T.Object3D;
export function group(p: Parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
function mesh(
  g: Parent,
  geo: T.BufferGeometry,
  c: string,
  x: number,
  y: number,
  z: number,
) {
  if (!palette.has(c)) palette.set(c, new T.MeshStandardMaterial({ color: c }));
  const m = new T.Mesh(geo, palette.get(c)!);
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
function box(
  g: Parent,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
  r = 0,
) {
  return mesh(
    g,
    r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
  );
}
function cyl(
  g: Parent,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  c: string,
  n = 16,
) {
  return mesh(g, new T.CylinderGeometry(r, r, h, n), c, x, y, z);
}
function ball(
  g: Parent,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
) {
  const m = mesh(g, new T.SphereGeometry(1, 12, 8), c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
// Bake rigid components together. Each moving limb keeps its own pivot.
function bake(g: T.Group) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    parts: T.BufferGeometry[] = [],
    items: T.Mesh[] = [];
  g.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material.map || o.material === solid)
      return;
    const b = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    b.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const a = new T.BufferAttribute(
        new Float32Array(b.attributes.position.count * 3),
        3,
      ),
      c = o.material.color;
    for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b);
    b.setAttribute("color", a);
    parts.push(b);
    items.push(o);
  });
  if (!parts.length) return;
  const m = new T.Mesh(mergeGeometries(parts), solid);
  m.castShadow = m.receiveShadow = true;
  items.forEach((o) => {
    o.removeFromParent();
    o.geometry.dispose();
  });
  parts.forEach((p) => p.dispose());
  g.add(m);
}
export function sign(
  g: Parent,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg = ink,
  fg = white,
  angle = 0,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const c = canvas.getContext("2d")!;
  c.fillStyle = bg;
  c.fillRect(0, 0, 512, 128);
  c.fillStyle = fg;
  c.font = "bold 80px sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, 256, 69, 470);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: t }),
  );
  m.position.set(x, y, z);
  m.rotation.y = angle;
  g.add(m);
  return m;
}
export function taxi(g: Parent) {
  const b = group(g);
  // chassis, sill, enamel panels
  box(b, 0, 0.49, 0, 5.48, 0.45, 2.38, ink, 0.18);
  box(b, 0, 0.92, 0, 5.74, 0.94, 2.5, gold, 0.3);
  box(b, 0.04, 1.26, 0, 5.35, 0.35, 2.42, "#ffca28", 0.17);
  // tapered greenhouse, sloping windscreen
  const canopy = new T.BoxGeometry(4.54, 1.06, 2.25),
    p = canopy.attributes.position;
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > 0) {
      p.setX(i, p.getX(i) * 0.685 - 0.16);
      p.setZ(i, p.getZ(i) * 0.82);
    }
  canopy.computeVertexNormals();
  mesh(b, canopy, glass, -0.19, 1.85, 0);
  box(b, -0.35, 2.4, 0, 3.35, 0.18, 2.02, gold, 0.09);
  for (const side of [-1, 1]) {
    const z = side * 1.24;
    box(b, 0, 0.89, z, 5.48, 0.17, 0.028, ink);
    for (let i = 0; i < 16; i++)
      box(
        b,
        -1.23 + i * 0.16,
        0.89 + (i % 2 ? 1 : -1) * 0.042,
        z * 1.02,
        0.16,
        0.085,
        0.03,
        white,
      );
    box(b, -0.32, 1.85, side * 1.028, 0.13, 1.13, 0.09, gold).rotation.x =
      -side * 0.19;
    for (const x of [-1.28, 0.02])
      box(b, x, 1.19, z, 0.29, 0.07, 0.07, ink, 0.03);
    for (const dir of [-1, 1]) {
      const x = dir * 1.82;
      for (const [offset, r, h, col] of [
        [0, 0.54, 0.39, "#192536"],
        [0.205, 0.34, 0.05, trim],
        [0.239, 0.215, 0.04, steel],
        [0.266, 0.105, 0.04, white],
      ] as const)
        cyl(b, x, 0.54, side * (1.17 + offset), r, h, col, 24).rotation.x =
          Math.PI / 2;
      box(
        b,
        dir * 2.83,
        1.05,
        side * 0.77,
        0.1,
        0.23,
        0.66,
        dir === 1 ? "#fffce2" : "#dd4938",
        0.05,
      );
      box(b, dir * 2.84, 0.64, 0, 0.12, 0.19, 1.55, ink, 0.05);
      box(b, dir * 2.91, 0.65, 0, 0.04, 0.16, 0.59, white);
    }
    box(b, 1.34, 1.52, side * 1.27, 0.28, 0.2, 0.39, ink, 0.08);
  }
  box(b, -0.38, 2.62, 0, 1.19, 0.4, 0.48, white, 0.08);
  sign(b, "TAXI", -0.38, 2.62, 0.249, 1.12, 0.38, ink, white);
  cyl(b, 0.68, 2.56, 0, 0.27, 0.15, ink);
  cyl(b, 0.68, 2.68, 0, 0.23, 0.12, "#5cc8d2");
  bake(b);
  return b;
}
export function chair(g: Parent, x: number, z: number, c: string, angle = 0) {
  const a = group(g, x, 0, z);
  a.rotation.y = angle;
  for (let i = 0; i < 3; i++)
    box(a, 0, 0.13, 0, 1, 0.09, 0.11, ink).rotation.y = (i * Math.PI) / 3;
  cyl(a, 0, 0.43, 0, 0.095, 0.64, steel, 8);
  box(a, 0, 0.76, 0, 1.03, 0.22, 0.89, c, 0.09);
  box(a, 0, 1.23, 0.42, 0.99, 0.93, 0.19, c, 0.095).rotation.x = 0.12;
  box(a, 0, 1.17, 0.54, 0.14, 0.8, 0.08, steel);
  bake(a);
  return a;
}
function desk(g: Parent, i: number) {
  const [x, z] = desks[i],
    a = group(g, x, 0, z),
    color = colors[i];
  for (const dir of [-1, 1]) {
    box(a, 2.08 * dir, 0.6, -0.38, 0.22, 1.2, 1.31, ink);
    box(a, 2.08 * dir, 0.075, -0.38, 0.46, 0.15, 1.5, steel);
  }
  box(a, 0, 1.28, -0.38, 4.95, 0.23, 1.67, "#e8b47d", 0.07);
  box(a, 0, 1.13, 0.37, 4.8, 0.12, 0.1, color);
  for (let k = -1; k <= 1; k++) {
    const seat = group(a, k * 1.55, 0, -0.7);
    box(seat, 0, 1.43, 0, 0.64, 0.06, 0.36, ink);
    box(seat, 0, 1.7, 0, 0.11, 0.52, 0.11, steel);
    box(seat, 0, 2.01, 0, 1.37, 0.91, 0.14, ink, 0.06);
    box(seat, 0, 2.01, 0.076, 1.24, 0.76, 0.018, "#123449");
    for (let j = 0; j < 5; j++)
      box(
        seat,
        -0.43 + j * 0.21,
        1.77 + ((j + k + 2) % 4) * 0.052,
        0.09,
        0.12,
        0.16 + ((j + k + 2) % 4) * 0.105,
        0.012,
        j === 3
          ? "#ffbb48"
          : ["#ccaaff", "#58d4d7", "#ffd08c", "#8ceabc", "#fc9aa6"][i],
      );
    box(seat, 0, 1.45, 0.78, 0.85, 0.063, 0.32, ink, 0.03);
    box(seat, 0.57, 1.45, 0.78, 0.16, 0.08, 0.23, steel, 0.04);
  }
}
function shell(g: Parent, meeting = false) {
  const w = meeting ? 20 : 25,
    d = meeting ? 16 : 20,
    left = 12 - w / 2,
    back = 9.5 - d / 2;
  box(g, 12, -0.49, 9.5, w + 0.44, 0.78, d + 0.44, ink, 0.14);
  box(g, 12, -0.12, 9.5, w, 0.24, d, meeting ? "#aa6c49" : "#aebcc0");
  if (meeting) {
    for (let i = 0; i < 40; i++)
      box(
        g,
        left + 0.25 + i * 0.5,
        0,
        9.5,
        0.488,
        0.025,
        d,
        ["#bd835c", "#c99065", "#d29968"][i % 3],
      );
  } else {
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 8; j++)
        box(
          g,
          0.75 + i * 2.5,
          0,
          0.75 + j * 2.5,
          2.48,
          0.03,
          2.48,
          (i + j) % 3 ? "#dce2df" : "#d4dcda",
        );
  }
  box(
    g,
    12,
    2.38,
    back - 0.16,
    w + 0.45,
    4.76,
    0.32,
    meeting ? "#124e51" : "#7896a3",
  );
  box(g, left - 0.15, 2.38, 9.5, 0.3, 4.76, d, trim);
  for (const y of [0.23, 4.72]) {
    box(g, 12, y, back, w + 0.56, 0.2, 0.53, ink);
    box(g, left, y, 9.5, 0.5, 0.2, d, ink);
  }
  for (let i = 0; i < 4; i++) {
    const z = back + ((i + 0.5) * d) / 4;
    box(g, left + 0.04, 2.85, z, 0.14, 3.15, d / 4 - 0.42, ink);
    box(g, left + 0.12, 2.85, z, 0.04, 2.9, d / 4 - 0.65, "#ace0ec");
    box(g, left + 0.16, 3.53, z, 0.04, 1.46, d / 4 - 0.65, "#d4f4fa");
    box(g, left + 0.22, 3, z, 0.14, 0.11, d / 4 - 0.6, steel);
    box(g, left + 0.23, 1.29, z, 0.5, 0.19, d / 4 - 0.28, white);
  }
}
export function laboratory(root: Parent) {
  const g = group(root);
  shell(g);
  for (let i = 0; i < 5; i++) desk(g, i);
  box(g, 12, 2.82, -0.24, 7.8, 2.85, 0.32, ink, 0.14);
  sign(g, "VIA   /   LAB  01", 12, 2.94, -0.064, 6.8, 1.48);
  box(g, 12, 1.87, -0.05, 5.9, 0.09, 0.09, gold);
  for (const x of [4, 20]) {
    if (x === 4) {
      box(g, x, 2.64, -0.25, 5.9, 2.68, 0.22, "#344f60", 0.09);
      sign(g, "SENSOR  /  04", x, 3.2, -0.12, 4.7, 1, "#344f60", "#8af6f3");
      for (let j = 0; j < 15; j++) {
        const h = 0.28 + Math.sin(j * 0.5) * 0.16 + j * 0.05;
        box(
          g,
          x - 2.1 + j * 0.3,
          1.6 + h / 2,
          -0.09,
          0.18,
          h,
          0.04,
          j < 10 ? "#99dfdd" : gold,
        );
      }
      continue;
    }
    box(g, x, 2.64, -0.25, 5.9, 2.68, 0.22, "#344f60", 0.09);
    for (let i = 0; i < 7; i++) {
      const a = x - 2.25 + i * 0.74;
      box(g, a, 2.58, -0.06, 0.12, 1.32, 0.11, trim);
      cyl(g, a, 3.22, 0.01, 0.215, 0.14, trim, 8).rotation.x = Math.PI / 2;
      box(
        g,
        a,
        2.04,
        0.02,
        0.22,
        0.58,
        0.2,
        i % 3 ? "#88c9cb" : "#fd863a",
        0.06,
      );
    }
  }
  for (const x of [4, 12, 20]) {
    box(g, x, 4.04, 0.12, 5.7, 0.12, 0.48, steel);
    box(g, x, 3.96, 0.14, 5.48, 0.07, 0.36, "#ffffed");
  }
  for (const i of [0, 1, 2, 3, 4]) {
    const [x, z] = desks[i];
    box(g, x, 0.023, z, 5.65, 0.018, 3.56, "#92a9ad", 0.01);
  }
  const bay = group(g, 12, 0, 14);
  box(bay, 0, 0.05, 0, 7.3, 0.065, 4.9, "#557180", 0.03);
  box(bay, 0, 0.16, 0, 6.78, 0.23, 3.82, ink, 0.1);
  for (const d of [-1, 1]) {
    box(bay, 0, 0.32, d * 1.18, 6.55, 0.14, 0.86, steel, 0.06);
    box(bay, 0, 0.18, d * 1.91, 6.44, 0.13, 0.05, gold);
    for (let i = 0; i < 13; i++)
      box(bay, -3 + i * 0.5, 0.1, d * 2.18, 0.24, 0.02, 0.33, gold).rotation.y =
        0.4;
  }

  bake(g);
  return g;
}
export function boardroom(root: Parent) {
  const g = group(root);
  shell(g, true);
  for (let j = 0; j < 11; j++)
    box(g, 3 + j * 0.58, 2.4, 1.55, 0.27, 4.52, 0.25, oak);
  box(g, 14.4, 2.96, 1.69, 8.9, 3.23, 0.28, ink, 0.14);

  box(g, 14.4, 2.14, 1.89, 6, 0.06, 0.1, "#69e7cd");
  cyl(g, 12, 0.04, 9.5, 7.32, 0.04, "#236468", 64);
  cyl(g, 12, 0.07, 9.5, 6.97, 0.03, "#39817e", 64);
  cyl(g, 12, 0.09, 9.5, 4.64, 0.02, "#185057", 64);
  cyl(g, 12, 0.7, 9.5, 1.57, 1.32, ink, 32);
  cyl(g, 12, 1.41, 9.5, 2.84, 0.24, "#a45d39", 48);
  cyl(g, 12, 1.57, 9.5, 2.9, 0.15, "#efb673", 48);
  cyl(g, 12, 1.67, 9.5, 0.63, 0.1, ink);
  cyl(g, 12, 1.73, 9.5, 0.42, 0.05, "#62e3cd");
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    box(
      g,
      12 + 2.17 * Math.sin(a),
      1.69,
      9.5 + 2.17 * Math.cos(a),
      0.83,
      0.07,
      0.55,
      white,
    ).rotation.y = a;
  }
  bake(g);
  return g;
}
const hair = ["#452924", "#b05425", "#1b2334", "#67332a", "#e9ac52", "#483552"];
const skin = ["#d68955", "#ffbc84", "#8b4934", "#ffc59d", "#aa6346", "#ed9d77"];
export function person(g: Parent, i: number, look: number, color: string) {
  const root = group(g),
    body = group(root),
    head = group(body, 0, 1.93, 0);
  const variant = i < 0 ? 15 : i,
    tone = skin[(variant + Math.floor(variant / 4)) % 6],
    hairColor = hair[look],
    style = (variant + Math.floor(variant / 6) * 3) % 6;
  const limbs: T.Group[] = [];
  for (const a of [-1, 1]) {
    const leg = group(root, 0.2 * a, 0.8, 0);
    box(leg, 0, -0.32, 0, 0.32, 0.72, 0.36, ink, 0.1);
    box(leg, 0, -0.67, 0.08, 0.36, 0.25, 0.6, white, 0.1);
    box(leg, 0, -0.56, 0.07, 0.37, 0.14, 0.56, steel, 0.06);
    bake(leg);
    limbs.push(leg);
    const arm = group(body, 0.46 * a, 1.35, 0);
    box(arm, 0, -0.24, 0, 0.28, 0.6, 0.4, color, 0.13);
    ball(arm, 0, -0.61, 0.03, 0.146, 0.2, 0.17, tone);
    bake(arm);
    limbs.push(arm);
  }
  box(body, 0, 1.12, 0, 0.86, 0.84, 0.59, color, 0.19);
  box(body, 0, 1.18, 0.304, 0.043, 0.55, 0.03, white);
  box(body, 0.2, 1.18, 0.32, 0.2, 0.14, 0.025, white);
  box(head, 0, 0, 0, 1.01, 1, 0.91, tone, 0.3);
  box(head, 0, 0.37, -0.04, 1.09, 0.49, 1, hairColor, 0.22);
  box(head, 0, 0.03, -0.33, 1.06, 0.83, 0.44, hairColor, 0.2);
  for (const a of [-1, 1]) {
    ball(head, a * 0.49, -0.07, 0, 0.11, 0.14, 0.11, tone);
    ball(head, a * 0.21, -0.055, 0.454, 0.058, 0.086, 0.04, ink);
    box(head, 0.21 * a, 0.11, 0.459, 0.14, 0.032, 0.018, hairColor);
    if (i % 4 === 0) {
      mesh(
        head,
        new T.TorusGeometry(0.164, 0.023, 6, 16),
        ink,
        0.21 * a,
        -0.043,
        0.483,
      );
      box(head, 0, -0.036, 0.488, 0.094, 0.035, 0.02, ink);
    }
  }
  box(head, 0, -0.25, 0.455, 0.14, 0.026, 0.018, "#8a493b");
  if (style === 0) ball(head, 0, 0.56, -0.44, 0.36, 0.37, 0.36, hairColor);
  if (style === 1 || style === 5)
    box(head, -0.15, 0.28, 0.395, 0.79, 0.34, 0.25, hairColor, 0.1).rotation.z =
      0.22;
  if (style === 2)
    for (let k = 0; k < 8; k++)
      ball(
        head,
        0.39 * Math.cos(k * 0.785),
        0.46,
        0.39 * Math.sin(k * 0.785),
        0.26,
        0.27,
        0.25,
        hairColor,
      );
  if (style === 3) {
    box(head, 0, 0.51, 0, 1.14, 0.42, 1.04, color, 0.19);
    box(head, 0, 0.37, 0.5, 1.13, 0.09, 0.58, color, 0.04);
  }
  if (style === 4 || style === 5)
    for (const d of [-1, 1])
      box(head, d * 0.46, 0, -0.12, 0.25, 1.18, 0.68, hairColor, 0.12);
  bake(head);
  bake(body);
  root.scale.setScalar(0.96 + (i % 4) * 0.042);
  return {
    root,
    pose(
      step: number,
      walk: number,
      sit = 0,
      clock = 0,
      talk = false,
      work = false,
      tired = false,
      cheer = false,
    ) {
      body.position.y = walk * Math.abs(Math.sin(step)) * 0.07 + 0.15 * sit;
      head.rotation.y = 0.17 * Math.sin(clock * 1.6);
      head.rotation.x = tired
        ? 0.38 + 0.1 * Math.sin(clock * 1.1)
        : talk
          ? 0.12 * Math.sin(clock * 5)
          : work
            ? 0.11
            : 0;
      body.rotation.x = tired ? 0.19 : work ? 0.055 * Math.cos(clock * 1.2) : 0;
      limbs.forEach(
        (limb, j) =>
          (limb.rotation.x =
            Math.sin(step) * walk * (j === 0 || j === 3 ? 1 : -1) * 0.63 -
            (j % 2 === 0
              ? sit * 1.35
              : cheer
                ? 2.64 + 0.29 * Math.sin(clock * 6)
                : talk && j === 1
                  ? 1.55 + 0.33 * Math.sin(clock * 6)
                  : work
                    ? sit * (1.37 + 0.13 * Math.sin(clock * 11 + j))
                    : sit * 0.47)),
      );
    },
  };
}
export function road(root: Parent) {
  const g = group(root);
  box(g, 12, -0.38, 9, 24, 0.76, 9, steel, 0.16);
  for (const z of [4.5, 13.5]) box(g, 12, 0.02, z, 24, 0.15, 0.25, white);
  for (let i = 0; i < 10; i++)
    box(g, 1 + i * 2.35, 0.02, 8.5, 1.5, 0.04, 0.14, white);
  for (let i = 0; i < 9; i++)
    box(g, 18, 0.03, 5.25 + i * 0.95, 2.4, 0.05, 0.43, white);
  for (let i = 0; i < 3; i++) {
    const u = person(g, i, i, colors[i]);
    u.root.name = "walker" + i;
    u.root.position.set(18, 0.06, 8.8 + i * 1.7);
    u.root.rotation.y = -1.38;
  }
  bake(g);
  const ballProp = group(g, 18, 0.48, 10.6);
  ballProp.name = "ball";
  ball(ballProp, 0, 0, 0, 0.43, 0.43, 0.43, "#ef6c25");
  cyl(ballProp, 0, 0, 0, 0.44, 0.12, white);
  const bag = group(g, 18, 0.3, 10.6);
  bag.name = "bag";
  box(bag, 0, 0, 0, 0.74, 0.58, 0.52, white, 0.12);
  mesh(bag, new T.TorusGeometry(0.23, 0.05, 6, 16), white, 0, 0.34, 0);
  return g;
}

export function upgrade(root: Parent) {
  const rig = group(root, 12, 0.39, 14),
    lights = group(rig),
    scanner = group(rig),
    stripe = group(rig);
  for (const side of [-1, 1]) {
    box(lights, 2.902, 1.05, side * 0.77, 0.04, 0.16, 0.5, "#61ffdc");
    box(stripe, 0, 1.04, side * 1.26, 2.38, 0.083, 0.045, "#31d3d0");
  }
  cyl(scanner, 0.68, 2.805, 0, 0.26, 0.12, "#172e46");
  cyl(scanner, 0.68, 2.9, 0, 0.18, 0.07, "#62eada");
  return { rig, lights, scanner, stripe };
}

export function nightShift(root: Parent) {
  const set = group(root);
  for (const [x, z] of desks.slice(0, 5)) {
    for (const delta of [-2.4, 2.4]) {
      cyl(set, x + delta, 1.52, z + 0.56, 0.12, 0.32, white);
      cyl(set, x + delta, 1.69, z + 0.56, 0.105, 0.02, oak);
    }
  }
  bake(set);
  return set;
}

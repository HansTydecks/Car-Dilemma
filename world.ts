import { software } from "./software";
import * as T from "three";
import { group, person, boardroom, laboratory, road, taxi } from "./models";
import {
  type State,
  desks,
  station,
  approach,
  phase,
  council,
  colors,
  free,
  canStep,
} from "./shared.ts";

type Point = [number, number];
const vectors: Point[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
function route(x: number, y: number, a: number, b: number) {
  const todo = [{ x, y, path: [] as Point[] }],
    seen = new Set([x + 25 * y]);
  for (const n of todo) {
    if (n.x === a && n.y === b) return n.path;
    for (const [dx, dy] of vectors) {
      const u = n.x + dx,
        v = n.y + dy;
      if (seen.has(u + 25 * v) || !canStep(n.x, n.y, u, v)) continue;
      seen.add(u + 25 * v);
      todo.push({ x: u, y: v, path: [...n.path, [u, v]] });
    }
  }
  return [];
}
export function office(
  parent: HTMLElement,
  get: () => State,
  identity: () => number,
  move: (v: number[]) => void,
  visit: (i: number) => void,
  arrive: (i: number) => void,
  elapsedTime: () => number,
) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-18, 18, 12, -12, 0.1, 140);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  const renderer = context
    ? new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    : software(canvas);
  if (renderer instanceof T.WebGLRenderer) {
    renderer.setPixelRatio(Math.min(1.7, devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
  }
  canvas.dataset.renderer = context ? "webgl2" : "software";
  parent.append(canvas);
  const sun = new T.DirectionalLight("#fff1d2", 2.05);
  sun.position.set(-4, 28, 21);
  sun.target.position.set(12, 0, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    bottom: -19,
    top: 19,
    near: 1,
    far: 65,
  });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00022;

  scene.add(sun, sun.target, new T.HemisphereLight("#eefaff", "#efddd3", 1.94));
  const fill = new T.DirectionalLight("#ddefff", 0.8);
  fill.position.set(20, 15, 12);
  scene.add(fill);
  const lab = laboratory(scene),
    forum = boardroom(scene),
    street = road(scene),
    car = taxi(street);
  lab.userData.room = forum.userData.room = true;
  const ring = new T.Mesh(
    new T.RingGeometry(0.69, 0.85, 44),
    new T.MeshBasicMaterial({ color: "#ffbc00", side: T.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  scene.add(ring);
  const actors = new Map<number, ReturnType<typeof actor>>(),
    bubbles = new Map<number, [string, number]>();
  function actor(i: number, look: number, color: string) {
    const model = person(scene, i, look, color);
    model.root.userData.actor = true;
    const tag = document.createElement("span");
    tag.className = "nameplate";
    parent.append(tag);
    return { ...model, tag, color, look, step: 0, fresh: true, walk: 0 };
  }
  function remove(u: ReturnType<typeof actor>) {
    u.tag.remove();
    u.root.removeFromParent();
    u.root.traverse((m) => {
      if (m instanceof T.Mesh) m.geometry.dispose();
    });
  }
  const keys = new Set<string>(),
    events = new AbortController(),
    { signal } = events;
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        document.querySelector("dialog[open]") ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(e.code)) {
        keys.add(e.code);
        e.preventDefault();
      }
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  window.addEventListener("blur", () => keys.clear(), { signal });
  let redraw = true,
    path: Point[] = [],
    last = 0,
    target = -1,
    zoom = 1,
    stamp = -2,
    width = 0,
    height = 0,
    frame = 0,
    before = performance.now();
  let predicted: Point | undefined;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0),
    hit = new T.Vector3();
  const center = new T.Vector3(12, 1.3, 9.5),
    focus = center.clone(),
    projection = new T.Vector3();
  function goto(a: number, b: number, index = -1) {
    const me = get().players[identity()];
    if (!me || !lab.visible) return;
    path = route(me.x, me.y, a, b);
    target = index;
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!lab.visible) return;
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - rect.left) * 2) / rect.width - 1,
          1 - ((e.clientY - rect.top) * 2) / rect.height,
        ),
        camera,
      );
      if (!ray.ray.intersectPlane(plane, hit)) return;
      const x = Math.round(hit.x),
        y = Math.round(hit.z),
        idx = station(x, y);
      if (idx >= 0) visit(idx);
      else if (free(x, y)) goto(x, y);
    },
    { signal },
  );
  function animate(time: number) {
    frame = requestAnimationFrame(animate);
    const dt = Math.min(0.09, (time - before) / 1000);
    before = time;
    const s = get(),
      id = identity(),
      me = s.players[id],
      p = phase(s.index),
      d = p.day,
      elapsed = elapsedTime();
    const meet = !s.news.length && !["Lobby", "Arbeit"].includes(p.type);
    const different = stamp !== s.index;
    if (different) {
      redraw = true;
      predicted = undefined;
      stamp = s.index;
      path = [];
      target = -1;
      keys.clear();
      lab.visible = !meet && !s.news.length;
      forum.visible = meet;
      street.visible = !!s.news.length;
      actors.forEach((a) => (a.fresh = true));
    }
    const w = parent.clientWidth,
      h = parent.clientHeight;
    if (!w || !h) return;
    if (width !== w || height !== h) {
      redraw = true;
      width = w;
      height = h;
      renderer.setSize(w, h, false);
    }
    const z = lab.visible ? zoom : 1,
      span =
        Math.max(
          meet ? 27 : street.visible ? 29 : 33.8,
          ((meet ? 18 : street.visible ? 14 : 21.5) * w) / h,
        ) / z;
    const self = actors.get(id);
    focus.copy(center);
    if (self && me && lab.visible && z > 1)
      focus.lerp(self.root.position, Math.min(1, (z - 1) * 1.6));
    camera.position
      .copy(focus)
      .add(
        street.visible ? new T.Vector3(3, 30, 30) : new T.Vector3(29, 30, 34),
      );
    camera.lookAt(focus);
    Object.assign(camera, {
      left: -span / 2,
      right: span / 2,
      top: (span * h) / w / 2,
      bottom: (-span * h) / w / 2,
    });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Interpolate immediately to the next valid cell. Acknowledge it with the
    // shared position before queuing another step, or reconcile after a timeout.
    if (
      predicted &&
      me &&
      ((me.x === predicted[0] && me.y === predicted[1]) || time - last > 550)
    )
      predicted = undefined;
    if (
      me &&
      lab.visible &&
      !predicted &&
      time - last > 155 &&
      !document.querySelector("dialog[open]")
    ) {
      const dx = held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
        dy = held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp");
      let next: Point | undefined;
      if (dx || dy) {
        path = [];
        target = -1;
        const a = me.x + Math.sign(dx + dy),
          b = me.y + Math.sign(dy - dx);
        next = (
          [
            [a, b],
            [a, me.y],
            [me.x, b],
          ] as Point[]
        ).find(([u, v]) => canStep(me.x, me.y, u, v));
      } else {
        if (target >= 0) {
          const [a, b] = approach(target);
          if (me.x === a && me.y === b) {
            const i = target;
            target = -1;
            path = [];
            arrive(i);
          } else path = route(me.x, me.y, a, b);
        }
        if (path.length && !canStep(me.x, me.y, ...path[0])) {
          const [a, b] = path.at(-1)!;
          path = route(me.x, me.y, a, b);
        }
        next = path[0];
      }
      if (next) {
        last = time;
        predicted = next;
        move(next);
      }
    }
    const circle = council(s, d),
      outer = s.players.filter((u) => !circle.includes(u.seat));
    const speaker =
      p.type === "Positionen"
        ? s.players.findIndex(
            (u) => u.seat === circle[Math.floor(elapsed / 15)],
          )
        : p.type === "Diskussion"
          ? s.floorId >= 0
            ? s.floorId
            : s.queue[Math.floor(elapsed / 20)]
          : -1;
    ring.visible = false;
    function draw(
      i: number,
      x: number,
      y: number,
      look: number,
      color: string,
      label: string,
      angle: number,
    ) {
      let u = actors.get(i);
      if (!u || u.color !== color || u.look !== look) {
        redraw = true;
        if (u) remove(u);
        u = actor(i, look, color);
        actors.set(i, u);
      }
      const b = u.root;
      b.visible = true;
      const vx = x - b.position.x,
        vz = y - b.position.z,
        dist = Math.hypot(vx, vz);
      if (u.fresh || dist > 5) {
        redraw = true;
        b.position.set(x, meet ? 0.11 : 0.04, y);
        b.rotation.y = angle;
        u.fresh = false;
        u.walk = 0;
      } else {
        const walking = dist > 0.012;
        const stride = Math.min(dist, dt * Math.max(5.8, dist * 5.4));
        if (walking) {
          b.position.x += (vx * stride) / dist;
          b.position.z += (vz * stride) / dist;
          angle = Math.atan2(vx, vz);
          u.step += stride * 3.65;
        }
        const diff = angle - b.rotation.y;
        if (walking || u.walk > 0.01 || Math.abs(Math.sin(diff / 2)) > 0.01)
          redraw = true;
        b.rotation.y +=
          Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 12);
        u.walk += ((walking ? 1 : 0) - u.walk) * Math.min(1, dt * 14);
      }
      u.pose(u.step, reduce ? 0 : u.walk);
      if (i === id && id >= 0) {
        ring.visible = true;
        ring.position.copy(b.position);
        ring.position.y += 0.045;
      }
      const tag = u.tag;
      tag.hidden = !label;
      if (label) {
        projection.copy(b.position);
        projection.y += 2.84 * b.scale.y;
        projection.project(camera);
        tag.style.left = ((projection.x + 1) * w) / 2 + "px";
        tag.style.top = ((1 - projection.y) * h) / 2 + "px";
        tag.className =
          "nameplate" +
          (i === id && i >= 0 ? " mine" : "") +
          ((speaker === i && i >= 0) || label.includes("!") ? " speaking" : "");
        if (tag.textContent !== label) tag.textContent = label;
      }
    }
    actors.forEach((a, i) => {
      if (street.visible || i >= s.players.length || i === -1) {
        a.root.visible = false;
        a.tag.hidden = true;
      }
    });
    if (street.visible) {
      const t = reduce ? 1 : Math.min(1, Math.max(0, elapsed / 5)),
        swerve = s.policy === "Schaden minimieren";
      if (car.position.x !== 4 + 10 * t) redraw = true;
      car.position.set(4 + 10 * t, 0.02, 10.6 - (swerve ? 4 * t * t : 0));
      car.rotation.y = swerve ? t * 0.49 : 0;
    } else {
      s.players.forEach((u, i) => {
        let x = u.x,
          y = u.y,
          angle = 0.56;
        if (i === id && predicted && lab.visible) [x, y] = predicted;
        const inside = circle.indexOf(u.seat);
        if (meet) {
          const a =
            inside >= 0
              ? (2 * Math.PI * inside) / circle.length + 0.24
              : (2 * Math.PI * outer.indexOf(u)) / outer.length + 0.1;
          const r = inside >= 0 ? 3.75 : 6.62;
          x = 12 + Math.sin(a) * r;
          y = 9.5 + Math.cos(a) * r;
          angle = a + Math.PI;
        }
        const talk = bubbles.get(i);
        const label =
          talk && talk[1] > Date.now()
            ? talk[0]
            : i === id
              ? "Du"
              : i === speaker || (meet && inside >= 0) || id < 0 || s.index < 0
                ? u.name
                : "";
        draw(
          i,
          x,
          y,
          u.look,
          colors[u.seat % 5] ||
            ["#497bbf", "#ca594b", "#318876", "#764d98"][i % 4],
          label,
          angle,
        );
      });
      if (lab.visible && s.index >= 0) {
        const q = Math.max(
          0,
          Math.min(1, (elapsed - 10) / 5, (35 - elapsed) / 5),
        );
        draw(
          -1,
          7 + 5 * q,
          8 - 1.6 * q,
          0,
          "#263e53",
          q === 1
            ? [
                "Freitag ist Abgabe!",
                "Welche Regel testen wir?",
                "8.000 € sichern unsere Löhne!",
                "Wer prüft den Sensor?",
                "Lea wartet auf uns!",
              ][d]
            : "Martin",
          q === 1 ? Math.PI : 0.6,
        );
      }
    }
    if (redraw) {
      renderer.render(scene, camera);
      redraw = false;
    }
  }
  animate(before);
  return {
    zoom(n: number) {
      redraw = true;
      zoom = Math.max(1, Math.min(2.5, zoom + n));
    },
    bubble(i: number, text: string) {
      bubbles.set(i, [text, Date.now() + 3500]);
    },
    go(i: number) {
      if (desks[i]) {
        const [a, b] = approach(i);
        goto(a, b, i);
      }
    },
    destroy() {
      events.abort();
      cancelAnimationFrame(frame);
      actors.forEach(remove);
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}

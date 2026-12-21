import { proposed } from "./shared.ts";
import { software } from "./software";
import * as T from "three";
import {
  group,
  person,
  boardroom,
  laboratory,
  road,
  taxi,
  chair,
  upgrade,
  sign,
  nightShift,
} from "./models";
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
  duration,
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
  const fleet = [-1, 1].map((side) => {
    const route = street.clone();
    const twin = route.children[street.children.indexOf(car)];
    scene.add(route);
    return { side, route, twin };
  });
  const vehicle = taxi(scene),
    cups = nightShift(scene);
  const screens = [
    "",
    "GERADEAUS  /  AUSWEICHEN",
    "VERTRAG  /  ABSAGE",
    "REGENFEHLER",
    "START  /  STOPP",
  ].map((t) => sign(scene, t, 14.4, 3.04, 1.86, 8.35, 1.44));
  lab.userData.room = forum.userData.room = true;
  const seats = Array.from({ length: 15 }, (_, i) => {
    const [x, y] = desks[i % 5];
    return chair(
      scene,
      x + 1.55 * (Math.floor(i / 5) - 1),
      y + 1,
      colors[i % 5],
    );
  });
  const additions = upgrade(scene);
  let testCase = 5,
    stops = false,
    swerve = false,
    testStart = 0,
    inspecting = false,
    yaw = 0,
    wantedYaw = 0,
    beat = -1;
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
    return {
      ...model,
      tag,
      color,
      look,
      step: 0,
      fresh: true,
      walk: 0,
      sit: 0,
    };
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
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement ||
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
    if (index === me.seat % 5) a += 2 * (Math.floor(me.seat / 5) - 1);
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
      for (const [i, a] of actors)
        if (
          i >= 0 &&
          a.root.visible &&
          get().players[i]?.seat >= 0 &&
          ray.ray.intersectSphere(
            new T.Sphere(
              a.root.position.clone().add(new T.Vector3(0, 1.45, 0)),
              1,
            ),
            hit,
          )
        ) {
          visit(get().players[i].seat % 5);
          return;
        }
      plane.constant = -1.38;
      if (ray.ray.intersectPlane(plane, hit)) {
        const index = station(Math.round(hit.x), Math.round(hit.z));
        if (index >= 0) {
          visit(index);
          return;
        }
      }
      plane.constant = 0;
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
    const meet =
      !s.news.length && !["Lobby", "Arbeit", "Einführung"].includes(p.type);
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
    const ending = !!s.news.length;
    const release = ending && s.choices[4] > 0 && s.incident !== 0;
    const rollout =
      release && p.type === "Drei Monate später" && elapsed < 4 && !reduce;
    street.visible = (release && !rollout) || inspecting;
    const multiple = inspecting && testCase === 6;
    const scale = multiple ? 0.61 : 1;
    street.scale.setScalar(scale);
    street.position.set(12 * (1 - scale), 0, 9 * (1 - scale));
    for (const { side, route } of fleet) {
      route.visible = multiple;
      if (multiple) {
        route.scale.copy(street.scale);
        route.position.copy(street.position);
        route.position.z += side * 6.75;
        route.getObjectByName("ball")!.visible = route.getObjectByName(
          "bag",
        )!.visible = false;
      }
    }
    lab.visible = !meet && !street.visible;
    forum.visible = meet && !street.visible;
    const night = lab.visible && s.incident === 2 && d === 4 && !ending;
    cups.visible = night;
    sun.intensity = night ? 0.48 : 2.05;
    fill.color.set(night ? "#729cef" : "#ddefff");
    parent.classList.toggle("overtime", night);
    screens.forEach((v, i) => (v.visible = i === d && forum.visible));
    vehicle.visible = lab.visible;
    const turn = rollout ? Math.min(1, elapsed / 1.6) : 0;
    const travel = rollout ? Math.max(0, elapsed - 1.6) ** 2 * 1.65 : 0;
    vehicle.position.set(12, Math.max(0.04, 0.39 - travel * 0.12), 14 + travel);
    vehicle.rotation.y = (-turn * Math.PI) / 2;
    if (rollout) redraw = true;
    const w = parent.clientWidth,
      h = parent.clientHeight;
    if (!w || !h) return;
    if (width !== w || height !== h) {
      redraw = true;
      width = w;
      height = h;
      renderer.setSize(w, h, false);
    }
    const tick = Math.floor(elapsed * 8);
    const pulse = beat !== tick && !reduce;
    beat = tick;
    if (pulse && s.index >= 0 && !street.visible) redraw = true;
    const goal = lab.visible ? wantedYaw : 0;
    if (Math.abs(yaw - goal) > 0.001) {
      yaw += (goal - yaw) * Math.min(1, dt * 8);
      redraw = true;
    }
    additions.rig.visible = lab.visible;
    additions.rig.position.set(12, vehicle.position.y, vehicle.position.z);
    additions.rig.rotation.y = vehicle.rotation.y;
    additions.scanner.visible = d >= 1;
    additions.stripe.visible = d >= 2;
    additions.lights.visible = d >= 4 || inspecting;
    if (lab.visible)
      seats.forEach((seat, i) => {
        seat.visible = true;
        seat.position.x = desks[i % 5][0] + 1.55 * (Math.floor(i / 5) - 1);
        seat.position.z = desks[i % 5][1] + 1;
        seat.rotation.y = 0;
      });
    else seats.forEach((seat) => (seat.visible = false));
    const intro =
      p.type === "Einführung" && me && elapsed < 9 && !reduce
        ? Math.min(
            1,
            Math.max(0, elapsed / 1.6),
            Math.max(0, (9 - elapsed) / 1.6),
          )
        : 0;
    const z = lab.visible ? (intro ? 1 + 0.36 * intro : zoom) : 1,
      span =
        Math.max(
          meet ? 27 : street.visible ? 29 : 33.8,
          ((meet ? 18 : street.visible ? 14 : 21.5) * w) / h,
        ) / z;
    const self = actors.get(id);
    focus.copy(center);
    if (self && me && lab.visible && z > 1)
      focus.lerp(self.root.position, Math.min(1, (z - 1) * 1.6));
    if (intro && self) focus.lerp(self.root.position, 0.85 * intro);
    if (inspecting && lab.visible) focus.set(12, 1.6, 14);
    camera.position
      .copy(focus)
      .add(
        street.visible
          ? new T.Vector3(3, 30, 30)
          : new T.Vector3(29, 30, 34).applyAxisAngle(
              new T.Vector3(0, 1, 0),
              yaw,
            ),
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
      p.type !== "Einführung" &&
      lab.visible &&
      !predicted &&
      time - last > 155 &&
      (target >= 0 || !document.querySelector("dialog[open]"))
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
          let [a, b] = approach(target);
          if (target === me.seat % 5) a += 2 * (Math.floor(me.seat / 5) - 1);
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
      seated = false,
      talking = false,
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
      const sit = seated && (dist < 0.24 || different) ? 1 : 0;
      if (Math.abs(u.sit - sit) > 0.01) redraw = true;
      u.sit += (sit - u.sit) * (reduce || different ? 1 : Math.min(1, dt * 9));
      u.pose(
        u.step,
        reduce ? 0 : u.walk,
        u.sit,
        reduce ? 0 : elapsed + i * 1.7,
        talking || (speaker === i && i >= 0),
        lab.visible && seated,
        lab.visible && seated && (s.stress >= 60 || night) && !reduce,
        lab.visible &&
          i >= 0 &&
          s.players[i]?.seat % 5 === 3 &&
          d === 3 &&
          s.choices[2] === 1 &&
          elapsed < 6 &&
          !reduce,
      );
      if (seated && lab.visible && i >= 0 && seats[s.players[i].seat])
        seats[s.players[i].seat].position.z += (1 - u.sit) * 0.35;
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
      const mode = inspecting ? testCase : 5;
      const t = reduce
        ? 1
        : Math.min(
            1,
            Math.max(0, inspecting ? (time - testStart) / 2100 : elapsed / 5),
          );
      const avoid = inspecting ? swerve : s.policy === "Schaden minimieren";
      const move =
        inspecting && stops
          ? 9 * (1 - (1 - t) ** 2)
          : avoid
            ? 14 * t
            : mode < 2
              ? 19 * t
              : 11 * t;
      if (car.position.x !== 4 + move) redraw = true;
      car.position.set(4 + move, 0.02, 10.6 - (avoid ? 4.5 * t * t : 0));
      car.rotation.y = avoid ? t * 0.43 : 0;
      if (multiple)
        for (const { twin } of fleet) {
          twin.position.copy(car.position);
          twin.rotation.copy(car.rotation);
        }
      street.getObjectByName("ball")!.visible = mode === 1;
      street.getObjectByName("bag")!.visible = mode === 0;
      for (let j = 0; j < 3; j++) {
        const walker = street.getObjectByName("walker" + j)!;
        walker.visible = mode >= 5 || (mode >= 2 && j === 1);
        walker.scale.setScalar(mode === 2 || mode === 4 ? 0.72 : 1);
      }
    } else {
      s.players.forEach((u, i) => {
        let x = u.x,
          y = u.y,
          angle = 0.56;
        if (i === id && predicted && lab.visible) [x, y] = predicted;
        let seated = meet,
          comment = "";
        const k = u.seat % 5,
          j = Math.floor(u.seat / 5) - 1;
        if (lab.visible && k >= 0) {
          const [a, b] = desks[k];
          if (x === a + 2 * j && y === b + 2) {
            x = a + 1.55 * j;
            y = b + 0.98;
            angle = Math.PI;
            seated = true;
          }
          // Only virtual colleagues move autonomously. The two aisles are clear of desks.
          if (u.bot && p.type === "Arbeit" && !reduce) {
            const t = (elapsed + 60) % 60;
            if (
              j === 1 &&
              ((k === 1 && ((t > 9.5 && t < 12) || (t > 37.5 && t < 40))) ||
                (k === 2 && t > 23.5 && t < 26))
            ) {
              comment = [
                "Beim Kind im Nebel?",
                "Auch Lea zählt.",
                "Was ist mit den anderen?",
                "Gäste müssen es wissen.",
                "Nur mit gutem Grund.",
              ][d];
              angle = -0.77;
            }
            if (k < 3 && j === 0 && t > k * 14 + 3 && t < k * 14 + 16) {
              const v = t - k * 14 - 3,
                other = k === 2 ? 1 : k + 1;
              const walk = Math.min(v, 13 - v);
              y = b + 1 + Math.min(1, walk) * 2.5;
              x =
                a +
                (desks[other][0] - a) * Math.min(1, Math.max(0, walk - 1) / 3);
              seated = false;
              if (walk > 4) {
                angle = Math.PI;
                comment =
                  v < 6.5
                    ? [
                        "Bremst er rechtzeitig?",
                        "Wen schützt die Regel?",
                        "Mehr Schutz für Geld?",
                        "Melden wir das?",
                        "Würdest du einsteigen?",
                      ][d]
                    : "";
              }
            }
          }
        }
        if (
          lab.visible &&
          !ending &&
          p.type === "Arbeit" &&
          u.bot &&
          elapsed > 1 &&
          elapsed < 5 &&
          j === 0
        ) {
          if (d === 3 && k === 3 && s.choices[2])
            comment = "Auftrag gesichert!";
          if (d === 4 && k === 2)
            comment = night
              ? "Die ganze Nacht getestet …"
              : s.incident === 3
                ? "Keiner weiß vom Fehler."
                : "Ist der Regen sicher?";
        }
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
          seats[i].visible = true;
          seats[i].position.set(x, 0.1, y);
          seats[i].rotation.y = a;
        }
        const talk = bubbles.get(i);
        const label =
          talk && talk[1] > Date.now()
            ? talk[0]
            : comment
              ? comment
              : i === id
                ? "Du"
                : i === speaker ||
                    (meet && inside >= 0) ||
                    id < 0 ||
                    s.index < 0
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
          seated,
          !!comment || !!(talk && talk[1] > Date.now()),
        );
      });
      if (lab.visible && s.index >= 0 && !ending) {
        // In a class the two workshop technicians visit the engineering desks.
        // Leave the actual students in control of their avatars.
        if (p.type === "Arbeit" && !s.players.some((u) => u.bot)) {
          const t = reduce ? 0 : (elapsed + 48) % 48;
          const walk = Math.max(0, Math.min(1, (t - 5) / 6, (30 - t) / 6));
          const request = [
            "Bremst er beim Ball?",
            "Wer ist gefährdet?",
            "Gilt das für alle?",
            "Regenprobe fertig?",
            "Können wir starten?",
          ][d];
          const response = [
            "Beim Ball " +
              (proposed(s)[1] <= 35 + proposed(s)[2]
                ? "bremst er."
                : "rollt er weiter."),
            "Auch Lea zählt.",
            "Nur für zahlende Gäste.",
            "Der Sensor fällt aus!",
            s.rain ? "Prüft die Freigabe." : "Regenprobe offen.",
          ][d];
          draw(
            15,
            9 + 3 * walk,
            11 - 5 * walk,
            3,
            "#136f78",
            t > 12 && t < 16 ? request : "",
            walk === 1 ? Math.PI / 2 : 2,
            false,
            t > 12 && t < 16,
          );
          draw(
            16,
            15 - 1.2 * walk,
            11 - 5 * walk,
            1,
            "#b84d36",
            t >= 16 && t < 21 ? response : "",
            walk === 1 ? -Math.PI / 2 : -2,
            false,
            t >= 16 && t < 21,
          );
        }
        const end = duration(s) - elapsed;
        const chosen =
          s.players[(d + (end < 35 ? 1 : 0)) % s.players.length]?.seat % 5;
        const [tx, ty] = desks[chosen] || desks[1];
        const high = ty > 8;
        const t = end < 35 ? 35 - end : elapsed - 7;
        const q = reduce ? 0 : Math.max(0, Math.min(1, t / 5, (19 - t) / 5));
        const x = high ? 7 + (tx - 7) * Math.min(1, q * 2) : 7 + (tx - 7) * q;
        const y = high ? 8 + Math.max(0, q * 2 - 1) * 7.8 : 8 - q * 2;
        const line =
          end < 35
            ? "Noch 30 Sekunden!"
            : d === 3
              ? "Kein Wort über den Fehler!"
              : s.money < 16000
                ? "Wir brauchen den Auftrag!"
                : s.stress >= 60
                  ? "Das Team ist am Limit!"
                  : [
                      "Wir brauchen die Bremse!",
                      "Wer trägt das Risiko?",
                      "15.000 € sichern Jobs!",
                      "Müssen wir das melden?",
                      "Lea wartet auf uns!",
                    ][d];
        draw(
          -1,
          x,
          y,
          0,
          "#263e53",
          q === 1 ? line : s.money < 16000 ? "Bank am Telefon …" : "Martin",
          q === 1 ? Math.PI : 0.6,
          false,
          q === 1,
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
    inspect(v: boolean, which = 5, brake = false, avoid = false) {
      testStart = performance.now();
      testCase = which;
      stops = brake;
      swerve = avoid;
      inspecting = v;
      redraw = true;
    },
    turn(dir: number) {
      wantedYaw = Math.min(0.48, Math.max(-0.48, wantedYaw + dir * 0.24));
    },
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

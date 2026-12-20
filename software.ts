import * as T from "three";

// Orthographic fallback for managed browsers without WebGL2. Use the same
// scene graph, camera, textures and depth ordering as the GPU path.
export function software(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  let width = 0,
    height = 0,
    frame: ImageData,
    pixels: Uint32Array,
    depth: Float32Array;
  let cached = "",
    base: Uint32Array,
    baseDepth: Float32Array;
  const view = new T.Matrix4(),
    transform = new T.Matrix4(),
    normal = new T.Matrix3();
  const textures = new WeakMap<HTMLCanvasElement, Uint32Array>();
  const n = new T.Vector3(),
    sun = new T.Vector3(-16, 28, 12).normalize();
  const srgb = Uint8Array.from({ length: 4096 }, (_, i) =>
    Math.min(255, 255 * new T.Color(i / 3072, 0, 0).convertLinearToSRGB().r),
  );
  function draw(mesh: T.Mesh) {
    const { geometry: g, material } = mesh;
    if (Array.isArray(material)) return;
    const { position, normal: norm, color, uv } = g.attributes;
    const v = position.array,
      idx = g.index?.array;
    transform.multiplyMatrices(view, mesh.matrixWorld);
    normal.getNormalMatrix(mesh.matrixWorld);
    const e = transform.elements,
      mat = material as T.MeshBasicMaterial;
    const image = mat.map?.image as HTMLCanvasElement;
    let tex = image ? textures.get(image) : undefined;
    if (image && !tex) {
      tex = new Uint32Array(
        image.getContext("2d")!.getImageData(0, 0, image.width, image.height)
          .data.buffer,
      );
      textures.set(image, tex);
    }
    const pts = new Float64Array(9);
    for (let i = 0; i < (idx?.length ?? position.count); i += 3) {
      for (let k = 0; k < 3; k++) {
        const j = (idx ? idx[i + k] : i + k) * 3,
          x = v[j],
          y = v[j + 1],
          z = v[j + 2];
        pts[k * 3] = (1 + e[0] * x + e[4] * y + e[8] * z + e[12]) * width * 0.5;
        pts[k * 3 + 1] =
          (1 - e[1] * x - e[5] * y - e[9] * z - e[13]) * height * 0.5;
        pts[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      const x0 = pts[0],
        y0 = pts[1],
        x1 = pts[3],
        y1 = pts[4],
        x2 = pts[6],
        y2 = pts[7];
      const det = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
      if (Math.abs(det) < 0.001 || (det > 0 && mat.side !== T.DoubleSide))
        continue;
      const left = Math.max(0, Math.ceil(Math.min(x0, x1, x2))),
        right = Math.min(width - 1, Math.floor(Math.max(x0, x1, x2)));
      const top = Math.max(0, Math.ceil(Math.min(y0, y1, y2))),
        bottom = Math.min(height - 1, Math.floor(Math.max(y0, y1, y2)));
      if (left > right || top > bottom) continue;
      const j = idx ? idx[i] : i;
      n.fromBufferAttribute(norm, j).applyNormalMatrix(normal);
      const light = color
        ? 0.47 +
          0.14 * n.y +
          0.6 * Math.max(0, n.dot(sun)) +
          0.15 * Math.max(0, n.x)
        : 1;
      const r = light * (color ? color.getX(j) : mat.color.r),
        green = light * (color ? color.getY(j) : mat.color.g),
        blue = light * (color ? color.getZ(j) : mat.color.b);
      const rgb =
        0xff000000 |
        srgb[Math.min(4095, Math.round(r * 3072))] |
        (srgb[Math.min(4095, Math.round(green * 3072))] << 8) |
        (srgb[Math.min(4095, Math.round(blue * 3072))] << 16);
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) {
          const b = ((x - x0) * (y2 - y0) - (y - y0) * (x2 - x0)) / det;
          const c = ((y - y0) * (x1 - x0) - (x - x0) * (y1 - y0)) / det;
          const a = 1 - b - c;
          if (Math.min(a, b, c) < -0.000001) continue;
          const offset = x + y * width,
            z = a * pts[2] + b * pts[5] + c * pts[8];
          if (z >= depth[offset]) continue;
          depth[offset] = z;
          if (tex && idx) {
            const u =
              a * uv.getX(j) +
              b * uv.getX(idx[i + 1]) +
              c * uv.getX(idx[i + 2]);
            const t =
              a * uv.getY(j) +
              b * uv.getY(idx[i + 1]) +
              c * uv.getY(idx[i + 2]);
            pixels[offset] =
              tex[
                Math.round((1 - t) * (image.height - 1)) * image.width +
                  Math.round(u * (image.width - 1))
              ];
          } else pixels[offset] = rgb;
        }
    }
  }
  const marker = new T.Vector3();
  function contact(o: T.Object3D, camera: T.Camera) {
    marker.copy(o.position);
    marker.y = 0.13;
    marker.project(camera);
    const x0 = Math.floor(((marker.x + 1) * width) / 2),
      y0 = Math.floor(((1 - marker.y) * height) / 2);
    const r = Math.max(
      2,
      Math.floor(width * camera.projectionMatrix.elements[0] * 0.39),
    );
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        if (
          x0 + i < 0 ||
          x0 + i >= width ||
          y0 + j < 0 ||
          y0 + j >= height ||
          i * i + j * j * 3 > r * r
        )
          continue;
        const k = (y0 + j) * width + x0 + i;
        if (depth[k] < marker.z - 0.009) continue;
        pixels[k] =
          (pixels[k] & 0xff000000) | (((pixels[k] & 0xfcfcfc) >>> 2) * 3);
      }
  }
  return {
    setSize(w: number, h: number) {
      const ratio = Math.min(1.45, 1500 / w);
      width = canvas.width = Math.round(w * ratio);
      height = canvas.height = Math.round(h * ratio);
      frame = ctx.createImageData(width, height);
      pixels = new Uint32Array(frame.data.buffer);
      depth = new Float32Array(width * height);
      cached = "";
    },
    render(scene: T.Scene, camera: T.Camera) {
      scene.updateMatrixWorld();
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const staticObjects = scene.children.filter(
        (o) => o.visible && o.userData.room,
      );
      const key = staticObjects.map((o) => o.id).join() + view.elements.join();
      if (key !== cached) {
        depth.fill(Infinity);
        pixels.fill(0);
        staticObjects.forEach((o) =>
          o.traverseVisible((m) => {
            if (m instanceof T.Mesh) draw(m);
          }),
        );
        base = pixels.slice();
        baseDepth = depth.slice();
        cached = key;
      } else {
        pixels.set(base);
        depth.set(baseDepth);
      }
      for (const o of scene.children)
        if (o.visible && o.userData.actor) contact(o, camera);
      for (const o of scene.children)
        if (o.visible && !o.userData.room)
          o.traverseVisible((m) => {
            if (m instanceof T.Mesh) draw(m);
          });
      ctx.putImageData(frame, 0, 0);
    },
    dispose() {
      cached = "";
    },
  };
}

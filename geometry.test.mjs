import { free, desks, approach, footprint } from "./shared.ts";
import assert from "node:assert/strict";
const seen = new Set(),
  todo = [[0, 0]];
while (todo.length) {
  const [x, y] = todo.pop(),
    key = x + "," + y;
  if (seen.has(key) || !free(x, y)) continue;
  seen.add(key);
  todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
desks.forEach(([a, b], i) => {
  const [w, h] = footprint(i);
  assert.ok(seen.has(approach(i).join(",")));
  for (let x = a - w; x <= a + w; x++)
    for (let y = b - h; y <= b + h; y++) assert.equal(free(x, y), false);
});
for (let x = 0; x <= 24; x++)
  for (let y = 0; y <= 19; y++) assert.equal(free(x, y), seen.has(x + "," + y));
console.log("PASS all six work areas and", seen.size, "reachable cells");

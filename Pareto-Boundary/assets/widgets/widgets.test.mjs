import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { clamp, snap, fmt, linearScale, niceTicks, pathData, placeLabels, nearestIndex } from "./plot-kit.js";
import { POINTS, IDS } from "../../model/data.mjs";

test("linear scale maps both ways, including a flipped range", () => {
  const y = linearScale([0, 10], [300, 20]);
  assert.equal(y(0), 300);
  assert.equal(y(10), 20);
  assert.equal(y.invert(y(3.5)), 3.5);
});

test("number helpers", () => {
  assert.equal(clamp(12, 0, 10), 10);
  assert.equal(snap(3.44, 0.1), 3.4);
  assert.equal(snap(0.1 + 0.2, 0.1), 0.3);
  assert.equal(fmt(52.530000000000001), "52.53");
  assert.equal(fmt(Infinity), "none");
});

test("ticks are round and inside the domain", () => {
  assert.deepEqual(niceTicks(0, 10, 5), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(niceTicks(0, 1, 5), [0, 0.2, 0.4, 0.6, 0.8, 1]);
});

test("path data and nearest point", () => {
  assert.equal(pathData([[0, 0], [1, 2]], true), "M0 0L1 2Z");
  assert.equal(nearestIndex([[0, 0], [10, 10]], 8, 9), 1);
  assert.equal(nearestIndex([], 0, 0), -1);
});

test("labels for the example data do not collide, at phone and desktop sizes", () => {
  for (const size of [260, 560]) {
    const x = linearScale([0, 10], [48, 48 + size]);
    const y = linearScale([0, 10], [size, 0]);
    const labels = placeLabels(POINTS.map(([c, t], i) => ({ x: x(c), y: y(t), text: IDS[i] })), { width: 56 + size, height: size, left: 48, radius: 9 });
    labels.forEach(({ rect: a }, i) => {
      assert.ok(a.x0 >= 48 && a.y0 >= 0 && a.y1 <= size, `${IDS[i]} inside at ${size}`);
      labels.slice(i + 1).forEach(({ rect: b }, j) => {
        assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0, `${IDS[i]}/${IDS[i + 1 + j]} at ${size}`);
      });
    });
  }
});

test("the skill copy of the plot kit is identical", (t) => {
  const copy = new URL("../../../.claude/skills/math-explainer-webapp/assets/plot-kit.js", import.meta.url);
  if (!existsSync(copy)) return t.skip("no skill folder here");
  assert.equal(readFileSync(copy, "utf8"), readFileSync(new URL("./plot-kit.js", import.meta.url), "utf8"));
});

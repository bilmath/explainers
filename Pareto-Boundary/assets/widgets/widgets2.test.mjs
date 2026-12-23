import test from "node:test";
import assert from "node:assert/strict";
import { betterX } from "./pareto-schaffer.js";
import { measured, DIMS } from "./pareto-dimensions.js";
import { BOX, isEfficient, snapToContract, lens } from "./pareto-edgeworth.js";
import { schaffer, dominates, expectedFrontierSize } from "../../model/pareto.mjs";

test("betterX gives a dominating x exactly outside the Pareto set", () => {
  for (let x = -1; x <= 3; x += 0.05) {
    const y = betterX(x);
    if (schaffer.isEfficient(x)) assert.equal(y, null);
    else assert.ok(dominates(schaffer.objectives(y), schaffer.objectives(x)));
  }
});

test("measured counts are repeatable and near the expectation", () => {
  assert.equal(measured(100, 1, 1), 1);
  assert.equal(measured(100, 6, 1), measured(100, 6, 1));
  for (const d of DIMS.slice(1)) {
    let total = 0;
    for (let seed = 1; seed <= 20; seed++) total += measured(100, d, seed);
    assert.ok(Math.abs(total / 20 - expectedFrontierSize(100, d)) < 5, `d = ${d}`);
  }
});

test("efficiency: contract curve and origins only", () => {
  for (let x = 0.5; x < 10; x += 0.5) assert.ok(isEfficient(x, BOX.contract(x)));
  assert.ok(isEfficient(0, 0) && isEfficient(10, 10));
  for (const [x, y] of [[4, 6], [10, 5], [0, 5], [10, 0], [0, 10]]) assert.ok(!isEfficient(x, y));
});

test("snap lands on the contract curve and hurts nobody", () => {
  for (const [x, y] of [[4, 6], [10, 5], [0, 5], [10, 0], [0, 10], [8, 2], [2, 1]]) {
    const [a, b] = snapToContract(x, y);
    assert.ok(isEfficient(a, b), `${x},${y} -> ${a},${b}`);
    assert.ok(BOX.improves(x, y, a, b));
  }
});

test("points inside the lens are Pareto improvements; efficient points have no lens", () => {
  for (const [x, y] of [[4, 6], [10, 5], [0, 5], [8, 2]]) {
    const columns = lens(x, y);
    assert.ok(columns.length > 2);
    for (const [a, lo, hi] of columns.slice(1, -1)) assert.ok(BOX.improves(x, y, a, (lo + hi) / 2));
  }
  assert.equal(lens(10, 10).length, 0);
  assert.ok(lens(5, BOX.contract(5)).length <= 1);
});

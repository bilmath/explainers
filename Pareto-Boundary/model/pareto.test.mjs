import test from "node:test";
import assert from "node:assert/strict";
import * as M from "./pareto.mjs";
import { POINTS, IDS, SENSE, REFERENCE, FACTS } from "./data.mjs";

const ids = (indices) => indices.map((i) => IDS[i]);
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);

test("dominance is irreflexive, asymmetric and respects sense", () => {
  assert.equal(M.dominates([1, 1], [1, 1]), false);
  assert.equal(M.dominates([1, 2], [2, 2]), true);
  assert.equal(M.dominates([2, 2], [1, 2]), false);
  assert.equal(M.dominates([1, 3], [2, 2]), false);
  assert.equal(M.dominates([2, 2], [1, 2], ["max", "max"]), true);
  assert.equal(M.strictlyDominates([1, 2], [2, 2]), false);
  assert.equal(M.strictlyDominates([1, 1], [2, 2]), true);
});

test("the frontier of the trip data is A to F, by both algorithms", () => {
  assert.deepEqual(ids(M.frontier(POINTS, SENSE)), FACTS.frontier);
  assert.deepEqual(ids(M.frontier2D(POINTS, SENSE)), FACTS.frontier);
});

test("sweep and pairwise check agree on random sets, in every sense", () => {
  const random = M.randomSource(7);
  for (const sense of [["min", "min"], ["max", "max"], ["min", "max"], ["max", "min"]]) {
    for (let run = 0; run < 50; run++) {
      const points = Array.from({ length: 30 }, () => [Math.round(random() * 12), Math.round(random() * 12)]);
      assert.deepEqual([...M.frontier2D(points, sense)].sort((a, b) => a - b), M.frontier(points, sense));
    }
  }
});

test("who beats whom", () => {
  assert.deepEqual(ids(M.dominatorsOf(POINTS, IDS.indexOf("H"), SENSE)), ["B", "C"]);
  assert.deepEqual(ids(M.dominatorsOf(POINTS, IDS.indexOf("G"), SENSE)), ["B"]);
  assert.deepEqual(ids(M.dominatorsOf(POINTS, IDS.indexOf("I"), SENSE)), ["D"]);
  assert.deepEqual(ids(M.dominatorsOf(POINTS, IDS.indexOf("J"), SENSE)), ["D", "E"]);
  assert.deepEqual(ids(M.dominatorsOf(POINTS, IDS.indexOf("C"), SENSE)), []);
  assert.deepEqual(ids(M.dominatedBy(POINTS, IDS.indexOf("D"), SENSE)), ["I", "J", "K", "L"]);
});

test("I is weakly efficient but not efficient", () => {
  const weak = ids(M.weaklyEfficient(POINTS, SENSE));
  assert.deepEqual(weak.filter((id) => !FACTS.frontier.includes(id)), FACTS.weaklyEfficientOnly);
});

test("peeling gives three layers of 6, 4 and 2", () => {
  const rank = M.ranks(POINTS, SENSE);
  FACTS.layers.forEach((layer, k) => assert.deepEqual(IDS.filter((_, i) => rank[i] === k + 1), layer));
});

test("ideal and nadir", () => {
  assert.deepEqual(M.ideal(POINTS, SENSE), FACTS.ideal);
  assert.deepEqual(M.nadir(POINTS, SENSE), FACTS.nadir);
});

test("a weighted sum never finds C; the winner changes at the stated weights", () => {
  const sweep = M.weightSweep2D(POINTS, SENSE);
  assert.deepEqual(ids(sweep.map((s) => s.index)), FACTS.weightWinners);
  FACTS.weightCuts.forEach((cut, k) => near(sweep[k].to, cut));
  assert.deepEqual(ids(M.unsupported2D(POINTS, SENSE)), FACTS.unsupported);
  for (let w = 0; w <= 1.0001; w += 0.001) assert.notEqual(IDS[M.weightedSum(POINTS, [w, 1 - w], SENSE).index], "C");
  assert.equal(IDS[M.weightedSum(POINTS, [0.5, 0.5], SENSE).index], "D");
  near(M.weightedSum(POINTS, [0.5, 0.5], SENSE).score, 4);
});

test("the epsilon-constraint reaches every frontier point, C included", () => {
  const found = new Set();
  for (let eps = 10; eps >= 0.9; eps -= 0.05) {
    const i = M.epsilonConstraint(POINTS, eps, { minimise: 0, cap: 1 }, SENSE);
    if (i >= 0) found.add(IDS[i]);
  }
  assert.deepEqual([...found].sort(), FACTS.frontier);
  assert.equal(IDS[M.epsilonConstraint(POINTS, 6, { minimise: 0, cap: 1 }, SENSE)], "C");
  assert.equal(M.epsilonConstraint(POINTS, 0.5, { minimise: 0, cap: 1 }, SENSE), -1);
});

test("a weighted Chebyshev distance to the ideal point can find C", () => {
  const found = new Set();
  for (let w = 0.01; w < 1; w += 0.01) found.add(IDS[M.chebyshev(POINTS, [w, 1 - w], undefined, SENSE).index]);
  assert.ok(found.has("C"));
  for (const id of found) assert.ok(FACTS.frontier.includes(id), `${id} is not on the frontier`);
});

test("hypervolume against (10, 10)", () => near(M.hypervolume2D(POINTS, REFERENCE, SENSE), FACTS.hypervolume, 1e-9));

test("the staircase passes through every frontier point", () => {
  const stair = M.staircase(POINTS, SENSE, REFERENCE);
  for (const id of FACTS.frontier) {
    const p = POINTS[IDS.indexOf(id)];
    assert.ok(stair.some((q) => q[0] === p[0] && q[1] === p[1]));
  }
  assert.deepEqual(stair[0], [1, 10]);
  assert.deepEqual(stair.at(-1), [10, 1]);
});

test("expected frontier size: harmonic numbers in 2D, growing with dimension", () => {
  near(M.expectedFrontierSize(1, 2), 1);
  near(M.expectedFrontierSize(4, 2), 1 + 1 / 2 + 1 / 3 + 1 / 4);
  assert.ok(M.expectedFrontierSize(100, 3) > M.expectedFrontierSize(100, 2));
  // Monte Carlo agrees with the formula to within sampling error
  const random = M.randomSource(11);
  let total = 0;
  const runs = 400;
  for (let run = 0; run < runs; run++) total += M.frontier(M.randomPoints(40, 3, random)).length;
  assert.ok(Math.abs(total / runs - M.expectedFrontierSize(40, 3)) < 0.5);
});

test("Schaffer: closed-form front, trade-off slope and weighted choice", () => {
  for (const x of [0, 0.5, 1, 1.5, 2]) {
    const [f1, f2] = M.schaffer.objectives(x);
    near(M.schaffer.front(f1), f2);
  }
  const xs = Array.from({ length: 61 }, (_, k) => -1 + k * 0.1);
  const front = M.frontier(xs.map(M.schaffer.objectives));
  for (const i of front) assert.ok(M.schaffer.isEfficient(Math.round(xs[i] * 10) / 10));
  near(M.schaffer.weightedChoice(0.5), 1);
  near(M.schaffer.tradeOff(1), -1);
});

test("Edgeworth box: contract curve equalises the rates and matches the closed form", () => {
  const box = M.edgeworth({ a: 0.8, b: 0.5, X: 10, Y: 10 });
  for (const x of [1, 2.5, 5, 7.5, 9]) {
    const y = box.contract(x);
    near(y, (10 * x) / (40 - 3 * x));
    near(box.mrsA(x, y), box.mrsB(x, y));
  }
  // from a point off the curve there is a move that helps both; from a point on it there is none nearby
  assert.equal(box.improves(5, 5, 6.2, 3.4), true);
  const y = box.contract(5);
  for (const [dx, dy] of [[0.2, 0.2], [0.2, -0.1], [-0.2, 0.1], [-0.2, -0.2], [0.1, -0.02]]) {
    assert.equal(box.improves(5, y, 5 + dx, y + dy), false);
  }
});

test("the prose's numbers for C's dent hold", () => {
  const [b, c, d] = ["B", "C", "D"].map((id) => POINTS[IDS.indexOf(id)]);
  const onLine = b[1] + ((d[1] - b[1]) * (c[0] - b[0])) / (d[0] - b[0]);
  assert.equal(c[0], 3.5);
  assert.equal(c[1], 5.6);
  assert.ok(Math.abs(onLine - 4.75) < 1e-9);
});

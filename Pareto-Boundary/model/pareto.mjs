// Pareto model: the single source of truth for every figure, widget and video frame.
// Pure functions, no DOM, no dependencies. Runs in Node and in the browser.
//
// A point is an array of objective values. `sense` says which direction is better for each
// objective: "min" (smaller is better) or "max" (larger is better). Default: minimise all.

const signOf = (sense, i) => (sense && sense[i] === "max" ? -1 : 1);

/** The point rewritten so that smaller is better in every objective. */
export const orient = (point, sense) => point.map((value, i) => value * signOf(sense, i));

/** a dominates b: a is at least as good everywhere and strictly better somewhere. */
export function dominates(a, b, sense) {
  let better = false;
  for (let i = 0; i < a.length; i++) {
    const d = (a[i] - b[i]) * signOf(sense, i);
    if (d > 0) return false;
    if (d < 0) better = true;
  }
  return better;
}

/** a strictly dominates b: a is strictly better in every objective. */
export function strictlyDominates(a, b, sense) {
  for (let i = 0; i < a.length; i++) if ((a[i] - b[i]) * signOf(sense, i) >= 0) return false;
  return true;
}

/** Indices of the points that dominate points[i] (what sits inside its "better" corner). */
export const dominatorsOf = (points, i, sense) =>
  points.flatMap((p, j) => (j !== i && dominates(p, points[i], sense) ? [j] : []));

/** Indices of the points that points[i] dominates. */
export const dominatedBy = (points, i, sense) =>
  points.flatMap((p, j) => (j !== i && dominates(points[i], p, sense) ? [j] : []));

/** Indices of the Pareto-optimal (non-dominated) points. O(n^2), any number of objectives. */
export const frontier = (points, sense) =>
  points.flatMap((p, i) => (points.some((q, j) => j !== i && dominates(q, p, sense)) ? [] : [i]));

/** Indices of the weakly Pareto-optimal points: nothing is strictly better in every objective. */
export const weaklyEfficient = (points, sense) =>
  points.flatMap((p, i) => (points.some((q, j) => j !== i && strictlyDominates(q, p, sense)) ? [] : [i]));

/**
 * Two objectives, sort and sweep, O(n log n). Returns frontier indices ordered from best to worst
 * in objective 0 (so from worst to best in objective 1). Exact duplicates are all kept.
 */
export function frontier2D(points, sense) {
  const o = points.map((p) => orient(p, sense));
  const order = o.map((_, i) => i).sort((a, b) => o[a][0] - o[b][0] || o[a][1] - o[b][1]);
  const out = [];
  let best = Infinity;
  let bestAt = null;
  for (const i of order) {
    if (o[i][1] < best) {
      best = o[i][1];
      bestAt = o[i];
      out.push(i);
    } else if (bestAt && o[i][0] === bestAt[0] && o[i][1] === bestAt[1]) out.push(i);
  }
  return out;
}

/** Non-dominated sorting by peeling: rank 1 is the frontier, rank 2 the frontier of the rest, ... */
export function ranks(points, sense) {
  const rank = new Array(points.length).fill(0);
  let left = points.map((_, i) => i);
  for (let level = 1; left.length; level++) {
    const front = frontier(left.map((i) => points[i]), sense).map((k) => left[k]);
    for (const i of front) rank[i] = level;
    left = left.filter((i) => rank[i] === 0);
  }
  return rank;
}

/** Ideal (utopia) point: the best value of each objective taken separately. Usually not attainable. */
export function ideal(points, sense) {
  const o = points.map((p) => orient(p, sense));
  return points[0].map((_, i) => Math.min(...o.map((p) => p[i])) * signOf(sense, i));
}

/** Nadir point: the worst value of each objective over the frontier. */
export function nadir(points, sense) {
  const front = frontier(points, sense).map((i) => orient(points[i], sense));
  return points[0].map((_, i) => Math.max(...front.map((p) => p[i])) * signOf(sense, i));
}

/** Weighted sum: score = sum of w_i * f_i (after orienting). Returns the winner and every score. */
export function weightedSum(points, weights, sense) {
  const scores = points.map((p) => orient(p, sense).reduce((sum, value, i) => sum + weights[i] * value, 0));
  let index = 0;
  scores.forEach((score, i) => {
    if (score < scores[index] - 1e-12) index = i;
  });
  return { index, score: scores[index], scores };
}

/**
 * Two objectives: sweep the weight w on objective 0 from 0 to 1 (objective 1 gets 1 - w) and report
 * which point wins on which interval. Points that appear here are the "supported" frontier points:
 * the ones on the convex hull of the frontier. Returns [{ from, to, index }] in increasing w.
 */
export function weightSweep2D(points, sense) {
  const o = points.map((p) => orient(p, sense));
  const front = frontier2D(points, sense).slice().reverse(); // start from the best in objective 1
  const out = [];
  let at = 0;
  let k = 0;
  while (at < 1 && k < front.length) {
    const here = o[front[k]];
    let next = -1;
    let cut = 1;
    for (let m = k + 1; m < front.length; m++) {
      const there = o[front[m]];
      // here wins while w*here0 + (1-w)*here1 <= w*there0 + (1-w)*there1
      const gain = here[0] - there[0]; // > 0: "there" is better in objective 0
      const loss = there[1] - here[1]; // > 0: "there" is worse in objective 1
      if (gain <= 0) continue;
      const w = loss / (loss + gain);
      if (w < cut - 1e-12 || (Math.abs(w - cut) <= 1e-12 && next >= 0 && m > next)) {
        cut = w;
        next = m;
      }
    }
    if (cut > at + 1e-12 || next < 0) out.push({ from: at, to: next < 0 ? 1 : cut, index: front[k] });
    if (next < 0) break;
    at = cut;
    k = next;
  }
  return out;
}

/** Frontier points some weighted sum can find (convex-hull points), two objectives. */
export const supported2D = (points, sense) => weightSweep2D(points, sense).map((step) => step.index);

/** Frontier points no weighted sum can find: they sit in a dent of the frontier. */
export function unsupported2D(points, sense) {
  const keep = new Set(supported2D(points, sense));
  return frontier2D(points, sense).filter((i) => !keep.has(i));
}

/**
 * Epsilon-constraint: make objective `minimise` as good as possible while objective `cap` is no worse
 * than `eps`. Ties are broken by the capped objective, so the answer is Pareto-optimal.
 * Returns the index, or -1 when no point meets the cap.
 */
export function epsilonConstraint(points, eps, { minimise = 0, cap = 1 } = {}, sense) {
  const limit = eps * signOf(sense, cap);
  let index = -1;
  points.forEach((p, i) => {
    const o = orient(p, sense);
    if (o[cap] > limit + 1e-12) return;
    if (index < 0) return void (index = i);
    const best = orient(points[index], sense);
    if (o[minimise] < best[minimise] - 1e-12 || (Math.abs(o[minimise] - best[minimise]) <= 1e-12 && o[cap] < best[cap])) index = i;
  });
  return index;
}

/** Weighted Chebyshev: minimise the largest weighted distance to a reference point (default: the ideal). */
export function chebyshev(points, weights, reference, sense) {
  const z = orient(reference ?? ideal(points, sense), sense);
  const scores = points.map((p) => Math.max(...orient(p, sense).map((value, i) => weights[i] * (value - z[i]))));
  let index = 0;
  scores.forEach((score, i) => {
    const better = score < scores[index] - 1e-12;
    const tie = Math.abs(score - scores[index]) <= 1e-12 && dominates(points[i], points[index], sense);
    if (better || tie) index = i;
  });
  return { index, score: scores[index], scores };
}

/**
 * The staircase (attainment surface) of a two-objective frontier, as a polyline in data units.
 * `bounds` = [worst0, worst1] closes the stair at the far edges of the plot.
 */
export function staircase(points, sense, bounds) {
  const front = frontier2D(points, sense).map((i) => points[i]);
  if (!front.length) return [];
  const out = [[front[0][0], bounds ? bounds[1] : front[0][1]]];
  front.forEach((p, k) => {
    out.push([p[0], p[1]]);
    const next = front[k + 1];
    out.push(next ? [next[0], p[1]] : [bounds ? bounds[0] : p[0], p[1]]);
  });
  return out;
}

/** Area dominated by the frontier and bounded by a reference point, two objectives. */
export function hypervolume2D(points, reference, sense) {
  const ref = orient(reference, sense);
  const front = frontier2D(points, sense)
    .map((i) => orient(points[i], sense))
    .filter((p) => p[0] < ref[0] && p[1] < ref[1]);
  let area = 0;
  front.forEach((p, k) => {
    const next = front[k + 1] ? front[k + 1][0] : ref[0];
    area += (next - p[0]) * (ref[1] - p[1]);
  });
  return area;
}

/**
 * Expected number of non-dominated points among n independent random points with d continuous,
 * independent objectives: E(n, 1) = 1, E(n, d) = sum over k = 1..n of E(k, d - 1) / k.
 * For d = 2 this is the harmonic number H_n; in general it grows like (ln n)^(d-1) / (d-1)!.
 */
export function expectedFrontierSize(n, d) {
  let row = new Array(n + 1).fill(1);
  for (let dim = 2; dim <= d; dim++) {
    const next = new Array(n + 1).fill(0);
    for (let k = 1; k <= n; k++) next[k] = next[k - 1] + row[k] / k;
    row = next;
  }
  return row[n];
}

/** Small seeded generator (mulberry32) so demos are repeatable. */
export function randomSource(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** n random points in the unit cube with d objectives. */
export const randomPoints = (n, d, random = randomSource()) =>
  Array.from({ length: n }, () => Array.from({ length: d }, () => random()));

// --- A continuous problem with a closed-form frontier (Schaffer, 1985) -----------------------
// One decision variable x; minimise f1 = x^2 and f2 = (x - 2)^2.
// Pareto set: 0 <= x <= 2. Pareto front: f2 = (sqrt(f1) - 2)^2 for 0 <= f1 <= 4.
export const schaffer = {
  objectives: (x) => [x * x, (x - 2) * (x - 2)],
  paretoSet: [0, 2],
  isEfficient: (x) => x >= 0 && x <= 2,
  front: (f1) => (Math.sqrt(f1) - 2) ** 2,
  /** Slope df2/df1 along the front at decision x (0 < x <= 2): the rate one objective is traded for the other. */
  tradeOff: (x) => (x - 2) / x,
  /** The x a weighted sum w*f1 + (1-w)*f2 picks: x = 2(1 - w). The front is convex, so every point is reachable. */
  weightedChoice: (w) => 2 * (1 - w),
};

// --- A two-person, two-good exchange economy (Edgeworth box) ---------------------------------
// Cobb-Douglas utilities: uA = x^a * y^(1-a), uB = (X-x)^b * (Y-y)^(1-b), totals X and Y.
export function edgeworth({ a = 0.8, b = 0.5, X = 10, Y = 10 } = {}) {
  const alpha = a / (1 - a);
  const beta = b / (1 - b);
  const uA = (x, y) => x ** a * y ** (1 - a);
  const uB = (x, y) => (X - x) ** b * (Y - y) ** (1 - b);
  return {
    a, b, X, Y, uA, uB,
    /** Marginal rate of substitution of each person at A's bundle (x, y). */
    mrsA: (x, y) => (alpha * y) / x,
    mrsB: (x, y) => (beta * (Y - y)) / (X - x),
    /** Contract curve: the Pareto-efficient allocations, where the two rates are equal. */
    contract: (x) => (beta * x * Y) / (alpha * X + (beta - alpha) * x),
    /** A's indifference curve through (x0, y0), as y(x). */
    curveA: (x0, y0) => (x) => (uA(x0, y0) / x ** a) ** (1 / (1 - a)),
    /** B's indifference curve through (x0, y0), as y(x) in A's coordinates. */
    curveB: (x0, y0) => (x) => Y - (uB(x0, y0) / (X - x) ** b) ** (1 / (1 - b)),
    /** True when moving from (x0, y0) to (x, y) leaves nobody worse off and somebody better off. */
    improves: (x0, y0, x, y) => dominates([-uA(x, y), -uB(x, y)], [-uA(x0, y0), -uB(x0, y0)]),
  };
}

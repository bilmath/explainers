// Fig 3, "The fence": the epsilon-constraint method. A rip fence caps time at epsilon; a pusher bar
// comes in from the cheap side and stops on the first allowed pin, the cheapest option under the cap.
//   node Pareto-Boundary/figures/fig3-fence.mjs [--light]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, kitScript } from "./kit.mjs";
import { UNIT, VIEW, benchOf, projectionOf, setPinState, worldOf } from "./bench.mjs";
import { epsilonConstraint, frontier, unsupported2D } from "../model/pareto.mjs";
import { IDS, OPTIONS, POINTS, SENSE } from "../model/data.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, "dist");
const light = process.argv.includes("--light");
const NAME = "fig3-fence";
const START = 6.0;
const LOW = 0.6;
const HIGH = 10;
const EMPTY_AT = 196; // carriage centre against its end stop when nothing is allowed

const P = projectionOf(k);
const bench = benchOf(k, P);
const at = (p) => k.iso(p, P);

// ---- the fixed part of the tool: two rails with guide rods and end stops --------------------
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const block = (plan, z, h, style, bevel = 0.5) => S(k.slabOf(plan, z, h, P, 4, bevel), style);

// far rail, along the time axis
const farRail = () => {
  const out = [block({ x: -32, y: -214, w: 14, d: 211, r: 2 }, 0, 2.5, { tone: "mid" })];
  for (const x of [-30.5, -21.5]) out.push(block({ x, y: -212, w: 2, d: 205, r: 0.8 }, 2.5, 1.5, { tone: "mid", crease: "none" }, 0.3));
  for (const [y, d] of [[-214, 2.5], [-8, 5]]) {
    out.push(block({ x: -32, y, w: 14, d, r: 1 }, 0, 6.5, { tone: "mid" }, 0.4));
    out.push(D([at([-29.5, y + d / 2, 6.5]), at([-20.5, y + d / 2, 6.5])], { size: 0.6 }));
  }
  return out.join("");
};
// near rail, along the cost axis
const nearRail = () => {
  const out = [block({ x: -12, y: 18, w: 225, d: 13, r: 2 }, 0, 2.5, { tone: "mid" })];
  for (const y of [19.5, 27.5]) out.push(block({ x: -5, y, w: 212, d: 2, r: 0.8 }, 2.5, 1.5, { tone: "mid", crease: "none" }, 0.3));
  for (const [x, w] of [[-12, 8], [206, 7]]) {
    out.push(block({ x, y: 17, w, d: 15, r: 2 }, 0, 6.5, { tone: "mid" }));
    out.push(D([at([x + w / 2, 20.5, 6.5]), at([x + w / 2, 28.5, 6.5])], { size: 0.7 }));
  }
  // the bumper the carriage meets when nothing is allowed
  out.push(block({ x: 204.6, y: 21, w: 1.4, d: 7, r: 0.4 }, 3, 3, { tone: "hi", crease: "none" }, 0.2));
  return out.join("");
};

// ---- the moving parts, shared by the build and the page (no outer references) ---------------
/**
 * eps: where the fence stands now; cost: the cost the pusher's index reads now.
 * pins: [{ id, at:[cost,time] }]. Returns SVG strings and the numbers the painter's order needs.
 */
function toolOf(K, P, eps, cost, pins) {
  const U = K.UNIT;
  const S = (paths, style) => K.solidSvg(paths, style);
  const L = (d, style) => K.lineSvg(d, style);
  const D = (points, style) => K.dotsSvg(points, style);
  const block = (plan, z, h, style, bevel = 0.5) => S(K.slabOf(plan, z, h, P, 4, bevel), style);
  const at = (p) => K.iso(p, P);
  const tri = (points, z, h) => S(K.extrude(points, z, h, P, { convex: true }), { tone: "hi", crease: "lo" });
  const knob = (x, y, z, r) =>
    S(K.cylinder(x, y, r * 0.55, z, 1.6, P, 20), { tone: "mid" }) +
    S(K.cylinder(x, y, r, z + 1.6, 4, P, 28, 0.4), { tone: "mid" }) +
    L(K.knurl(x, y, r, z + 1.6, z + 5.6, 22, P, 0.5), { tone: "lo" }) +
    L(K.ring(x, y, r * 0.5, z + 5.6, P, 16), { tone: "lo" }) +
    D([at([x, y, z + 5.6])], { size: 0.7, tone: "hi" });

  // the fence: allowed means time <= eps; its near face stands just past that line
  const yF = -eps * U;
  const f0 = yF - 5.2;
  const f1 = yF - 2.3;
  const yc = (f0 + f1) / 2;
  // a pin standing in the bar's own line passes through a relief cut
  const gaps = pins
    .map((pin) => ({ id: pin.id, x: pin.at[0] * U, y: -pin.at[1] * U }))
    .filter((p) => Math.max(f0 - p.y, p.y - f1, 0) < 2.25)
    .sort((a, b) => a.x - b.x)
    .slice(0, 3);
  const edges = [-24, ...gaps.flatMap((g) => [g.x - 3.2, g.x + 3.2]), 203];
  const fence = [];
  for (let s = 0; s < edges.length; s += 2) {
    const [a, b] = [edges[s], edges[s + 1]];
    let marks = "";
    for (let u = 0; u <= 180; u += 10) if (u > a + 2 && u < b - 2) marks += K.lineOnTop([u, f0], [u, f0 + (u % 20 ? 1.1 : 1.9)], 10, P);
    const screws = [-21, 192].filter((u) => u > a + 2 && u < b - 2).map((u) => at([u, yc, 10]));
    let svg = "";
    // the far-end glide foot under the last length
    if (s === edges.length - 2) {
      svg +=
        block({ x: 196.5, y: f0 - 0.6, w: 6, d: f1 - f0 + 1.2, r: 0.6 }, 0, 1.4, { tone: "lo", crease: "none" }, 0.3) +
        block({ x: 197.5, y: f0, w: 4, d: f1 - f0, r: 0.5 }, 1.4, 6, { tone: "mid" }, 0.3);
    }
    svg +=
      block({ x: a, y: f0, w: b - a, d: f1 - f0, r: 0.5 }, 7.4, 2.6, { tone: "hi", crease: "lo" }, 0.35) +
      L(marks, { tone: "mid" }) +
      D(screws, { size: 0.6, tone: "hi" });
    fence.push(svg);
  }
  while (fence.length < 4) fence.push("");

  // the far carriage: bushings on the two rods, a thumb screw clamp, and the index on the time ruler
  const bush = (y) => [-31.3, -22.3].map((x) => block({ x, y, w: 3.6, d: 1.4, r: 0.4 }, 2.4, 3, { tone: "mid", crease: "none" }, 0.2)).join("");
  const plan = { x: -34, y: yc - 6.5, w: 16, d: 13, r: 2.5 };
  const carFar =
    bush(yc - 7.7) +
    block(plan, 4, 3.4, { tone: "mid", inner: L(K.sideSeam(plan, 5.6, P, 4), { tone: "faint" }) }) +
    bush(yc + 6.3) +
    D([[-32, yc - 4.4], [-32, yc + 4.4], [-20.5, yc - 4.4], [-20.5, yc + 4.4]].map(([x, y]) => at([x, y, 7.4])), { size: 0.55 }) +
    knob(-28.6, yc, 7.4, 3.8) +
    block({ x: -19, y: yF - 2.6, w: 2.5, d: 5.2, r: 0.4 }, 4, 1.4, { tone: "mid", crease: "none" }, 0.2) +
    tri([[-17, yF - 2.4], [-10.5, yF], [-17, yF + 2.4]], 4, 1.2);

  // the pusher: its contact face touches a stem (radius 2.2) standing at the chosen cost
  const face = cost * U - 2.2;
  const xc = face - 2.5;
  // its free end reaches the fence, and never covers a pin that stands behind its face
  let top = yF + 0.5;
  for (const pin of pins) if (pin.at[0] * U - 2.2 < face - 0.05) top = Math.max(top, -pin.at[1] * U + 2.6);
  top = Math.min(top, -4);
  let rules = "";
  for (let y = -10; y > top + 3; y -= 10) rules += K.lineOnTop([face - 5, y], [face - 5 + (y % 20 ? 1.3 : 2.2), y], 10, P);
  const pusher =
    block({ x: face - 5, y: top, w: 3.8, d: 23 - top, r: 0.6 }, 7.4, 2.6, { tone: "hi", crease: "lo" }, 0.35) +
    block({ x: face - 1.2, y: top + 0.4, w: 1.2, d: -top - 1.4, r: 0.25 }, 7.4, 2.6, { tone: "mid", crease: "none" }, 0.2) +
    L(rules, { tone: "mid" }) +
    D([at([face - 3.1, top + 1.8, 10]), at([face - 3.1, 19, 10]), at([face - 3.1, 8, 10])], { size: 0.6, tone: "hi" });

  // the near carriage, with the index reading the chosen cost on the cost ruler
  const bushX = (x) => [18.7, 26.7].map((y) => block({ x, y, w: 1.4, d: 3.6, r: 0.4 }, 2.4, 3, { tone: "mid", crease: "none" }, 0.2)).join("");
  const near = { x: xc - 8, y: 17, w: 16, d: 16, r: 2.5 };
  const ix = cost * U;
  const carNear =
    block({ x: ix - 1.6, y: 15.8, w: 3.2, d: 2.4, r: 0.3 }, 4, 1.4, { tone: "mid", crease: "none" }, 0.2) +
    tri([[ix, 10.6], [ix + 2.4, 16.2], [ix - 2.4, 16.2]], 4, 1.2) +
    bushX(xc - 9.2) +
    block(near, 4, 3.4, { tone: "mid", inner: L(K.sideSeam(near, 5.6, P, 4), { tone: "faint" }) }) +
    bushX(xc + 7.8) +
    D([[xc - 5.6, 19.4], [xc + 5.6, 19.4], [xc - 5.6, 30.6], [xc + 5.6, 30.6]].map(([x, y]) => at([x, y, 7.4])), { size: 0.55 }) +
    knob(xc, 27.6, 7.4, 3.8);

  return { carFar, fence, carNear, pusher, gaps: gaps.map((g) => g.id), yc, face };
}

/** Painter's order of one stem: beyond the fence, in a relief cut, behind the pusher, or in front. */
function slotOf(pin, tool, unit) {
  const cut = tool.gaps.indexOf(pin.id);
  if (cut >= 0) return `g${cut}`;
  if (-pin.at[1] * unit < tool.yc) return "s0";
  return pin.at[0] * unit - 2.2 >= tool.face - 0.05 ? "s2" : "s1";
}

/** Dim or restore one pin. Fenced pins lose their knurl and dot and are struck through. */
function setPin(set, root, id, state) {
  set(root, id, state === "winner" ? "optimal" : state === "allowed" ? "selected" : "idle");
  const fenced = state === "fenced";
  for (const group of root.querySelectorAll(`[data-pin="${id}"]`)) {
    group.setAttribute("data-fenced", String(fenced));
    if (fenced) for (const edge of group.querySelectorAll(".iso-edge")) edge.setAttribute("data-tone", "lo");
    for (const n of group.querySelectorAll("[data-grip]")) n.style.display = fenced ? "none" : "";
    const struck = group.querySelector("[data-struck]");
    if (struck) struck.style.display = fenced ? "" : "none";
  }
}

// ---- readout words, from the model ----------------------------------------------------------
function wordsOf(eps, i, options) {
  const cap = `cap: time ≤ ${eps.toFixed(1)}`;
  if (i < 0) return `${cap} · nothing allowed`;
  const o = options[i];
  const tied = options.filter((p) => p !== o && p.cost === o.cost && p.time <= eps).map((p) => p.id);
  const tie = tied.length ? ` · tie with ${tied.join(", ")}, ${o.id} is faster` : "";
  return `${cap} · cheapest allowed ${o.id} · cost ${o.cost.toFixed(1)}${tie}`;
}

// ---- static picture at the start cap --------------------------------------------------------
const chosen = epsilonConstraint(POINTS, START, { minimise: 0, cap: 1 }, SENSE);
const pinList = bench.pins.map(({ id, at: p }) => ({ id, at: p }));
const tool = toolOf({ ...k, UNIT }, P, START, POINTS[chosen][0], pinList);
const stems = {};
for (const pin of bench.pins) (stems[slotOf(pin, tool, UNIT)] ||= []).push(pin.stem);

// Each head gets its grip marks tagged (so a fenced pin can lose them) and a hidden strike across it.
const heads = bench.pins.map((pin) => {
  const [x, y] = pin.world;
  const r = 5.6 * Math.SQRT1_2;
  const strike = L(k.lineOnTop([x - r, y - r], [x + r, y + r], 19, P) + k.lineOnTop([x - r, y + r], [x + r, y - r], 19, P), { tone: "mid" });
  const html = pin.head
    .replace(/(<path class="iso-line" data-tone="lo"[^>]*\/>)/g, "<g data-grip>$1</g>")
    .replace(/(<g class="iso-dots"[^>]*>.*?<\/g>)/, "<g data-grip>$1</g>");
  return html.replace(/<\/g>$/, `<g data-struck style="display:none">${strike}</g></g>`);
});

const slot = (key) => `<g data-slot="${key}">${(stems[key] || []).join("")}</g>`;
const part = (key, svg) => `<g data-tool="${key}">${svg}</g>`;
const body = [
  bench.back,
  bench.rings,
  bench.flanges,
  farRail(),
  part("carFar", tool.carFar),
  slot("s0"),
  part("fence0", tool.fence[0]),
  slot("g0"),
  part("fence1", tool.fence[1]),
  slot("g1"),
  part("fence2", tool.fence[2]),
  slot("g2"),
  part("fence3", tool.fence[3]),
  slot("s1"),
  nearRail(),
  part("carNear", tool.carNear),
  part("pusher", tool.pusher),
  slot("s2"),
  heads.join(""),
].join("");

const FRONT = frontier(POINTS, SENSE).map((i) => IDS[i]);
const DENT = unsupported2D(POINTS, SENSE).map((i) => IDS[i]);
const svg = k.figureSvg({
  width: VIEW.width,
  height: VIEW.height,
  label: `A pegboard on a bench with ${OPTIONS.length} pins, cost and time rulers along two edges. A fence across the board caps time. A pusher bar comes in from the cheap side and stops against the first pin that the fence still allows: the cheapest option within the time cap. Pins beyond the fence are dimmed and struck through.`,
  body,
});

const words = wordsOf(START, chosen, OPTIONS);
const card = k.plateHtml({
  fig: "Fig 3",
  title: "The fence",
  hint: "Point or ↑ ↓",
  readout: words,
  keys: [
    { mark: "lit", label: "Lit pin: the cheapest option the fence allows" },
    { mark: "edge", label: "Struck, dim pins are beyond the fence: they take too long" },
    { mark: "raised", label: "Fence caps time; the pusher finds the lowest cost under it" },
  ],
  caption: `The epsilon-constraint method puts a cap on one objective and optimises the other (illustrative numbers). Here time must be at most ε hours, and among what is left the cheapest wins; equal costs are broken by the smaller time. Lowering the cap picks ${FRONT.join(", ")} in turn, which is the whole frontier, including ${DENT.join(", ")}, which no weighted sum can find.`,
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Time cap fence on a pegboard: arrow keys lower or raise the cap" aria-valuemin="${LOW}" aria-valuemax="${HIGH}" aria-valuenow="${START}" aria-valuetext="${words}">${svg}</div>`,
});

const fragment = `<div class="iso" data-figure="${NAME}">${card}</div>`;

// ---- live code ------------------------------------------------------------------------------
/** Mounts on one figure root and only queries inside it. */
function mount(root, DATA) {
  const { P, pins, options, start, low, high, emptyAt, name, sense, unit } = DATA;
  const KIT = { UNIT: unit, iso, slabOf, lineSvg, lineOnTop, solidSvg, dotsSvg, cylinder, knurl, ring, sideSeam, extrude };
  const points = options.map((o) => [o.cost, o.time]);
  const ids = options.map((o) => o.id);
  const stage = root.querySelector(".iso-stage");
  const svg = stage.querySelector("svg");
  const readout = root.querySelector("[data-readout]");
  const tools = Object.fromEntries([...svg.querySelectorAll("[data-tool]")].map((n) => [n.dataset.tool, n]));
  const slots = Object.fromEntries([...svg.querySelectorAll("[data-slot]")].map((n) => [n.dataset.slot, n]));
  const stemOf = Object.fromEntries(ids.map((id) => [id, svg.querySelector(`[data-pin="${id}"][data-part="stem"]`)]));
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const emptyCost = (emptyAt + 4.7) / unit;
  const pick = (eps) => epsilonConstraint(points, eps, { minimise: 0, cap: 1 }, sense);
  const costFor = (i) => (i < 0 ? emptyCost : points[i][0]);
  const clamp = (v) => Math.min(high, Math.max(low, Math.round(v * 10) / 10));

  let cap = start; // the cap asked for, in tenths
  let eps = start; // where the fence is drawn
  let cost = costFor(pick(start)); // where the pusher is drawn
  let frame = 0, last = 0, clock = 0, visible = false, idle = 0, hovering = false, way = -1;
  let touring = !still.matches;
  let slotKey = "";
  let toolKey = "";
  const shown = {};
  const html = {};

  function draw() {
    const i = pick(cap);
    const key = `${eps.toFixed(3)}|${cost.toFixed(3)}`;
    if (key !== toolKey) {
      toolKey = key;
      const tool = toolOf(KIT, P, eps, cost, pins);
      const parts = { carFar: tool.carFar, carNear: tool.carNear, pusher: tool.pusher };
      tool.fence.forEach((s, n) => (parts[`fence${n}`] = s));
      for (const part in parts) {
        if (html[part] !== parts[part]) tools[part].innerHTML = html[part] = parts[part];
      }
      const order = {};
      for (const pin of pins) (order[slotOf(pin, tool, unit)] ||= []).push(pin.id);
      const next = JSON.stringify(order);
      if (next !== slotKey) {
        slotKey = next;
        for (const s in order) order[s].forEach((id) => slots[s].appendChild(stemOf[id]));
      }
    }
    const arrived = cost === costFor(i) && eps === cap;
    ids.forEach((id, j) => {
      const state = points[j][1] > cap ? "fenced" : j === i && arrived ? "winner" : "allowed";
      if (shown[id] !== state) {
        shown[id] = state;
        setPin(setPinState, svg, id, state);
      }
    });
    const text = wordsOf(cap, i, options);
    if (readout.textContent !== text) readout.textContent = text;
  }
  function set(value) {
    const next = clamp(value);
    if (next === cap) return;
    cap = next;
    stage.setAttribute("aria-valuenow", String(cap));
    stage.setAttribute("aria-valuetext", wordsOf(cap, pick(cap), options));
    run();
  }
  const ease = (from, to, share, near) => (Math.abs(to - from) < near ? to : from + (to - from) * share);
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    if (touring && !still.matches) {
      clock += dt;
      // a longer stay at both ends of the travel
      const wait = cap === high || cap === low ? 1.8 : 0.17;
      if (clock > wait) {
        clock = 0;
        if (cap >= high) way = -1;
        if (cap <= low) way = 1;
        set(cap + way * 0.1);
      }
    }
    const to = costFor(pick(cap));
    eps = still.matches ? cap : ease(eps, cap, 1 - Math.exp(-dt / 0.09), 0.004);
    cost = still.matches ? to : ease(cost, to, 1 - Math.exp(-dt / 0.2), 0.01);
    draw();
    const settled = !(touring && !still.matches) && eps === cap && cost === to;
    frame = visible && !settled ? requestAnimationFrame(tick) : 0;
  }
  function run() {
    if (!frame && visible) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  function hold() {
    touring = false;
    clearTimeout(idle);
  }
  function release() {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (hovering || still.matches) return;
      touring = true;
      clock = 0;
      run();
    }, 3600);
  }
  // The pointer is read back onto the plane of the fence, so the fence follows it.
  function capAt(event) {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse());
    const o = iso([0, 0, 8.7], P);
    const ux = iso([1, 0, 8.7], P);
    const uy = iso([0, 1, 8.7], P);
    const [a, c, b, d] = [ux[0] - o[0], ux[1] - o[1], uy[0] - o[0], uy[1] - o[1]];
    const y = (a * (p.y - o[1]) - c * (p.x - o[0])) / (a * d - b * c);
    return -(y + 3.75) / unit;
  }
  const point = (event) => {
    hovering = event.pointerType === "mouse";
    hold();
    const v = capAt(event);
    if (v !== null) set(v);
    if (!hovering) release();
  };
  stage.addEventListener("pointermove", point);
  stage.addEventListener("pointerdown", point);
  stage.addEventListener("pointerleave", () => {
    hovering = false;
    release();
  });
  stage.addEventListener("focus", hold);
  stage.addEventListener("blur", release);
  stage.addEventListener("keydown", (event) => {
    let to = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") to = cap + 0.1;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = cap - 0.1;
    if (event.key === "Home") to = high;
    if (event.key === "End") to = low;
    if (to === null) return;
    event.preventDefault();
    hold();
    set(to);
    release();
  });
  new IntersectionObserver(
    (entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) run();
    },
    { rootMargin: "120px 0px" },
  ).observe(stage);
  root.setAttribute("data-mounted", name);
  draw();
}

const DATA = {
  name: NAME,
  P,
  options: OPTIONS,
  pins: pinList,
  start: START,
  low: LOW,
  high: HIGH,
  emptyAt: EMPTY_AT,
  sense: SENSE,
  unit: UNIT,
};
const model = readFileSync(join(HERE, "..", "model", "pareto.mjs"), "utf8").replace(/^export /gm, "");
const live = [
  `// Generated by figures/${NAME}.mjs. Do not edit.`,
  kitScript(),
  `const { epsilonConstraint } = (() => {\n${model}\nreturn { epsilonConstraint };\n})();`,
  setPinState.toString(),
  setPin.toString(),
  toolOf.toString(),
  slotOf.toString(),
  wordsOf.toString(),
  mount.toString(),
  `for (const root of document.querySelectorAll('[data-figure="${NAME}"]:not([data-mounted])')) mount(root, ${JSON.stringify(DATA)});`,
  "",
].join("\n");

// ---- write ----------------------------------------------------------------------------------
const EXTRA_CSS = `.iso .iso-stage{outline:none;touch-action:pan-y;cursor:crosshair}
.iso .iso-stage:focus-visible{outline:1px solid var(--anatomy-muted);outline-offset:6px}
@media (max-width:560px){.iso .iso-stage{margin:0 -12px}}`;

mkdirSync(DIST, { recursive: true });
writeFileSync(join(DIST, "iso.css"), `${k.ISO_CSS}${EXTRA_CSS}\n`);
writeFileSync(join(DIST, `${NAME}.fragment.html`), `${fragment}\n`);
writeFileSync(join(DIST, `${NAME}.live.js`), live);
const theme = light ? "light" : "dark";
const themed = light ? fragment.replace(`data-figure="${NAME}"`, `data-figure="${NAME}" data-theme="light"`) : fragment;
const page = k
  .pageHtml({ title: "Fig 3 · The fence", theme, body: themed, script: live })
  .replace("</style>", `${EXTRA_CSS}</style>`);
writeFileSync(join(DIST, `${NAME}${light ? "-light" : ""}.html`), page);
console.log(`wrote dist/${NAME}${light ? "-light" : ""}.html, fragment, live.js, iso.css · scale ${P.scale.toFixed(3)}`);

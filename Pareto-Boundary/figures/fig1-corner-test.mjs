// Fig 1, "The corner test": Pareto dominance as a try square held by two edge carriages.
// The inner corner of the square sits on the selected pin and its blades run back to the two
// rulers, so what lies between them is exactly what is at least as good on both objectives.
//   node Pareto-Boundary/figures/fig1-corner-test.mjs [--light]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, kitScript } from "./kit.mjs";
import { UNIT, VIEW, benchOf, projectionOf, setPinState, worldOf } from "./bench.mjs";
import { dominates, dominatorsOf, frontier } from "../model/pareto.mjs";
import { IDS, OPTIONS, POINTS, SENSE } from "../model/data.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, "dist");
const light = process.argv.includes("--light");
const NAME = "fig1-corner-test";
const START = "H";
const TOUR = ["H", "G", "I", "C", "D", "K", "B", "J", "E", "L", "A", "F"];

const P = projectionOf(k);
const bench = benchOf(k, P);
const at = (p) => k.iso(p, P);

// ---- the fixed part of the tool: two rails with end stops -----------------------------------
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const block = (plan, z, h, style, bevel = 0.5) => S(k.slabOf(plan, z, h, P, 4, bevel), style);

// far rail (along the time axis, outside cost = 0)
const farRail = () => {
  const out = [block({ x: -30, y: -208, w: 10, d: 222, r: 2 }, 0, 2.5, { tone: "mid" })];
  out.push(L(k.lineOnTop([-25, -199], [-25, 5], 2.5, P), { tone: "faint", free: true }));
  for (const y of [-208, 6]) {
    out.push(block({ x: -32, y, w: 14, d: 8, r: 2 }, 0, 6.5, { tone: "mid" }));
    out.push(D([at([-28.5, y + 4, 6.5]), at([-21.5, y + 4, 6.5])], { size: 0.7 }));
  }
  return out.join("");
};
// near rail (along the cost axis, outside time = 0)
const nearRail = () => {
  const out = [block({ x: -12, y: 19, w: 226, d: 10, r: 2 }, 0, 2.5, { tone: "mid" })];
  out.push(L(k.lineOnTop([-4, 24], [206, 24], 2.5, P), { tone: "faint", free: true }));
  for (const x of [-12, 206]) {
    out.push(block({ x, y: 17, w: 8, d: 14, r: 2 }, 0, 6.5, { tone: "mid" }));
    out.push(D([at([x + 4, 20.5, 6.5]), at([x + 4, 27.5, 6.5])], { size: 0.7 }));
  }
  return out.join("");
};

// ---- the moving part, shared by the build and the page (no outer references) ----------------
/** Everything that depends on where the corner is, as SVG strings keyed by slot. */
function squareOf(K, P, cost, time) {
  const x = cost * K.UNIT;
  const y = -time * K.UNIT;
  const S = (paths, style) => K.solidSvg(paths, style);
  const L = (d, style) => K.lineSvg(d, style);
  const D = (points, style) => K.dotsSvg(points, style);
  const block = (plan, z, h, style, bevel = 0.5) => S(K.slabOf(plan, z, h, P, 4, bevel), style);
  const at = (p) => K.iso(p, P);

  // blade along the cost axis: from the far carriage to just past the pin, on the "more time" side
  const inner = y - 2.5;
  let marks = "";
  let big = "";
  for (let u = 0; u <= x - 4; u += 4) {
    const long = u % 20 === 0;
    const d = K.lineOnTop([u, inner], [u, inner - (long ? 3.2 : 1.6)], 5.5, P);
    if (long) big += d;
    else marks += d;
  }
  const bladeH =
    block({ x: -18, y: y - 8.5, w: x + 18 + 8.5, d: 6, r: 1 }, 3, 2.5, { tone: "hi", crease: "lo" }, 0.4) +
    L(marks, { tone: "lo" }) + L(big, { tone: "mid" });

  // blade along the time axis: from the near carriage to the corner, on the "more cost" side
  const side = x + 2.5;
  marks = "";
  big = "";
  for (let u = 0; u <= -y - 4; u += 4) {
    const long = u % 20 === 0;
    const d = K.lineOnTop([side, -u], [side + (long ? 3.2 : 1.6), -u], 5.5, P);
    if (long) big += d;
    else marks += d;
  }
  const bladeV =
    block({ x: side, y: y - 8.5, w: 6, d: -y + 8.5 + 18, r: 1 }, 3, 2.5, { tone: "hi", crease: "lo" }, 0.4) +
    L(marks, { tone: "lo" }) + L(big, { tone: "mid" });

  // corner block with two screws
  const corner =
    block({ x: x + 2.2, y: y - 10, w: 8, d: 7.8, r: 1.6 }, 3, 4.5, { tone: "hi", crease: "lo" }, 0.6) +
    L(K.ring(x + 6.2, y - 6.1, 2.2, 7.5, P, 16), { tone: "mid" }) +
    D([at([x + 6.2, y - 6.1, 7.5])], { size: 0.8, tone: "hi" });

  // carriages riding the rails, each with a lock knob and an index line on the ruler side
  const knob = (kx, ky) =>
    S(K.cylinder(kx, ky, 4.6, 9, 4, P, 28), { tone: "mid" }) +
    L(K.knurl(kx, ky, 4.6, 9, 13, 24, P, 0.6), { tone: "lo" }) +
    L(K.ring(kx, ky, 1.8, 13, P, 16), { tone: "lo" }) +
    D([at([kx, ky, 13])], { size: 0.7, tone: "hi" });

  const yc = y - 5.5;
  const carFar =
    block({ x: -34, y: yc - 10, w: 16, d: 20, r: 3 }, 2.5, 6.5, { tone: "mid", inner: L(K.sideSeam({ x: -34, y: yc - 10, w: 16, d: 20, r: 3 }, 5, P, 4), { tone: "faint" }) }) +
    D([[-31, yc - 7], [-31, yc + 7], [-21, yc - 7], [-21, yc + 7]].map(([a, b]) => at([a, b, 9])), { size: 0.6 }) +
    knob(-26, yc);

  const xc = x + 5.5;
  const carNear =
    block({ x: xc - 10, y: 17, w: 20, d: 16, r: 3 }, 2.5, 6.5, { tone: "mid", inner: L(K.sideSeam({ x: xc - 10, y: 17, w: 20, d: 16, r: 3 }, 5, P, 4), { tone: "faint" }) }) +
    D([[xc - 7, 20], [xc + 7, 20], [xc - 7, 30], [xc + 7, 30]].map(([a, b]) => at([a, b, 9])), { size: 0.6 }) +
    knob(xc, 25);

  return { bladeH, bladeV, corner, carFar, carNear };
}

/** Painter's order among the pin stems and the two blades, by which side of each blade a pin is. */
function slotOf(pin, cost, time) {
  if (pin.at[1] > time + 1e-9) return 0; // beyond the cost blade: behind it
  return pin.at[0] <= cost + 1e-9 ? 1 : 2; // inside the corner, or past the time blade
}

// ---- readout words, from the model ----------------------------------------------------------
function wordsOf(o, beaters) {
  return `${o.id} · cost ${o.cost.toFixed(1)} · time ${o.time.toFixed(1)} · ${beaters.length ? `beaten by ${beaters.join(", ")}` : "nothing beats it"}`;
}
const beatersOf = (i) => dominatorsOf(POINTS, i, SENSE).map((j) => IDS[j]);

// ---- static picture at the start pin --------------------------------------------------------
const start = IDS.indexOf(START);
const [c0, t0] = POINTS[start];
const tool = squareOf({ ...k, UNIT }, P, c0, t0);
const stems = [[], [], []];
for (const pin of bench.pins) stems[slotOf(pin, c0, t0)].push(pin.stem);

const body = [
  bench.back,
  bench.rings,
  bench.flanges,
  farRail(),
  `<g data-tool="carFar">${tool.carFar}</g>`,
  `<g data-slot="0">${stems[0].join("")}</g>`,
  `<g data-tool="bladeH">${tool.bladeH}</g>`,
  `<g data-slot="1">${stems[1].join("")}</g>`,
  `<g data-tool="bladeV">${tool.bladeV}</g>`,
  `<g data-tool="corner">${tool.corner}</g>`,
  `<g data-slot="2">${stems[2].join("")}</g>`,
  bench.pins.map((pin) => pin.head).join(""),
  nearRail(),
  `<g data-tool="carNear">${tool.carNear}</g>`,
].join("");

const FRONT = frontier(POINTS, SENSE).map((i) => IDS[i]);
const svg = k.figureSvg({
  width: VIEW.width,
  height: VIEW.height,
  label: `A pegboard on a bench. Its two edges are rulers, cost and time, both better when smaller, meeting at a datum stop in the best corner. ${OPTIONS.length} pins stand for the options. A try square held by two carriages puts its inner corner on one pin; pins standing inside the square beat that pin on both counts or tie on one and win on the other.`,
  body,
});

const card = k.plateHtml({
  fig: "Fig 1",
  title: "The corner test",
  hint: "Hover or ← →",
  readout: wordsOf(OPTIONS[start], beatersOf(start)),
  keys: [
    { mark: "lit", label: "Lit pin: nothing stands in its corner, so it is Pareto-optimal" },
    { mark: "edge", label: "Ringed and capped pins beat the selected one" },
    { mark: "raised", label: "Try square: between its blades and the rulers is “at least as good on both”" },
  ],
  caption: `${OPTIONS.length} options scored on cost and time, smaller is better for both (illustrative numbers). Cost runs right and time runs up and away from the brass stop, the ideal corner. One option dominates another when it is no worse on both and better on at least one. ${FRONT.join(", ")} have empty corners: together they are the Pareto frontier.`,
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Try square on a pegboard: arrow keys move it from option to option" aria-valuemin="1" aria-valuemax="${OPTIONS.length}" aria-valuenow="${start + 1}" aria-valuetext="${wordsOf(OPTIONS[start], beatersOf(start))}">${svg}</div>`,
});

// The live code applies the pin states (lit, ringed) as soon as it mounts.
const fragment = `<div class="iso" data-figure="${NAME}">${card}</div>`;

// ---- live code ------------------------------------------------------------------------------
/** Mounts on one figure root and only queries inside it. */
function mount(root, DATA) {
  const { P, pins, options, tour, start, name, sense, unit } = DATA;
  const KIT = { UNIT: unit, iso, slabOf, lineSvg, lineOnTop, solidSvg, dotsSvg, cylinder, knurl, ring, sideSeam };
  const points = options.map((o) => [o.cost, o.time]);
  const ids = options.map((o) => o.id);
  const stage = root.querySelector(".iso-stage");
  const svg = stage.querySelector("svg");
  const readout = root.querySelector("[data-readout]");
  const tools = Object.fromEntries([...svg.querySelectorAll("[data-tool]")].map((n) => [n.dataset.tool, n]));
  const slots = [...svg.querySelectorAll("[data-slot]")];
  const stemOf = Object.fromEntries(ids.map((id) => [id, svg.querySelector(`[data-pin="${id}"][data-part="stem"]`)]));
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const heads = pins.map((pin) => ({ i: ids.indexOf(pin.id), xy: iso([pin.world[0], pin.world[1], 17], P) }));

  let target = start;
  let cost = points[start][0];
  let time = points[start][1];
  let frame = 0, last = 0, clock = 0, visible = false, idle = 0, hovering = false;
  let touring = !still.matches;
  let tourStep = tour.indexOf(ids[start]);
  let slotKey = "";
  const shown = {};

  function draw(moved) {
    const arrived = cost === points[target][0] && time === points[target][1];
    if (moved) {
      const tool = squareOf(KIT, P, cost, time);
      for (const part in tool) tools[part].innerHTML = tool[part];
    }
    const order = [[], [], []];
    for (const pin of pins) order[slotOf(pin, cost, time)].push(pin.id);
    const key = order.join("|");
    if (key !== slotKey) {
      slotKey = key;
      order.forEach((list, s) => list.forEach((id) => slots[s].appendChild(stemOf[id])));
    }
    // who stands in the corner right now
    const corner = arrived ? points[target] : [cost, time];
    const inside = ids.filter((_, j) => j !== target && dominates(points[j], corner, sense));
    ids.forEach((id, j) => {
      let state = inside.includes(id) ? "dominator" : "idle";
      if (j === target) state = arrived && !inside.length ? "optimal" : "selected";
      if (shown[id] !== state) {
        shown[id] = state;
        setPinState(svg, id, state);
      }
    });
    const text = arrived ? wordsOf(options[target], inside) : `→ ${ids[target]}`;
    if (readout.textContent !== text) readout.textContent = text;
  }
  function select(i) {
    if (i === target) return;
    target = i;
    const beaters = dominatorsOf(points, i, sense).map((j) => ids[j]);
    stage.setAttribute("aria-valuenow", String(i + 1));
    stage.setAttribute("aria-valuetext", wordsOf(options[i], beaters));
    run();
  }
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    if (touring && !still.matches) {
      clock += dt;
      if (clock > 3.4) {
        clock = 0;
        tourStep = (tourStep + 1) % tour.length;
        select(ids.indexOf(tour[tourStep]));
      }
    }
    const [c, t] = points[target];
    const before = [cost, time];
    const share = still.matches ? 1 : 1 - Math.exp(-dt / 0.24);
    cost += (c - cost) * share;
    time += (t - time) * share;
    if (Math.abs(c - cost) < 0.01 && Math.abs(t - time) < 0.01) {
      cost = c;
      time = t;
    }
    const moved = cost !== before[0] || time !== before[1];
    draw(moved);
    const settled = !(touring && !still.matches) && cost === c && time === t;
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
      tourStep = Math.max(0, tour.indexOf(ids[target]));
      run();
    }, 3600);
  }
  function nearest(event) {
    const m = svg.getScreenCTM();
    if (!m) return -1;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse());
    let best = -1;
    let far = 34;
    for (const head of heads) {
      const d = Math.hypot(head.xy[0] - p.x, head.xy[1] - p.y);
      if (d < far) {
        far = d;
        best = head.i;
      }
    }
    return best;
  }
  const point = (event) => {
    hovering = event.pointerType === "mouse";
    hold();
    const i = nearest(event);
    if (i >= 0) select(i);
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
    const n = ids.length;
    let to = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") to = (target + 1) % n;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = (target + n - 1) % n;
    if (event.key === "Home") to = 0;
    if (event.key === "End") to = n - 1;
    if (to === null) return;
    event.preventDefault();
    hold();
    select(to);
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
  draw(true);
}

const DATA = {
  name: NAME,
  P,
  options: OPTIONS,
  pins: bench.pins.map(({ id, at, world }) => ({ id, at, world })),
  tour: TOUR,
  start,
  sense: SENSE,
  unit: UNIT,
};
// The model file is inlined whole (it is pure), wrapped so its names cannot clash with the kit's.
const model = readFileSync(join(HERE, "..", "model", "pareto.mjs"), "utf8").replace(/^export /gm, "");
const live = [
  `// Generated by figures/${NAME}.mjs. Do not edit.`,
  kitScript(),
  `const { dominates, dominatorsOf } = (() => {\n${model}\nreturn { dominates, dominatorsOf };\n})();`,
  setPinState.toString(),
  squareOf.toString(),
  slotOf.toString(),
  wordsOf.toString(),
  mount.toString(),
  `for (const root of document.querySelectorAll('[data-figure="${NAME}"]:not([data-mounted])')) mount(root, ${JSON.stringify(DATA)});`,
  "",
].join("\n");

// ---- check: the static states match the model, then write -----------------------------------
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
  .pageHtml({ title: "Fig 1 · The corner test", theme, body: themed, script: live })
  .replace("</style>", `${EXTRA_CSS}</style>`);
writeFileSync(join(DIST, `${NAME}${light ? "-light" : ""}.html`), page);
console.log(`wrote dist/${NAME}${light ? "-light" : ""}.html, fragment, live.js, iso.css · scale ${P.scale.toFixed(3)}`);

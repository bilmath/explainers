// Fig 2, "The straightedge": the weighted sum as a pivoting T-square. A protractor head sits on the
// datum corner; a telescopic arm leaves it along the direction (w, 1 - w) and carries a steel blade
// square across its end, so the blade is the line w*cost + (1 - w)*time = score. The arm is pushed
// out until the blade stops against a pin's stem. Every pin has the same stem, so offsetting the
// blade's edge by one stem radius keeps the winner exactly.
//   node Pareto-Boundary/figures/fig2-straightedge.mjs [--light]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, kitScript } from "./kit.mjs";
import { VIEW, benchOf, projectionOf, setPinState, worldOf, UNIT } from "./bench.mjs";
import { unsupported2D, weightSweep2D, weightedSum } from "../model/pareto.mjs";
import { FACTS, IDS, OPTIONS, POINTS, SENSE } from "../model/data.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, "dist");
const light = process.argv.includes("--light");
const NAME = "fig2-straightedge";
const START = 0.5;
const STEM = 2.2; // the bench's stem radius

const P = projectionOf(k);
const bench = benchOf(k, P);

// ---- facts from the model -------------------------------------------------------------------
const sweep = weightSweep2D(POINTS, SENSE);
const CUTS = sweep.slice(0, -1).map((s) => s.to);
const WINNERS = sweep.map((s) => IDS[s.index]);
const DENT = unsupported2D(POINTS, SENSE);
if (WINNERS.join() !== FACTS.weightWinners.join() || CUTS.some((c, i) => Math.abs(c - FACTS.weightCuts[i]) > 1e-9))
  throw new Error("model sweep disagrees with FACTS");
if (DENT.length !== 1) throw new Error("expected exactly one unsupported option");
const DENTED = DENT[0];

// ---- the moving part, shared by the build and the page (no outer references) ----------------
/** Where the blade is for a weight: unit normal n, unit tangent t, distance of its working edge. */
function frameOf(w, score, cfg) {
  const len = Math.hypot(w, 1 - w);
  const n = [w / len, -(1 - w) / len];
  const t = [(1 - w) / len, w / len];
  const edge = (score * cfg.unit) / len - cfg.stem;
  // the blade slides lengthwise in its saddle to stay centred on the pins (its line does not move)
  const along = cfg.points.map(([c, h]) => (c * cfg.unit * t[0] - h * cfg.unit * t[1]));
  const mid = (Math.min(...along) + Math.max(...along)) / 2;
  return { len, n, t, edge, along, mid };
}

/** The whole T-square for one weight: two tool layers, and which of three stem slots each pin takes. */
function toolOf(K, P, w, cfg) {
  const scores = cfg.points.map(([c, h]) => w * c + (1 - w) * h);
  const score = Math.min(...scores);
  const { n, t, edge, along, mid } = frameOf(w, score, cfg);
  const v = K.towardViewer(P);
  const nv = n[0] * v[0] + n[1] * v[1]; // > 0: the pins' side of the blade is the near side
  const at = (a, b) => [a * n[0] + b * t[0], a * n[1] + b * t[1]]; // (along arm, along blade)
  const iso = (a, b, z) => K.iso([...at(a, b), z], P);
  const S = (paths, style) => K.solidSvg(paths, style);
  const L = (d, style) => K.lineSvg(d, style);
  const D = (points, style) => K.dotsSvg(points, style);
  const box = (a0, a1, b0, b1, z0, z1, style = { tone: "mid" }) =>
    S(K.extrude([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)], z0, z1 - z0, P), style);
  const seg = (a0, b0, a1, b1, z) => K.pathOf([iso(a0, b0, z), iso(a1, b1, z)]);
  const post = (a, b, r, z0, z1, style, steps = 20) => {
    const [x, y] = at(a, b);
    return S(K.cylinder(x, y, r, z0, z1 - z0, P, steps), style);
  };

  // ---- blade: graduated steel, end stops, a ground contact edge
  const rear = edge - cfg.width;
  const lo = mid - cfg.half;
  const hi = mid + cfg.half;
  const cap = (b0, b1) =>
    box(rear, edge, b0, b1, 7.6, 10.9, { tone: "hi", crease: "lo" }) +
    D([iso(rear + 2.5, (b0 + b1) / 2, 10.9)], { size: 0.8, tone: "hi" });
  let minor = "";
  let major = "";
  for (let i = 1, b = lo + 5 + 5; b < hi - 6; i++, b += 5) {
    const long = i % 4 === 0;
    const d = seg(rear, b, rear + (long ? 2.6 : 1.3), b, 10.6);
    if (long) major += d;
    else minor += d;
  }
  const steel =
    cap(lo, lo + 5) +
    box(rear, edge, lo + 5, hi - 5, 8, 10.6, { tone: "hi", crease: "lo" }) +
    L(minor, { tone: "lo" }) +
    L(major, { tone: "mid" }) +
    L(seg(edge - 1.3, lo + 5, edge - 1.3, hi - 5, 10.6), { tone: "hi" }) + // the bevel of the working edge
    cap(hi - 5, hi);

  // ---- saddle: the cross-head the blade slides in
  const saddleBack = box(rear - 4, rear, -11, 11, 8, 10.8, { tone: "mid", crease: "lo" }) +
    D([iso(rear - 2, -8, 10.8), iso(rear - 2, 8, 10.8)], { size: 0.7 });
  const saddleLip = box(rear - 1, rear + 1.6, -9, 9, 10.6, 10.95, { tone: "mid" }) +
    D([iso(rear + 0.4, -6, 10.95), iso(rear + 0.4, 6, 10.95)], { size: 0.6, tone: "hi" });

  // ---- depth gauge: a slider on the blade whose rod reaches the pin in the dent
  const dent = cfg.points[cfg.dented];
  const dentAlong = along[cfg.dented];
  const dentOut = dent[0] * cfg.unit * n[0] - dent[1] * cfg.unit * n[1];
  const tip = dentOut - cfg.stem;
  let rodTicks = "";
  for (let a = edge + 4; a < tip - 3; a += 4) rodTicks += seg(a, dentAlong - 1.1, a, dentAlong, 9.8);
  const gaugeSlide =
    box(edge - 3.2, edge, dentAlong - 5, dentAlong + 5, 10.6, 10.95, { tone: "hi", crease: "lo" }) +
    D([iso(edge - 1.6, dentAlong - 3, 10.95), iso(edge - 1.6, dentAlong + 3, 10.95)], { size: 0.6, tone: "hi" });
  const rod =
    box(edge, tip - 1.4, dentAlong - 1.1, dentAlong + 1.1, 8.6, 9.8, { tone: "hi", crease: "lo" }) +
    L(rodTicks, { tone: "mid" }) +
    box(tip - 1.4, tip, dentAlong - 2.8, dentAlong + 2.8, 8.2, 10.4, { tone: "hi", crease: "lo" });

  // ---- telescopic arm, four stages from the head to the saddle; listed from head to tip
  const reach = rear - 4; // where the last stage enters the saddle
  const step = (reach - cfg.mouth) / 3;
  const widths = [11, 8.6, 6.4, 4.4];
  const floors = [8, 8.2, 8.4, 8.6];
  const tops = [10.8, 10.6, 10.4, 10.2];
  const arm = [];
  // vernier and index on the tail, reading the scale behind the pivot
  let fine = "";
  for (let i = -2; i <= 2; i++) fine += seg(-31, i * 2, -31 + (i ? 1.4 : 2.6), i * 2, 11.2);
  const vernier =
    box(-31, -25, -5.5, 5.5, 10.8, 11.2, { tone: "hi", crease: "lo" }) +
    L(fine, { tone: "mid" }) +
    box(-34.5, -31, -0.7, 0.7, 10.2, 10.9, { tone: "hi", crease: "none" }) +
    D([iso(-27, -3.6, 11.2), iso(-27, 3.6, 11.2)], { size: 0.6 });
  const bolt =
    S(K.cylinder(0, 0, 5.4, 10.8, 0.8, P, 32), { tone: "mid" }) +
    S(K.cylinder(0, 0, 3.4, 11.6, 2.6, P, 6), { tone: "hi", crease: "lo" }) +
    L(K.ring(0, 0, 1.6, 14.2, P, 16), { tone: "mid" }) +
    D([K.iso([0, 0, 14.2], P)], { size: 0.8, tone: "hi" });
  // fixed sleeve: from the tail to the first mouth
  const mouth0 = cfg.mouth; // the sleeve's mouth never moves; the pivot bolt sits just behind it
  arm.push(
    box(-31, mouth0 - 4, -widths[0] / 2, widths[0] / 2, floors[0], tops[0], { tone: "mid", crease: "lo" }) +
      L(seg(-22, 0, -8, 0, tops[0]), { tone: "faint", free: true }) +
      D([iso(-20, -3.4, tops[0]), iso(-20, 3.4, tops[0])], { size: 0.6 }),
  );
  const collar = (end, i, long) => {
    const half = widths[i] / 2 + 1.3;
    return (
      box(end - long, end, -half, half, floors[i] - 0.4, tops[i], { tone: "hi", crease: "lo" }) +
      (long > 3 ? D([iso(end - long / 2, -half + 1.2, tops[i]), iso(end - long / 2, half - 1.2, tops[i])], { size: 0.6, tone: "hi" }) : "")
    );
  };
  // clamp thumb screw on the sleeve, between the pivot and the vernier
  const [kx, ky] = at(-13, 0);
  const thumb =
    S(K.cylinder(kx, ky, 2.6, 10.8, 2.8, P, 24), { tone: "mid" }) +
    L(K.knurl(kx, ky, 2.6, 10.8, 13.6, 18, P, 0.5), { tone: "lo" }) +
    L(K.ring(kx, ky, 1.2, 13.6, P, 12), { tone: "mid" });
  arm.push(collar(mouth0, 0, 4));
  // three sliding stages, each with a bushing at its mouth (the last ends in the saddle)
  const long = Math.min(4, step);
  for (let i = 1; i <= 3; i++) {
    const from = cfg.mouth + step * (i - 1);
    const end = from + step;
    const last = i === 3;
    const stop = last ? end : end - long;
    if (stop - from > 0.05)
      arm.push(box(from, stop, -widths[i] / 2, widths[i] / 2, floors[i], tops[i], { tone: "mid", crease: "lo" }));
    if (!last && long > 0.3) arm.push(collar(end, i, long));
  }
  arm[0] += thumb + vernier;

  const nearPins = nv > 0;
  // the bolt tops both the sleeve and its first collar, so it follows whichever is painted later
  arm[nearPins ? 1 : 0] += bolt;
  const armSvg = (nearPins ? arm : [...arm].reverse()).join("");
  const bladeSvg = nearPins ? saddleBack + steel + saddleLip + gaugeSlide : steel + saddleLip + gaugeSlide + saddleBack;
  const under = nearPins ? armSvg + bladeSvg : rod;
  const over = nearPins ? rod : bladeSvg + armSvg;

  // stem slots 0, 1, 2 lie before tool layer 0, between the layers, and after layer 1
  const slots = cfg.points.map((_, i) => {
    const front = i === cfg.dented ? nearPins : along[i] > dentAlong; // nearer than the rod
    if (nearPins) return front ? 2 : 1;
    return front ? 1 : 0;
  });
  return { under, over, slots };
}

// ---- readout words, from the model ----------------------------------------------------------
function readingOf(w, DATA) {
  const { index, score, scores } = weightedSum(DATA.points, [w, 1 - w], DATA.sense);
  const touched = scores.flatMap((s, i) => (s - score < 1e-6 ? [i] : []));
  const gap = scores[DATA.dented] - score;
  const text = `w ${w.toFixed(2)} · touches ${touched.map((i) => DATA.ids[i]).join("+")} · score ${score.toFixed(2)} · ${DATA.ids[DATA.dented]} clear by ${gap.toFixed(2)}`;
  return { index, touched, score, text };
}

// ---- the fixed part of the head: protractor dial on the datum stop --------------------------
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const R = 37.5;
const polar = (r, th) => [-r * Math.sin(th), r * Math.cos(th)]; // th = 0 at w = 0, a quarter turn at w = 1
const thetaOf = (w) => Math.atan2(w, 1 - w);
const headOf = () => {
  const out = [];
  for (const [x, y] of [polar(31, 0.16), polar(31, Math.PI / 2 - 0.16)]) {
    out.push(S(k.cylinder(x, y, 4.2, 0, 1.2, P, 24), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 2.8, 1.2, 5.8, P, 20), { tone: "mid", crease: "none" }));
  }
  const margin = 0.07;
  const sector = [[0, 0]];
  for (let i = 0; i <= 96; i++) sector.push(polar(R, -margin + ((Math.PI / 2 + 2 * margin) * i) / 96));
  out.push(S(k.extrude(sector, 7, 1, P), { tone: "mid", crease: "lo" }));
  const radial = (th, r0, r1) => k.pathOf([k.iso([...polar(r0, th), 8], P), k.iso([...polar(r1, th), 8], P)]);
  let minor = "";
  let major = "";
  for (let i = 0; i <= 20; i++) {
    const d = radial(thetaOf(i / 20), i % 2 ? R - 2.2 : R - 3.6, R);
    if (i % 2) minor += d;
    else major += d;
  }
  out.push(L(minor, { tone: "lo" }), L(major, { tone: "mid" }), L(radial(0, R - 5, R) + radial(Math.PI / 2, R - 5, R), { tone: "hi" }));
  // the four weights at which the winner changes: a long mark ending in a punched dot
  out.push(L(CUTS.map((w) => radial(thetaOf(w), R - 10, R)).join(""), { tone: "hi" }));
  out.push(D(CUTS.map((w) => k.iso([...polar(R - 10, thetaOf(w)), 8], P)), { size: 1, tone: "hi" }));
  out.push(D([0.12, 0.88].map((u) => k.iso([...polar(16, u * (Math.PI / 2)), 8], P)), { size: 0.8 }));
  // hub boss under the arm
  out.push(S(k.cylinder(0, 0, 10.5, 7, 1, P, 40), { tone: "mid", crease: "lo" }));
  out.push(L(k.ring(0, 0, 8, 8, P, 32), { tone: "faint" }));
  return out.join("");
};

/** A hexagon engraved round the pin in the dent: on the frontier, yet no blade angle reaches it. */
const dentMark = () => {
  const [x, y] = worldOf(POINTS[DENTED]);
  return L(k.ring(x, y, 8, 0.2, P, 6), { tone: "mid" }) + L(k.ring(x, y, 10.6, 0.2, P, 6), { tone: "lo" });
};

// ---- static picture at the start weight -----------------------------------------------------
const KIT = k;
const CFG = { points: POINTS, unit: UNIT, stem: STEM, dented: DENTED, width: 5, half: 122, mouth: 8.5 };
const DATA = { name: NAME, P, points: POINTS, ids: IDS, sense: SENSE, dented: DENTED, cuts: CUTS, start: START, cfg: CFG };
const reading = (() => {
  // readingOf is shared with the page, where weightedSum is a global
  globalThis.weightedSum = weightedSum;
  return readingOf(START, DATA);
})();
globalThis.frameOf = frameOf;
const tool = toolOf(KIT, P, START, CFG);
const pinIndex = (pin) => IDS.indexOf(pin.id);
const stems = [0, 1, 2].map((s) => bench.pins.filter((pin) => tool.slots[pinIndex(pin)] === s).map((pin) => pin.stem).join(""));

const body = [
  bench.back,
  bench.rings,
  dentMark(),
  bench.flanges,
  headOf(),
  `<g data-slot="0">${stems[0]}</g>`,
  `<g data-tool="under">${tool.under}</g>`,
  `<g data-slot="1">${stems[1]}</g>`,
  `<g data-tool="over">${tool.over}</g>`,
  `<g data-slot="2">${stems[2]}</g>`,
  bench.pins.map((pin) => pin.head).join(""),
].join("");

const winnersText = WINNERS.join(", ");
const svg = k.figureSvg({
  width: VIEW.width,
  height: VIEW.height,
  label: `A pegboard on a bench with ${OPTIONS.length} pins standing for options scored on cost and time. A protractor head sits on the best corner and a telescopic arm carries a straight steel blade out from it until the blade stops against a pin. The arm's angle sets the weight on cost against time; the pin touched has the best weighted score. A depth rod from the blade to pin ${IDS[DENTED]} shows the gap the blade always leaves.`,
  body,
});

// the readout is the widest corner text: shrink it on narrow cards so a two-pin reading still fits
const FIT = "font-size:min(10.5px,calc((100vw - 72px) / 33))";
const card = k.plateHtml({
  fig: "Fig 2",
  title: "The straightedge",
  hint: "Move across or ← →",
  readout: reading.text,
  keys: [
    { mark: "lit", label: "Lit pin: the blade stops against it, so it has the best weighted score" },
    { mark: "flat", label: `Hexagon: ${IDS[DENTED]} is on the Pareto frontier, but in a dent; the depth rod is the gap left` },
    { mark: "raised", label: "Blade: every point along its line has the same score" },
  ],
  caption: `${OPTIONS.length} options scored on cost and time, smaller is better for both (illustrative numbers). With weight w on cost and 1 − w on time the score is w × cost + (1 − w) × time, and the arm's angle is that weight. Sweeping w from 0 to 1 the winners are ${winnersText}. ${IDS[DENTED]} is beaten by no option, yet no choice of weights picks it.`,
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Straightedge: arrow keys change the weight on cost" aria-valuemin="0" aria-valuemax="1" aria-valuenow="${START}" aria-valuetext="${reading.text}">${svg}</div>`,
});

const fragment = `<div class="iso" data-figure="${NAME}">${card.replace(" data-readout>", ` data-readout style="${FIT}">`)}</div>`;

// ---- live code ------------------------------------------------------------------------------
/** Mounts on one figure root and only queries inside it. */
function mount(root, DATA) {
  const { P, ids, cfg, cuts, start, name } = DATA;
  const KIT = { iso, extrude, pathOf, towardViewer, solidSvg, lineSvg, dotsSvg, cylinder, knurl, ring };
  const stage = root.querySelector(".iso-stage");
  const svg = stage.querySelector("svg");
  const readout = root.querySelector("[data-readout]");
  const under = svg.querySelector('[data-tool="under"]');
  const over = svg.querySelector('[data-tool="over"]');
  const slots = [...svg.querySelectorAll("[data-slot]")];
  const stems = ids.map((id) => svg.querySelector(`[data-pin="${id}"][data-part="stem"]`));
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const PERIOD = 26; // seconds for one 0 -> 1 -> 0 sweep
  const phaseOf = (w) => (Math.acos(1 - 2 * w) / (2 * Math.PI)) * PERIOD;

  let w = start;
  let target = start;
  let clock = phaseOf(start);
  let frame = 0, last = 0, idle = 0, visible = false, hovering = false;
  let touring = !still.matches;
  let slotKey = "";
  let spoken = "";
  const shown = {};

  function say(value) {
    const text = readingOf(value, DATA).text.replace("+", " and ");
    stage.setAttribute("aria-valuenow", value.toFixed(2));
    stage.setAttribute("aria-valuetext", text);
  }
  function draw() {
    const tool = toolOf(KIT, P, w, cfg);
    under.innerHTML = tool.under;
    over.innerHTML = tool.over;
    const key = tool.slots.join("");
    if (key !== slotKey) {
      slotKey = key;
      // keep the bench's far-to-near order within each slot
      for (const i of DATA.order) slots[tool.slots[i]].appendChild(stems[i]);
    }
    const now = readingOf(w, DATA);
    ids.forEach((id, i) => {
      const state = i === now.index ? "optimal" : now.touched.includes(i) ? "selected" : "idle";
      if (shown[id] !== state) {
        shown[id] = state;
        setPinState(svg, id, state);
      }
    });
    if (readout.textContent !== now.text) readout.textContent = now.text;
    // during the idle tour, speak only when the touched pin changes
    const who = now.touched.join();
    if (who !== spoken) {
      spoken = who;
      if (touring) say(w); // a set weight has already been spoken
    }
  }
  function tick(time) {
    const dt = last ? Math.min((time - last) / 1000, 1 / 30) : 1 / 60;
    last = time;
    if (touring && !still.matches) {
      clock += dt;
      target = 0.5 - 0.5 * Math.cos((2 * Math.PI * clock) / PERIOD);
    }
    w += (target - w) * (still.matches ? 1 : 1 - Math.exp(-dt / 0.22));
    if (Math.abs(target - w) < 0.0004) w = target;
    draw();
    const settled = !(touring && !still.matches) && w === target;
    frame = visible && !settled ? requestAnimationFrame(tick) : 0;
  }
  function run() {
    if (!frame && visible) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  function hold() {
    if (touring) target = w;
    touring = false;
    clearTimeout(idle);
  }
  function release() {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (hovering || still.matches) return;
      touring = true;
      clock = phaseOf(target);
      run();
    }, 3600);
  }
  function set(value) {
    target = Math.min(1, Math.max(0, value));
    say(target);
    run();
  }
  const point = (event) => {
    hovering = event.pointerType === "mouse";
    hold();
    const box = stage.getBoundingClientRect();
    let value = Math.min(1, Math.max(0, ((event.clientX - box.left) / box.width - 0.15) / 0.7));
    // a detent at each mark on the scale, where the blade rests on two pins
    for (const cut of cuts) if (Math.abs(value - cut) < 0.008) value = cut;
    set(value);
    if (!hovering) release();
  };
  stage.addEventListener("pointermove", point);
  stage.addEventListener("pointerdown", point);
  stage.addEventListener("pointerleave", () => {
    hovering = false;
    release();
  });
  stage.addEventListener("focus", () => {
    hold();
    say(w);
  });
  stage.addEventListener("blur", release);
  stage.addEventListener("keydown", (event) => {
    let to = null;
    const base = Math.round(target * 100) / 100;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") to = base + 0.02;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = base - 0.02;
    if (event.key === "Home") to = 0;
    if (event.key === "End") to = 1;
    if (to === null) return;
    event.preventDefault();
    hold();
    set(Math.round(to * 100) / 100);
    release();
  });
  // lets a host page (or a test) set the weight exactly
  root.addEventListener("fig2:weight", (event) => {
    hold();
    set(Number(event.detail));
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

DATA.order = bench.pins.map(pinIndex);
// The model file is inlined whole (it is pure), wrapped so its names cannot clash with the kit's.
const model = readFileSync(join(HERE, "..", "model", "pareto.mjs"), "utf8").replace(/^export /gm, "");
const live = [
  `// Generated by figures/${NAME}.mjs. Do not edit.`,
  kitScript(),
  `const { weightedSum } = (() => {\n${model}\nreturn { weightedSum };\n})();`,
  setPinState.toString(),
  frameOf.toString(),
  toolOf.toString(),
  readingOf.toString(),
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
  .pageHtml({ title: "Fig 2 · The straightedge", theme, body: themed, script: live })
  .replace("</style>", `${EXTRA_CSS}</style>`);
writeFileSync(join(DIST, `${NAME}${light ? "-light" : ""}.html`), page);
console.log(`wrote dist/${NAME}${light ? "-light" : ""}.html, fragment, live.js, iso.css · scale ${P.scale.toFixed(3)}`);

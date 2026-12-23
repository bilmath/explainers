// <pareto-sweep>: sort by the first objective, sweep once, keep whatever improves the best second value.
import { PlotElement, define, h, s, fmt, pathData, placeLabels, marker, createPlot, createReadout, tween } from "./plot-kit.js";
import { orient, frontier2D, dominates } from "../../model/pareto.mjs";
import { OBJECTIVES, POINTS, IDS, SENSE } from "../../model/data.mjs";

const [COST, TIME] = OBJECTIVES.map((o) => o.label.toLowerCase());
const CODE = [
  `sort points by ${COST} (ties: by ${TIME})`,
  "best ← ∞",
  `for each point p, left to right:`,
  `  if p.${TIME} < best:`,
  "    keep p",
  `    best ← p.${TIME}`,
  "  else:",
  "    discard p",
  "return the kept points",
];
const STEP_MS = 1600;

/** Every frame of the animation. The kept set is the model's frontier2D; nothing is judged here. */
function buildSteps() {
  const oriented = POINTS.map((p) => orient(p, SENSE));
  const order = POINTS.map((_, i) => i).sort((a, b) => oriented[a][0] - oriented[b][0] || oriented[a][1] - oriented[b][1]);
  const front = new Set(frontier2D(POINTS, SENSE));
  const list = (ids) => (ids.length ? ids.map((i) => IDS[i]).join(", ") : "none");
  const steps = [
    { lines: [], current: -1, seen: 0, holder: -1, kept: [], text: `Twelve options, not yet sorted. Press Step or Play.` },
    { lines: [0, 1], current: -1, seen: 0, holder: -1, kept: [], text: `Sorted by ${COST}: ${order.map((i) => IDS[i]).join(", ")}. No best ${TIME} yet.` },
  ];
  let holder = -1;
  const kept = [];
  order.forEach((i, k) => {
    const before = holder;
    const keep = front.has(i);
    const time = fmt(POINTS[i][1]);
    let text;
    if (keep) {
      text = before < 0
        ? `${IDS[i]}: ${TIME} ${time} beats ∞. Kept.`
        : `${IDS[i]}: ${TIME} ${time} beats the best so far, ${fmt(POINTS[before][1])} (${IDS[before]}). Kept.`;
      holder = i;
      kept.push(i);
    } else {
      const why = dominates(POINTS[before], POINTS[i], SENSE) ? ` ${IDS[before]} dominates ${IDS[i]}.` : "";
      text = `${IDS[i]}: ${TIME} ${time} does not beat the best so far, ${fmt(POINTS[before][1])} (${IDS[before]}). Discarded.${why}`;
    }
    steps.push({ lines: keep ? [3, 4, 5] : [6, 7], current: i, seen: k + 1, holder, kept: [...kept], keep, text });
  });
  steps.push({
    lines: [8], current: -1, seen: order.length, holder, kept: [...kept],
    text: `Done. Kept: ${list(kept)}. That is the Pareto frontier, found with one sort and one pass.`,
  });
  return { steps, order };
}

class ParetoSweep extends PlotElement {
  defaultLabel = "Sort and sweep algorithm, step by step";
  #pause = null;

  visibilityChanged(onScreen) {
    if (!onScreen) this.#pause?.();
  }

  setup(signal) {
    const { steps, order } = buildSteps();
    const last = steps.length - 1;
    let at = 0;
    let timer = 0;
    let lineX = null; // data value the sweep line is drawn at
    let cancelTween = () => {};

    const layout = h("div", { class: "pk-layout" });
    const figure = h("div", { class: "pk-figure" });
    const panel = h("div", { class: "pk-panel" });
    layout.append(figure, panel);
    this.append(layout);

    const plot = createPlot(figure, {
      signal,
      xDomain: OBJECTIVES[0].range,
      yDomain: OBJECTIVES[1].range,
      xTitle: `${OBJECTIVES[0].label} (${OBJECTIVES[0].unit})`,
      yTitle: `${OBJECTIVES[1].label} (${OBJECTIVES[1].unit})`,
      xBetter: SENSE[0],
      yBetter: SENSE[1],
      draw,
    });

    const button = (label) => h("button", { type: "button", class: "pw-button" }, label);
    const back = button("Back");
    const next = button("Step");
    const play = button("Play");
    const reset = button("Reset");
    const count = h("span", { class: "pw-count" });
    panel.append(h("div", { class: "pw-actions" }, back, next, play, reset, count));
    const readout = createReadout(panel, { signal });
    const codeLines = CODE.map((line) => h("li", {}, h("code", {}, line)));
    panel.append(
      h("ol", { class: "pw-code", "aria-label": "Pseudocode" }, codeLines),
    );
    const chips = order.map((i) => h("li", {}, h("span", {}, IDS[i]), h("span", { class: "pw-chip-mark", "aria-hidden": "true" })));
    const queue = h("ol", { class: "pw-queue", "aria-label": "Points in sweep order" }, chips);
    figure.append(queue);

    function draw(p) {
      const { under, lines, marks, labels } = p.layers;
      const step = steps[at];
      const seen = new Set(order.slice(0, step.seen));
      const kept = new Set(step.kept);
      const screen = POINTS.map(p.toScreen);
      const obstacles = [];
      if (step.holder >= 0) {
        const y = p.y(POINTS[step.holder][1]);
        lines.append(s("line", { class: "pw-best-line", x1: p.area.left, x2: p.area.right, y1: y, y2: y }));
        // Put the caption at whichever end of the line, above or below, covers the fewest points.
        const text = `best ${TIME} ${fmt(POINTS[step.holder][1])}`;
        const width = text.length * 8;
        const spots = [[p.area.right - width, -11], [p.area.right - width, 11], [p.area.left + 4, -11], [p.area.left + 4, 11]]
          .map(([x0, dy]) => ({ x0, x1: x0 + width, y0: y + dy - 9, y1: y + dy + 9 }));
        const covered = (r) => screen.filter(([a, b]) => a > r.x0 - 8 && a < r.x1 + 8 && b > r.y0 - 18 && b < r.y1 + 8).length;
        const spot = spots.reduce((best, r) => (covered(r) < covered(best) ? r : best));
        obstacles.push(spot);
        labels.append(p.text(spot.x0, (spot.y0 + spot.y1) / 2, text, "pk-label", "start"));
      }
      if (lineX !== null) {
        const x = p.x(lineX);
        under.append(s("rect", { class: "pw-swept", x: p.area.left, y: p.area.top, width: Math.max(0, x - p.area.left), height: p.area.bottom - p.area.top }));
        lines.append(s("line", { class: "pw-sweep-line", x1: x, x2: x, y1: p.area.top, y2: p.area.bottom }));
      }
      if (step.kept.length > 1) {
        const corners = [];
        step.kept.forEach((i, k) => {
          if (k) corners.push(p.toScreen([POINTS[i][0], POINTS[step.kept[k - 1]][1]]));
          corners.push(screen[i]);
        });
        lines.append(s("path", { class: "pw-stair", d: pathData(corners) }));
      }
      screen.forEach(([x, y], i) => {
        if (i === step.current) marks.append(s("circle", { class: "pw-halo", cx: x, cy: y, r: 12 }));
        if (kept.has(i)) marks.append(marker("dot", x, y, 6, "pw-optimal"));
        else if (seen.has(i)) marks.append(marker("cross", x, y, 5, "pw-dominated"));
        else marks.append(marker("ring", x, y, 5));
      });
      placeLabels(screen.map(([x, y], i) => ({ x, y, text: IDS[i] })), {
        width: p.area.right + 8, height: p.area.bottom, left: p.area.left, radius: 9, obstacles,
      }).forEach((pos, i) => labels.append(p.text(pos.x, pos.y, IDS[i], "pk-label")));
    }

    function show(to, speak = true) {
      const from = at;
      at = Math.max(0, Math.min(last, to));
      const step = steps[at];
      back.disabled = at === 0;
      next.disabled = at === last;
      count.textContent = `Step ${at} of ${last}`;
      codeLines.forEach((li, k) => {
        if (step.lines.includes(k)) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
      });
      chips.forEach((chip, k) => {
        const i = order[k];
        const state = k >= step.seen ? "pending" : step.kept.includes(i) ? "kept" : "discarded";
        chip.dataset.state = state;
        chip.lastChild.textContent = { pending: "", kept: "✓", discarded: "✕" }[state];
        chip.setAttribute("aria-label", `${IDS[i]}: ${state}`);
        chip.toggleAttribute("data-current", i === step.current);
      });
      readout.set(h("p", { class: "pw-verdict" }, step.text), speak && step.text);
      plot.describe(`Scatter plot of the 12 options. ${step.text}`);

      cancelTween();
      const target = step.seen ? POINTS[order[step.seen - 1]][0] : null;
      if (target === null || from === at) {
        lineX = target;
        plot.redraw();
      } else {
        cancelTween = tween({
          from: lineX ?? OBJECTIVES[0].range[0], to: target, duration: 350, signal,
          step: (v) => {
            lineX = v;
            plot.redraw();
          },
        });
      }
    }

    const stop = () => {
      clearTimeout(timer);
      timer = 0;
      play.textContent = "Play";
    };
    const tick = () => {
      show(at + 1);
      if (at >= last) stop();
      else timer = setTimeout(tick, STEP_MS);
    };
    this.#pause = stop;
    signal.addEventListener("abort", stop, { once: true });

    play.addEventListener("click", () => {
      if (timer) return stop();
      if (at >= last) show(0, false);
      play.textContent = "Pause";
      tick();
    }, { signal });
    next.addEventListener("click", () => {
      stop();
      show(at + 1);
      if (next.disabled) reset.focus();
    }, { signal });
    back.addEventListener("click", () => {
      stop();
      show(at - 1);
      if (back.disabled) next.focus();
    }, { signal });
    reset.addEventListener("click", () => {
      stop();
      show(0);
    }, { signal });

    show(0, false);
  }
}

define("pareto-sweep", ParetoSweep);

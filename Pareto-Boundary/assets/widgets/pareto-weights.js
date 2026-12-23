// <pareto-weights>: three scalar rules for picking one option, and which frontier points each can find.
import {
  PlotElement, define, h, s, fmt, snap, pathData, placeLabels, marker, createPlot, createReadout, tween,
} from "./plot-kit.js";
import {
  orient, frontier, weightedSum, weightSweep2D, supported2D, unsupported2D, epsilonConstraint, chebyshev, ideal,
} from "../../model/pareto.mjs";
import { OBJECTIVES, POINTS, IDS, SENSE } from "../../model/data.mjs";

const [X, Y] = OBJECTIVES;
const [COST, TIME] = OBJECTIVES.map((o) => o.label.toLowerCase());
const list = (indices) => (indices.length ? [...indices].sort((a, b) => a - b).map((i) => IDS[i]).join(", ") : "none");
const sliderValues = (min, max, step) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, k) => snap(min + k * step, step));
const pick = {
  sum: (w) => weightedSum(POINTS, [w, 1 - w], SENSE),
  cap: (eps) => ({ index: epsilonConstraint(POINTS, eps, { minimise: 0, cap: 1 }, SENSE) }),
  chebyshev: (w) => chebyshev(POINTS, [w, 1 - w], null, SENSE),
};

const METHODS = {
  sum: { name: "Weighted sum", label: `Weight on ${COST}`, min: 0, max: 1, step: 0.01, value: 0.5 },
  cap: { name: `Cap on ${TIME}`, label: `Largest ${TIME} allowed`, min: Y.range[0], max: Y.range[1], step: 0.1, value: 6 },
  chebyshev: { name: "Chebyshev distance", label: `Weight on ${COST}`, min: 0.01, max: 0.99, step: 0.01, value: 0.6 },
};

/** Which frontier points each rule returns for at least one setting, asked of the model. */
function reachability() {
  const front = frontier(POINTS, SENSE);
  const over = (method) => new Set(sliderValues(method.min, method.max, method.step));
  const found = (key) => new Set([...over(METHODS[key])].map((v) => pick[key](v).index));
  const split = (set) => ({ can: front.filter((i) => set.has(i)), cannot: front.filter((i) => !set.has(i)) });
  return {
    sum: { can: supported2D(POINTS, SENSE), cannot: unsupported2D(POINTS, SENSE) },
    cap: split(found("cap")),
    chebyshev: split(found("chebyshev")),
  };
}

class ParetoWeights extends PlotElement {
  static #count = 0;
  defaultLabel = "Choosing one option with a scoring rule";

  setup(signal) {
    const reach = reachability();
    const intervals = weightSweep2D(POINTS, SENSE);
    const dent = new Set(unsupported2D(POINTS, SENSE));
    const front = new Set(frontier(POINTS, SENSE));
    const z = ideal(POINTS, SENSE);
    const values = Object.fromEntries(Object.entries(METHODS).map(([k, m]) => [k, m.value]));
    let method = "sum";
    let level = null; // animated position of the line / corner, in score units
    let cancelTween = () => {};

    const layout = h("div", { class: "pk-layout" });
    const figure = h("div", { class: "pk-figure" });
    const panel = h("div", { class: "pk-panel" });
    layout.append(figure, panel);
    this.append(layout);

    const plot = createPlot(figure, {
      signal,
      xDomain: X.range,
      yDomain: Y.range,
      xTitle: `${X.label} (${X.unit})`,
      yTitle: `${Y.label} (${Y.unit})`,
      xBetter: SENSE[0],
      yBetter: SENSE[1],
      draw,
    });

    const name = `pw-method-${++ParetoWeights.#count}`;
    const radios = Object.entries(METHODS).map(([key, m]) => {
      const input = h("input", { type: "radio", name, value: key, checked: key === method });
      input.addEventListener("change", () => {
        method = key;
        level = null;
        render(true, true);
      }, { signal });
      return h("label", { class: "pw-check" }, input, h("span", {}, m.name));
    });

    const sliderId = `${name}-slider`;
    const sliderLabel = h("label", { for: sliderId });
    const output = h("output", { for: sliderId, "aria-hidden": "true" });
    const slider = h("input", { type: "range", id: sliderId });
    const segments = intervals.map((step) => h("li", { style: `flex-basis:${(step.to - step.from) * 100}%` },
      h("strong", {}, IDS[step.index]),
      h("span", { class: "pk-hidden" }, ` wins for weights ${fmt(step.from)} to ${fmt(step.to)}`)));
    const strip = h("div", { class: "pw-strip" },
      h("ol", { "aria-label": `Winner by weight on ${COST}` }, segments),
      h("p", { class: "pw-hint" },
        `Winner for each weight, 0 to 1. Changes at ${intervals.slice(0, -1).map((i) => fmt(i.to)).join(", ")}. ` +
        `${list([...dent])} never gets an interval.`));
    const replay = h("button", { type: "button", class: "pw-button" }, "Replay from ideal corner");

    panel.append(
      h("fieldset", { class: "pw-group" }, h("legend", {}, "Method"), radios),
      h("div", { class: "pw-slider" }, h("div", { class: "pw-slider-head" }, sliderLabel, output), slider, strip),
      h("div", { class: "pw-actions" }, replay),
    );
    const readout = createReadout(panel, { signal });

    slider.addEventListener("input", () => {
      values[method] = slider.valueAsNumber;
      render(true);
    }, { signal });
    replay.addEventListener("click", () => {
      level = null;
      render(false, true);
    }, { signal });

    const result = () => pick[method](values[method]);

    /** Screen outline of "score <= level" for the two geometric rules. */
    function draw(p) {
      const { under, lines, marks, labels } = p.layers;
      const { index } = result();
      const value = values[method];
      const w = [value, 1 - value];
      const zo = orient(z, SENSE);
      const obstacles = [];
      const tag = (x, y, text, anchor = "middle") => {
        labels.append(p.text(x, y, text, "pk-label", anchor));
        const half = text.length * 4;
        const x0 = anchor === "end" ? x - half * 2 : anchor === "start" ? x : x - half;
        obstacles.push({ x0, x1: x0 + half * 2, y0: y - 9, y1: y + 9 });
      };

      if (method === "sum" && level !== null) {
        // All (x, y) with w0*x + w1*y = level, clipped to the plot's data range.
        const ends = [];
        const [x0, x1] = X.range;
        const [y0, y1] = Y.range;
        const add = (x, y) => {
          if (x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9) ends.push([x, y]);
        };
        if (w[1] > 0) [x0, x1].forEach((x) => add(x, (level - w[0] * x) / w[1]));
        if (w[0] > 0) [y0, y1].forEach((y) => add((level - w[1] * y) / w[0], y));
        ends.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        if (ends.length > 1) lines.append(s("path", { class: "pw-rule", d: pathData([p.toScreen(ends[0]), p.toScreen(ends.at(-1))]) }));
      }
      if (method === "cap") {
        const y = p.y(level ?? value);
        under.append(s("rect", { class: "pw-barred", x: p.area.left, y: p.area.top, width: p.area.right - p.area.left, height: Math.max(0, y - p.area.top) }));
        lines.append(s("line", { class: "pw-rule", x1: p.area.left, x2: p.area.right, y1: y, y2: y }));
        tag(p.area.right - 4, y < p.area.top + 24 ? y + 11 : y - 11, "not allowed above this line", "end");
      }
      if (method === "chebyshev" && level !== null) {
        const corner = [Math.min(X.range[1], zo[0] + level / w[0]), Math.min(Y.range[1], zo[1] + level / w[1])];
        const sc = p.toScreen(corner);
        const zs = p.toScreen(z);
        under.append(s("rect", { class: "pw-reach", x: zs[0], y: sc[1], width: Math.max(0, sc[0] - zs[0]), height: Math.max(0, zs[1] - sc[1]) }));
        lines.append(s("path", { class: "pw-rule", d: pathData([p.toScreen([X.range[0], corner[1]]), sc, p.toScreen([corner[0], Y.range[0]])]) }));
      }
      if (method !== "cap") {
        const [x, y] = p.toScreen(z);
        marks.append(marker("star", x, y, 6, "pw-special"));
        tag(x, y + 16, "ideal");
      }

      const screen = POINTS.map(p.toScreen);
      screen.forEach(([x, y], i) => {
        if (i === index) marks.append(s("circle", { class: "pw-halo pw-winner", cx: x, cy: y, r: 13 }));
        if (dent.has(i)) marks.append(marker("triangle", x, y, 7, "pw-dent"));
        else if (front.has(i)) marks.append(marker("dot", x, y, 6, "pw-optimal"));
        else marks.append(marker("cross", x, y, 4, "pw-dominated"));
      });
      placeLabels(screen.map(([x, y], i) => ({ x, y, text: IDS[i] })), {
        width: p.area.right + 8, height: p.area.bottom, left: p.area.left, radius: 9, obstacles,
      }).forEach((pos, i) => labels.append(p.text(pos.x, pos.y, IDS[i], "pk-label")));
    }

    function render(speak, approach = false) {
      const m = METHODS[method];
      const value = values[method];
      const res = result();
      if (document.activeElement !== slider || slider.dataset.method !== method) {
        Object.assign(slider, { min: m.min, max: m.max, step: m.step, value });
        slider.dataset.method = method;
      }
      sliderLabel.textContent = m.label;
      const shown = method === "cap" ? `${fmt(value)} ${Y.unit}` : `${fmt(value)} (${TIME} gets ${fmt(1 - value)})`;
      output.textContent = shown;
      slider.setAttribute("aria-valuetext", shown);
      strip.hidden = method !== "sum";
      replay.hidden = method === "cap";
      segments.forEach((li, k) => {
        if (intervals[k].index === res.index) li.setAttribute("aria-current", "true");
        else li.removeAttribute("aria-current");
      });
      strip.style.setProperty("--w", value);

      const id = res.index < 0 ? null : IDS[res.index];
      const winner = id === null
        ? `No option has ${TIME} of ${fmt(value)} or less.`
        : `${id} wins: ${COST} ${fmt(POINTS[res.index][0])}, ${TIME} ${fmt(POINTS[res.index][1])}.`;
      const score = id === null ? "" : {
        sum: `Lowest score: ${fmt(value)} × ${COST} + ${fmt(1 - value)} × ${TIME} = ${fmt(res.score, 3)}.`,
        cap: `It is the cheapest option with ${TIME} of ${fmt(value)} or less.`,
        chebyshev: `Smallest worst weighted gap from the ideal point: ${fmt(res.score, 3)}.`,
      }[method];
      const { can, cannot } = reach[method];
      const limits = cannot.length
        ? `${m.name} can reach ${list(can)}. It cannot reach ${list(cannot)}, whatever the weight: ${list(cannot)} sits in a dent of the frontier.`
        : `${m.name} can reach every frontier point: ${list(can)}.`;
      readout.set([
        h("p", { class: "pw-verdict" }, h("strong", {}, winner), " ", score),
        h("p", { class: cannot.length ? "pw-warn" : "" }, limits),
      ], speak && `${winner} ${approach ? limits : ""}`);
      plot.describe(`Scatter plot of the 12 options with the ${m.name.toLowerCase()} rule. ${winner} ${limits}`);

      // Animate the line or corner: from the ideal corner on a fresh start, else from where it is.
      const target = method === "cap" ? value : res.score;
      const zo = orient(z, SENSE);
      const origin = method === "sum" ? value * zo[0] + (1 - value) * zo[1] : method === "cap" ? Y.range[1] : 0;
      cancelTween();
      cancelTween = tween({
        from: level ?? origin, to: target, duration: level === null ? 900 : 200, signal,
        step: (v) => {
          level = v;
          plot.redraw();
        },
      });
    }

    render(false, true);
  }
}

define("pareto-weights", ParetoWeights);

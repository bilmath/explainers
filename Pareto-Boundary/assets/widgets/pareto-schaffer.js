// <pareto-schaffer>: Schaffer's one-variable problem, in decision space and in objective space.
import {
  PlotElement, define, h, s, fmt, clamp, pathData, marker, createPlot, createReadout, draggable,
} from "./plot-kit.js";
import { schaffer, dominates } from "../../model/pareto.mjs";

const RANGE = [-1, 3];
const [LO, HI] = schaffer.paretoSet;

/** An x that beats this one in the model, or null when x is Pareto-optimal. */
export function betterX(x) {
  if (schaffer.isEfficient(x)) return null;
  const y = clamp(x, LO, HI);
  return dominates(schaffer.objectives(y), schaffer.objectives(x)) ? y : null;
}

export const CSS = `
pareto-schaffer .ps-pair{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-4,1rem)}
@container pk (inline-size >= 46rem){pareto-schaffer .ps-pair{grid-template-columns:repeat(2,minmax(0,1fr))}}
pareto-schaffer figure{margin:0;min-inline-size:0}
pareto-schaffer figcaption{font-weight:600;text-align:center}
pareto-schaffer .ps-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:var(--space-3,.75rem);margin-block:var(--space-3,.75rem)}
pareto-schaffer .pk-readout{min-block-size:15rem}
@container pk (inline-size >= 46rem){pareto-schaffer .pk-readout{min-block-size:9rem}}
pareto-schaffer svg path.ps-f1,pareto-schaffer svg path.ps-image{fill:none;stroke:var(--accent,#3557c7);stroke-width:2.5}
pareto-schaffer svg path.ps-f2{fill:none;stroke:var(--warn,#955500);stroke-width:2.5;stroke-dasharray:7 4}
pareto-schaffer svg path.ps-image{stroke:var(--text-muted,GrayText);stroke-width:1.5;stroke-dasharray:4 4}
pareto-schaffer svg .ps-front{fill:none;stroke:var(--good,#197a46);stroke-width:5;stroke-linecap:round}
pareto-schaffer svg .ps-band{fill:var(--good,#197a46);fill-opacity:.1}
pareto-schaffer svg .ps-cursor{stroke:var(--text-muted,GrayText);stroke-width:1;stroke-dasharray:2 3}
pareto-schaffer svg .ps-tangent{stroke:var(--text,CanvasText);stroke-width:2}
pareto-schaffer svg .ps-arrow{fill:none;stroke:var(--bad,#b3342d);stroke-width:2}
pareto-schaffer .pk-handle{cursor:grab}
@media (forced-colors:active){
pareto-schaffer svg path.ps-f1,pareto-schaffer svg path.ps-f2,pareto-schaffer svg path.ps-image,pareto-schaffer svg .ps-tangent,pareto-schaffer svg .ps-arrow{stroke:CanvasText}
pareto-schaffer svg .ps-front{stroke:Highlight}
pareto-schaffer svg .ps-band{fill:none}
}`;

let styled = false;
function adopt() {
  if (styled) return;
  styled = true;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

const samples = (from, to, n = 100) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const pair = (f) => `f1 = ${fmt(f[0])}, f2 = ${fmt(f[1])}`;

class ParetoSchaffer extends PlotElement {
  static #count = 0;
  defaultLabel = "Schaffer's problem: one decision variable, two objectives";

  setup(signal) {
    adopt();
    const id = `ps-${++ParetoSchaffer.#count}`;
    let x = 2.5;
    let w = 0.5;

    const pairBox = h("div", { class: "ps-pair" });
    const left = h("figure", {}, h("figcaption", {}, "Decision space: choose x"));
    const right = h("figure", {}, h("figcaption", {}, "Objective space: what you get"));
    pairBox.append(left, right);
    this.append(pairBox);

    const decision = createPlot(left, {
      signal, xDomain: RANGE, yDomain: [0, 9], xTitle: "x (decision, no unit)", yTitle: "f1, f2 (no unit)", yBetter: "min",
      draw: drawDecision,
    });
    const objective = createPlot(right, {
      signal, xDomain: [0, 9], yDomain: [0, 9], xTitle: "f1 = x² (no unit)", yTitle: "f2 = (x−2)²", xBetter: "min", yBetter: "min",
      draw: drawObjective,
    });

    const slider = (key, label, attrs) => {
      const input = h("input", { type: "range", id: `${id}-${key}`, ...attrs });
      const output = h("output", { for: input.id, "aria-hidden": "true" });
      const box = h("div", { class: "pw-slider" },
        h("div", { class: "pw-slider-head" }, h("label", { for: input.id }, label), output), input);
      return { input, output, box };
    };
    const xs = slider("x", "Decision x", { min: RANGE[0], max: RANGE[1], step: 0.01, value: x });
    const ws = slider("w", "Weight on f1 (weighted sum)", { min: 0, max: 1, step: 0.01, value: w });
    this.append(h("div", { class: "ps-controls" }, xs.box, ws.box));
    this.append(h("ul", { class: "pw-legend", role: "list" },
      h("li", {}, "Solid: f1. Dashed: f2."),
      h("li", {}, "Thick: Pareto front."),
      h("li", {}, "◆ your x"),
      h("li", {}, "★ weighted-sum choice")));
    const readout = createReadout(this, { signal });

    function curve(p, points, cls) {
      return s("path", { class: cls, d: pathData(points.map(p.toScreen)) });
    }
    function special(p, kind, at, cls = "") {
      const [sx, sy] = p.toScreen(at);
      return marker(kind, sx, sy, 7, cls);
    }
    function label(p, at, text, anchor = "middle") {
      const [sx, sy] = p.toScreen(at);
      p.layers.labels.append(p.text(sx, sy, text, "pk-label", anchor));
    }

    function drawDecision(p) {
      const { under, lines, marks } = p.layers;
      under.append(s("rect", { class: "ps-band", x: p.x(LO), y: p.area.top, width: p.x(HI) - p.x(LO), height: p.area.bottom - p.area.top }));
      [0, 1].forEach((k) => lines.append(curve(p, samples(...RANGE).map((v) => [v, schaffer.objectives(v)[k]]), `ps-f${k + 1}`)));
      lines.append(curve(p, [[LO, 0], [HI, 0]], "ps-front"));
      lines.append(s("line", { class: "ps-cursor", x1: p.x(x), x2: p.x(x), y1: p.area.top, y2: p.area.bottom }));
      const [a, b] = schaffer.objectives(x);
      marks.append(marker("dot", p.x(x), p.y(a), 5), marker("square", p.x(x), p.y(b), 4.5), special(p, "diamond", [x, 0]));
      marks.append(special(p, "star", [schaffer.weightedChoice(w), 0], "pw-special"));
      label(p, [1, 8.4], "Pareto set");
      label(p, [1, 7.6], "0 ≤ x ≤ 2");
      label(p, [-0.55, 8.4], "f2", "start");
      label(p, [2.55, 8.4], "f1", "end");
    }

    function drawObjective(p) {
      const { lines, marks } = p.layers;
      lines.append(curve(p, samples(...RANGE, 160).map(schaffer.objectives), "ps-image"));
      const f1Max = schaffer.objectives(HI)[0];
      // Sampled evenly in sqrt(f1), so that the steep end stays smooth.
      lines.append(curve(p, samples(0, Math.sqrt(f1Max)).map((r) => [r * r, schaffer.front(r * r)]), "ps-front"));
      const here = schaffer.objectives(x);
      const better = betterX(x);
      if (better !== null) {
        const [x1, y1] = p.toScreen(here);
        const [x2, y2] = p.toScreen(schaffer.objectives(better));
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const tip = (turn) => [x2 - 9 * Math.cos(angle + turn), y2 - 9 * Math.sin(angle + turn)];
        lines.append(s("path", { class: "ps-arrow", d: pathData([[x1, y1], [x2, y2]]) + pathData([tip(0.45), [x2, y2], tip(-0.45)]) }));
        marks.append(special(p, "ring", schaffer.objectives(better)));
      } else {
        const slope = schaffer.tradeOff(x);
        const [sx, sy] = p.toScreen(here);
        // Screen direction of the tangent; vertical where the slope is unbounded (x = 0).
        const [dx, dy] = Number.isFinite(slope) ? [p.x(1) - p.x(0), p.y(slope) - p.y(0)] : [0, 1];
        const n = 34 / Math.hypot(dx, dy);
        lines.append(s("line", { class: "ps-tangent", x1: sx - dx * n, y1: sy - dy * n, x2: sx + dx * n, y2: sy + dy * n }));
      }
      marks.append(special(p, "star", schaffer.objectives(schaffer.weightedChoice(w)), "pw-special"));
      marks.append(special(p, "diamond", here));
      label(p, [1.1, 8.4], "x < 0: dominated", "start");
      label(p, [9, 2.4], "x > 2: dominated", "end");
      label(p, [1.6, 1.5], "Pareto front", "start");
    }

    function render(speak) {
      const here = schaffer.objectives(x);
      const better = betterX(x);
      const xw = schaffer.weightedChoice(w);
      xs.input.value = x;
      xs.output.textContent = fmt(x);
      xs.input.setAttribute("aria-valuetext", `x = ${fmt(x)}`);
      ws.output.textContent = fmt(w);
      ws.input.setAttribute("aria-valuetext", `weight ${fmt(w)} on f1, ${fmt(1 - w)} on f2`);

      let verdict;
      let detail;
      if (better !== null) {
        verdict = `x = ${fmt(x)} is dominated: x = ${fmt(better)} beats it.`;
        detail = `Here ${pair(here)}. At x = ${fmt(better)}, ${pair(schaffer.objectives(better))}: neither is larger.`;
      } else {
        verdict = `x = ${fmt(x)} is Pareto-optimal.`;
        const rate = -schaffer.tradeOff(x);
        detail = `Here ${pair(here)}. ` + (Number.isFinite(rate)
          ? `At this point one unit less f1 costs about ${fmt(rate === 0 ? 0 : rate)} more f2 (the rate at the margin, shown by the tangent).`
          : "f1 is already at its smallest, so it cannot be lowered: the tangent is vertical.");
      }
      const weighted = `Weighted sum w·f1 + (1−w)·f2 with w = ${fmt(w)} picks x = ${fmt(xw)}: ${pair(schaffer.objectives(xw))}.`;
      readout.set([
        h("p", { class: "verdict" }, verdict),
        h("p", {}, detail),
        h("p", {}, weighted, " This front is convex, so every point on it is reached by some weight."),
      ], speak === "weight" ? weighted : speak && `${verdict} ${detail}`);

      decision.describe(`Curves of f1 = x squared and f2 = (x minus 2) squared for x from -1 to 3. The Pareto set 0 to 2 is marked. ${verdict} ${weighted}`);
      objective.describe(`Objective space. The image of all x is a curve; the Pareto front f2 = (square root of f1, minus 2) squared runs from (0, 4) to (4, 0). Marker at ${pair(here)}. ${verdict}`);
      decision.redraw();
      objective.redraw();
      decision.setHandles([{ key: "x", value: [x, 0], label: `Marker, x = ${fmt(x)}. Left and right arrow keys move it.` }]);
      decision.handles.firstElementChild.tabIndex = 0;
    }

    const move = (value, speak = true) => {
      x = value;
      render(speak);
    };
    xs.input.addEventListener("input", () => move(xs.input.valueAsNumber), { signal });
    ws.input.addEventListener("input", () => {
      w = ws.input.valueAsNumber;
      render("weight");
    }, { signal });
    draggable(decision.element, {
      plot: decision, signal, step: [0.05, 1],
      pick: (event) => event.target.closest(".pk-handle") && {
        element: event.target.closest(".pk-handle"), get: () => [x, 0], set: ([v]) => move(v),
      },
    });
    render(false);
  }
}

if (globalThis.customElements) define("pareto-schaffer", ParetoSchaffer);

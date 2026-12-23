// <pareto-edgeworth>: the Edgeworth box for two people and two goods.
import {
  PlotElement, define, h, s, fmt, pathData, marker, createPlot, createReadout, draggable,
} from "./plot-kit.js";
import { edgeworth } from "../../model/pareto.mjs";

export const BOX = edgeworth({ a: 0.8, b: 0.5, X: 10, Y: 10 });
const { X, Y } = BOX;
const TOLERANCE = 0.03; // largest relative gap between the two rates still called equal

/** On the contract curve: the two rates agree. The two origins of the box belong to it too. */
export function isEfficient(x, y) {
  if ((x === 0 && y === 0) || (x === X && y === Y)) return true;
  if (x <= 0 || y <= 0 || x >= X || y >= Y) return false;
  return Math.abs(Math.log(BOX.mrsA(x, y) / BOX.mrsB(x, y))) <= TOLERANCE;
}

/** Nearest point of the contract curve that leaves nobody worse off than (x0, y0). */
export function snapToContract(x0, y0) {
  let best = null;
  let near = Infinity;
  let nearest = null;
  let gap = Infinity;
  for (let i = 0; i <= 5000; i++) {
    const x = (X * i) / 5000;
    const y = Math.min(Y, BOX.contract(x));
    const distance = Math.hypot(x - x0, y - y0);
    if (distance < gap) [nearest, gap] = [[x, y], distance];
    if (distance < near && BOX.improves(x0, y0, x, y)) [best, near] = [[x, y], distance];
  }
  return best ?? nearest;
}

/** Columns [x, low, high] of the region both people like at least as well as (x0, y0). */
export function lens(x0, y0, steps = 600) {
  const low = BOX.uA(x0, y0) > 0 ? BOX.curveA(x0, y0) : () => 0;
  const high = BOX.uB(x0, y0) > 0 ? BOX.curveB(x0, y0) : () => Y;
  const columns = [];
  for (let i = 0; i <= steps; i++) {
    const x = (X * i) / steps;
    const lo = Math.max(0, low(x));
    const hi = Math.min(Y, high(x));
    if (hi - lo > 1e-9) columns.push([x, lo, hi]);
  }
  return columns;
}

export const CSS = `
pareto-edgeworth .pk-plot{aspect-ratio:1/1;max-inline-size:34rem}
pareto-edgeworth .pk-readout{min-block-size:22rem}
@container pk (inline-size >= 46rem){pareto-edgeworth .pk-readout{min-block-size:24rem}}
pareto-edgeworth .pw-button{min-block-size:44px}
pareto-edgeworth svg .pe-a{fill:none;stroke:var(--accent,#3557c7);stroke-width:2.5}
pareto-edgeworth svg .pe-b{fill:none;stroke:var(--warn,#955500);stroke-width:2.5;stroke-dasharray:8 5}
pareto-edgeworth svg .pe-contract{fill:none;stroke:var(--text,CanvasText);stroke-width:2;stroke-dasharray:2 4;stroke-linecap:round}
pareto-edgeworth svg .pe-lens{fill:var(--good,#197a46);fill-opacity:.25;stroke:var(--good,#197a46);stroke-width:1}
pareto-edgeworth svg .pe-frame{fill:none;stroke:var(--text-muted,GrayText);stroke-width:1}
pareto-edgeworth .pk-handle{cursor:grab}
@media (forced-colors:active){
pareto-edgeworth svg .pe-a,pareto-edgeworth svg .pe-b,pareto-edgeworth svg .pe-contract,pareto-edgeworth svg .pe-frame{stroke:CanvasText}
pareto-edgeworth svg .pe-lens{fill:Highlight;fill-opacity:.3;stroke:Highlight;stroke-width:2}
}`;

let styled = false;
function adopt() {
  if (styled) return;
  styled = true;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

const rate = (v) => (Number.isNaN(v) ? "not defined here" : v === Infinity ? "without limit" : fmt(v));

class ParetoEdgeworth extends PlotElement {
  static #count = 0;
  defaultLabel = "Edgeworth box: two people sharing two goods";

  setup(signal) {
    adopt();
    const id = `pe-${++ParetoEdgeworth.#count}`;
    let x = 4;
    let y = 6;

    const layout = h("div", { class: "pk-layout" });
    const figure = h("div", { class: "pk-figure" });
    const panel = h("div", { class: "pk-panel" });
    layout.append(figure, panel);
    this.append(layout);

    const plot = createPlot(figure, {
      signal, xDomain: [0, X], yDomain: [0, Y], margin: { top: 48, right: 50, bottom: 46, left: 48 },
      xTitle: "A: good 1 (units)", yTitle: "A: good 2 (units)", xBetter: "max", yBetter: "max",
      draw,
    });
    figure.append(h("ul", { class: "pw-legend", role: "list" },
      h("li", {}, "Solid: A's indifference curve"),
      h("li", {}, "Dashed: B's"),
      h("li", {}, "Dotted: contract curve"),
      h("li", {}, "Shaded: both prefer"),
      h("li", {}, "A's origin bottom left, B's top right")));

    const slider = (key, label, value) => {
      const input = h("input", { type: "range", id: `${id}-${key}`, min: 0, max: 10, step: 0.1, value });
      const output = h("output", { for: input.id, "aria-hidden": "true" });
      panel.append(h("div", { class: "pw-slider" },
        h("div", { class: "pw-slider-head" }, h("label", { for: input.id }, label), output), input));
      return { input, output };
    };
    const xs = slider("x", "A's amount of good 1", x);
    const ys = slider("y", "A's amount of good 2", y);
    const snapButton = h("button", { type: "button", class: "pw-button" }, "Snap to contract curve");
    const all = h("button", { type: "button", class: "pw-button" }, "Give A everything");
    panel.append(h("div", { class: "pw-actions" }, snapButton, all));
    const readout = createReadout(panel, { signal });

    function draw(p) {
      const { under, lines, marks, labels } = p.layers;
      const { area } = p;
      const clip = `${id}-clip`;
      under.append(s("clipPath", { id: clip }, s("rect", { x: area.left, y: area.top, width: area.right - area.left, height: area.bottom - area.top })));
      // B's axes: the top and right edges, counted from the top-right corner.
      under.append(s("rect", { class: "pe-frame", x: area.left, y: area.top, width: area.right - area.left, height: area.bottom - area.top }));
      for (let t = 0; t <= 10; t += 2) {
        under.append(p.text(p.x(X - t), area.top - 10, String(t), "pk-tick"));
        under.append(p.text(area.right + 6, p.y(Y - t), String(t), "pk-tick", "start"));
      }
      under.append(p.text((area.left + area.right) / 2, 11, "← better  ·  B: good 1 (units)", "pk-title"));
      const cy = (area.top + area.bottom) / 2;
      const side = p.text(p.width - 10, cy, "B: good 2 (units)  ·  better →", "pk-title");
      // Rotated to read downwards, which is what is better for B.
      side.setAttribute("transform", `rotate(90 ${fmt(p.width - 10)} ${fmt(cy)})`);
      under.append(side);

      const path = (points, cls, close) => s("path", { class: cls, "clip-path": `url(#${clip})`, d: pathData(points.map(p.toScreen), close) });
      const efficient = isEfficient(x, y);
      const columns = efficient ? [] : lens(x, y);
      if (columns.length > 1) {
        under.append(path([...columns.map(([a, , hi]) => [a, hi]), ...columns.map(([a, lo]) => [a, lo]).reverse()], "pe-lens", true));
      }
      const xsAll = Array.from({ length: 601 }, (_, i) => (X * i) / 600);
      // A utility of zero makes the indifference curve the two edges through that person's origin.
      const curve = (utility, fn, edges, cls) => {
        const points = utility > 0
          ? [...xsAll, x].sort((a, b) => a - b).map((a) => [a, Math.max(-Y, Math.min(2 * Y, fn(a)))]).filter(([, v]) => !Number.isNaN(v))
          : edges;
        lines.append(path(points, cls));
      };
      curve(BOX.uA(x, y), BOX.curveA(x, y), [[0, Y], [0, 0], [X, 0]], "pe-a");
      curve(BOX.uB(x, y), BOX.curveB(x, y), [[0, Y], [X, Y], [X, 0]], "pe-b");
      lines.append(path(xsAll.map((a) => [a, BOX.contract(a)]), "pe-contract"));

      const [sx, sy] = p.toScreen([x, y]);
      marks.append(marker(efficient ? "star" : "dot", sx, sy, 7, efficient ? "pw-special" : ""));
      const tag = (at, text, anchor) => {
        const [tx, ty] = p.toScreen(at);
        labels.append(p.text(tx, ty, text, "pk-label", anchor));
      };
      tag([0.2, 0.35], "A", "start");
      tag([9.3, 9.65], "B", "end");
    }

    function render(speak) {
      xs.input.value = x;
      ys.input.value = y;
      xs.output.textContent = `${fmt(x, 1)} (B has ${fmt(X - x, 1)})`;
      ys.output.textContent = `${fmt(y, 1)} (B has ${fmt(Y - y, 1)})`;
      xs.input.setAttribute("aria-valuetext", `A ${fmt(x, 1)}, B ${fmt(X - x, 1)} units of good 1`);
      ys.input.setAttribute("aria-valuetext", `A ${fmt(y, 1)}, B ${fmt(Y - y, 1)} units of good 2`);

      const efficient = isEfficient(x, y);
      const verdict = efficient
        ? "No trade helps one without hurting the other: Pareto-efficient."
        : "Not efficient: every allocation in the shaded lens is at least as good for both, and better for one.";
      const corner = (x === X && y === Y) || (x === 0 && y === 0);
      const note = corner
        ? `${x === X ? "A has everything and B nothing" : "B has everything and A nothing"}. That is efficient, but efficient is not the same as fair.`
        : efficient ? "Efficient is not the same as fair: every point on the dotted curve is efficient, however uneven." : "";
      const fact = (term, value) => [h("dt", {}, term), h("dd", {}, value)];
      readout.set([
        h("p", { class: "verdict" }, verdict),
        h("p", {}, note),
        h("dl", { class: "pw-facts" },
          fact("A's bundle", `${fmt(x)} and ${fmt(y)}`),
          fact("B's bundle", `${fmt(X - x)} and ${fmt(Y - y)}`),
          fact("A's utility", fmt(BOX.uA(x, y))),
          fact("B's utility", fmt(BOX.uB(x, y))),
          fact("A's rate (MRS)", rate(BOX.mrsA(x, y))),
          fact("B's rate (MRS)", rate(BOX.mrsB(x, y)))),
        h("p", { class: "pw-hint" }, "MRS: units of good 2 a person would give up for one more unit of good 1."),
      ], speak && `${verdict} ${note} Utility A ${fmt(BOX.uA(x, y))}, B ${fmt(BOX.uB(x, y))}.`);
      plot.describe(`Edgeworth box 10 by 10. A holds ${fmt(x)} of good 1 and ${fmt(y)} of good 2, B the rest. ${verdict} ${note} The contract curve runs from A's origin to B's origin, below the diagonal.`);
      plot.redraw();
      plot.setHandles([{ key: "p", value: [x, y], label: `Allocation: A has ${fmt(x)} of good 1 and ${fmt(y)} of good 2. Arrow keys move it.` }]);
      plot.handles.firstElementChild.tabIndex = 0;
    }

    const move = (nx, ny) => {
      [x, y] = [nx, ny];
      render(true);
    };
    xs.input.addEventListener("input", () => move(xs.input.valueAsNumber, y), { signal });
    ys.input.addEventListener("input", () => move(x, ys.input.valueAsNumber), { signal });
    snapButton.addEventListener("click", () => {
      if (isEfficient(x, y)) readout.announce("Already on the contract curve.");
      else move(...snapToContract(x, y));
    }, { signal });
    all.addEventListener("click", () => move(X, Y), { signal });
    draggable(plot.element, {
      plot, signal, step: [0.1, 0.1],
      pick: (event) => event.target.closest(".pk-handle") && {
        element: event.target.closest(".pk-handle"), get: () => [x, y], set: ([nx, ny]) => move(nx, ny),
      },
    });
    render(false);
  }
}

if (globalThis.customElements) define("pareto-edgeworth", ParetoEdgeworth);

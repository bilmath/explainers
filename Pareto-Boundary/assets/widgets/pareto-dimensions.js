// <pareto-dimensions>: with many objectives, almost every option is non-dominated.
import { PlotElement, define, h, s, fmt, clamp, marker, createPlot, createReadout } from "./plot-kit.js";
import { expectedFrontierSize, randomSource, randomPoints, frontier } from "../../model/pareto.mjs";

export const DIMS = Array.from({ length: 10 }, (_, i) => i + 1);

/** Number of non-dominated points in one seeded sample of n points with d objectives. */
export const measured = (n, d, seed) => frontier(randomPoints(n, d, randomSource(seed))).length;

export const CSS = `
pareto-dimensions .pd-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:var(--space-3,.75rem);align-items:end;margin-block-end:var(--space-3,.75rem)}
pareto-dimensions .pk-readout{min-block-size:10rem}
@container pk (inline-size >= 46rem){pareto-dimensions .pk-readout{min-block-size:7rem}}
pareto-dimensions .pd-controls .pw-button{min-block-size:44px}
pareto-dimensions svg .pd-bar{fill:var(--accent,#3557c7);fill-opacity:.3;stroke:var(--accent,#3557c7);stroke-width:1}
pareto-dimensions svg .pd-bar.pd-on{fill-opacity:.65;stroke:var(--text,CanvasText);stroke-width:3}
pareto-dimensions .pk-plot{cursor:pointer}
@media (forced-colors:active){
pareto-dimensions svg .pd-bar{fill:Canvas;stroke:CanvasText;fill-opacity:1}
pareto-dimensions svg .pd-bar.pd-on{fill:Highlight;stroke:CanvasText}
}`;

let styled = false;
function adopt() {
  if (styled) return;
  styled = true;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

const yieldToMain = () =>
  globalThis.scheduler?.yield ? scheduler.yield() : new Promise((done) => setTimeout(done, 0));
const percent = (count, n) => (100 * count) / n;

class ParetoDimensions extends PlotElement {
  static #count = 0;
  defaultLabel = "Share of non-dominated options by number of objectives";
  #resume = null;

  visibilityChanged(visible) {
    if (visible) this.#resume?.();
  }

  setup(signal) {
    adopt();
    const id = `pd-${++ParetoDimensions.#count}`;
    let n = 100;
    let d = 6;
    let seed = 1;
    let counts = new Map(); // d -> measured count, for the current n and seed
    let job = 0;

    const controls = h("div", { class: "pd-controls" });
    this.append(controls);
    const slider = (key, label, attrs) => {
      const input = h("input", { type: "range", id: `${id}-${key}`, ...attrs });
      const output = h("output", { for: input.id, "aria-hidden": "true" });
      controls.append(h("div", { class: "pw-slider" },
        h("div", { class: "pw-slider-head" }, h("label", { for: input.id }, label), output), input));
      return { input, output };
    };
    const ns = slider("n", "Number of options n", { min: 10, max: 500, step: 1, value: n });
    const ds = slider("d", "Number of objectives d", { min: 1, max: 10, step: 1, value: d });
    const again = h("button", { type: "button", class: "pw-button" }, "New sample");
    controls.append(again);

    const figure = h("div", {});
    this.append(figure);
    const plot = createPlot(figure, {
      signal, xDomain: [0.4, 10.6], yDomain: [0, 110], ticks: 10,
      xTitle: "Number of objectives d", yTitle: "Non-dominated share (%)",
      draw,
    });
    this.append(h("ul", { class: "pw-legend", role: "list" },
      h("li", {}, "Bar: expected share"), h("li", {}, "◆ measured in this sample"), h("li", {}, "Outlined bar: selected d")));
    const readout = createReadout(this, { signal });
    const body = h("tbody");
    this.append(h("details", { class: "pw-details" },
      h("summary", {}, "Table of values"),
      h("table", {},
        h("thead", {}, h("tr", {}, ["Objectives d", "Expected count", "Measured count"].map((t) => h("th", { scope: "col" }, t)))),
        body)));

    const expected = (k) => expectedFrontierSize(n, k);

    function draw(p) {
      const { under, marks, labels } = p.layers;
      const half = (p.x(1) - p.x(0)) * 0.36;
      for (const k of DIMS) {
        const top = p.y(percent(expected(k), n));
        under.append(s("rect", { class: `pd-bar${k === d ? " pd-on" : ""}`, x: p.x(k) - half, y: top, width: half * 2, height: p.area.bottom - top }));
        if (counts.has(k)) marks.append(marker("diamond", p.x(k), p.y(percent(counts.get(k), n)), k === d ? 6 : 4));
      }
      const value = percent(expected(d), n);
      const high = Math.max(value, counts.has(d) ? percent(counts.get(d), n) : 0);
      labels.append(p.text(clamp(p.x(d), p.area.left + 22, p.area.right - 16), Math.max(8, p.y(high) - 16), `${fmt(value, 0)}%`, "pk-label"));
    }

    function render(speak) {
      ns.output.textContent = n;
      ds.output.textContent = d;
      const want = expected(d);
      const got = counts.get(d);
      const sentence = got === undefined
        ? `With n = ${n} and d = ${d}: expected ${fmt(want, 1)} non-dominated options. Counting the sample…`
        : `With n = ${n} and d = ${d}, ${got} of the ${n} random options in this sample are non-dominated (expected ${fmt(want, 1)}).`;
      readout.set([
        h("p", { class: "verdict" }, sentence),
        h("p", { class: "pw-hint" }, "The expected values assume objectives that are independent and continuous. Real objectives are often correlated, so these shares do not carry over directly."),
      ], speak && got !== undefined && sentence);
      plot.describe(`Bar chart of the expected share of non-dominated options among ${n}, for 1 to 10 objectives. ${sentence} Values are in the table below.`);
      body.replaceChildren(...DIMS.map((k) => h("tr", { "aria-current": k === d && "true" },
        h("th", { scope: "row" }, k), h("td", {}, fmt(expected(k), 1)), h("td", {}, counts.get(k) ?? "…"))));
      plot.redraw();
    }

    // One d per task, selected d first; a newer job or leaving the screen stops the loop.
    const count = async (speak) => {
      const mine = ++job;
      for (const k of [d, ...DIMS.filter((v) => v !== d)]) {
        if (counts.has(k)) continue;
        await yieldToMain();
        if (mine !== job || signal.aborted || !this.onScreen) return;
        counts.set(k, measured(n, k, seed));
        if (k === d) render(speak);
        else plot.redraw();
      }
      render(false);
    };
    const refresh = (speak = true) => {
      render(speak);
      count(speak);
    };
    this.#resume = () => count(false);
    signal.addEventListener("abort", () => (this.#resume = null), { once: true });

    ns.input.addEventListener("input", () => {
      n = ns.input.valueAsNumber;
      counts = new Map();
      refresh();
    }, { signal });
    ds.input.addEventListener("input", () => {
      d = ds.input.valueAsNumber;
      refresh();
    }, { signal });
    again.addEventListener("click", () => {
      seed += 1;
      counts = new Map();
      refresh();
    }, { signal });
    plot.element.addEventListener("click", (event) => {
      d = clamp(Math.round(plot.eventToData(event)[0]), 1, 10);
      ds.input.value = d;
      refresh();
    }, { signal });
    refresh(false);
  }
}

if (globalThis.customElements) define("pareto-dimensions", ParetoDimensions);

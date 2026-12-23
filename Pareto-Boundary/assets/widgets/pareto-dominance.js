// <pareto-dominance>: the 12 options as a scatter. Select, compare, drag, flip objectives.
import {
  PlotElement, define, h, s, fmt, clamp, snap, pathData, placeLabels, marker, createPlot,
  nearestHandle, rovingSelect, draggable, createReadout,
} from "./plot-kit.js";
import {
  dominatorsOf, dominatedBy, frontier, weaklyEfficient, ranks, ideal, nadir, staircase, hypervolume2D, randomSource,
} from "../../model/pareto.mjs";
import { OBJECTIVES, OPTIONS } from "../../model/data.mjs";

const LAYER_MARKS = ["dot", "square", "triangle", "ring"];
const LAYER_WORDS = ["filled circle", "square", "triangle", "ring"];
const MAX_POINTS = 26;

class ParetoDominance extends PlotElement {
  defaultLabel = "Pareto dominance explorer";

  setup(signal) {
    const fresh = () => OPTIONS.map((o) => ({ id: o.id, value: OBJECTIVES.map((obj) => o[obj.key]) }));
    let items = fresh();
    let selected = "I";
    let random = randomSource(7);
    const sense = OBJECTIVES.map((o) => o.sense);
    const show = { stair: false, layers: false, ideal: false, area: false };

    const points = () => items.map((item) => item.value);
    const indexOfSelected = () => Math.max(0, items.findIndex((item) => item.id === selected));
    const worstCorner = () => OBJECTIVES.map((o, k) => o.range[sense[k] === "min" ? 1 : 0]);
    const names = (indices) => (indices.length ? indices.map((i) => items[i].id).join(", ") : "none");
    const title = (o) => `${o.label} (${o.unit})`;

    const statusOf = (i) => {
      if (frontier(points(), sense).includes(i)) return { key: "optimal", text: "Pareto-optimal", mark: "dot" };
      if (weaklyEfficient(points(), sense).includes(i)) {
        return { key: "weak", text: "weakly efficient, but not Pareto-optimal", mark: "diamond" };
      }
      return { key: "dominated", text: "dominated", mark: "cross" };
    };

    const layout = h("div", { class: "pk-layout" });
    const figure = h("div", { class: "pk-figure" });
    const panel = h("div", { class: "pk-panel" });
    layout.append(figure, panel);
    this.append(layout);

    const plot = createPlot(figure, {
      signal,
      xDomain: OBJECTIVES[0].range,
      yDomain: OBJECTIVES[1].range,
      xTitle: title(OBJECTIVES[0]),
      yTitle: title(OBJECTIVES[1]),
      xBetter: sense[0],
      yBetter: sense[1],
      draw,
    });
    const legend = h("ul", { class: "pw-legend", role: "list" });
    figure.append(legend);

    // --- controls ---------------------------------------------------------
    const checkbox = (key, label) => {
      const input = h("input", { type: "checkbox" });
      input.addEventListener("change", () => {
        show[key] = input.checked;
        render(true);
      }, { signal });
      return h("label", { class: "pw-check" }, input, h("span", {}, label));
    };
    const senseSelects = OBJECTIVES.map((o, k) => {
      const select = h("select", {},
        h("option", { value: "min" }, "smaller is better"),
        h("option", { value: "max" }, "larger is better"));
      select.value = sense[k];
      select.addEventListener("change", () => {
        sense[k] = select.value;
        render(true);
      }, { signal });
      return select;
    });
    const valueInputs = OBJECTIVES.map((o, k) => {
      const input = h("input", { type: "number", min: o.range[0], max: o.range[1], step: 0.1, inputmode: "decimal" });
      input.addEventListener("change", () => {
        const v = input.valueAsNumber;
        if (Number.isFinite(v)) items[indexOfSelected()].value[k] = clamp(snap(v, 0.1), ...o.range);
        render(true);
      }, { signal });
      return input;
    });
    const moveLegend = h("legend", {});
    const add = h("button", { type: "button", class: "pw-button" }, "Add point");
    const reset = h("button", { type: "button", class: "pw-button" }, "Reset");

    const readout = createReadout(panel, { signal });
    panel.append(
      h("fieldset", { class: "pw-group" },
        h("legend", {}, "Show"),
        checkbox("stair", "Frontier staircase"),
        checkbox("layers", "Peeling layers"),
        checkbox("ideal", "Ideal and nadir points"),
        checkbox("area", "Dominated area (hypervolume)")),
      h("fieldset", { class: "pw-group" },
        h("legend", {}, "Which direction is better?"),
        OBJECTIVES.map((o, k) => h("label", { class: "pw-field" }, h("span", {}, o.label), senseSelects[k]))),
      h("fieldset", { class: "pw-group pw-row" },
        moveLegend,
        OBJECTIVES.map((o, k) => h("label", { class: "pw-field" }, h("span", {}, o.label), valueInputs[k]))),
      h("div", { class: "pw-actions" }, add, reset),
      h("p", { class: "pw-hint" },
        "Tap or click a point, or Tab to the plot and use the arrow keys. Drag a point, or hold Shift and press the arrow keys, to move it."),
    );
    const tableBody = h("tbody");
    panel.append(h("details", { class: "pw-details" },
      h("summary", {}, "Data table"),
      h("table", {},
        h("caption", { class: "pk-hidden" }, "All options with their values and status"),
        h("thead", {}, h("tr", {}, ["Option", ...OBJECTIVES.map(title), "Status"].map((t) => h("th", { scope: "col" }, t)))),
        tableBody)));

    add.addEventListener("click", () => {
      if (items.length >= MAX_POINTS) return;
      const used = new Set(items.map((i) => i.id));
      const id = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((c) => !used.has(c));
      const value = OBJECTIVES.map((o) => snap(o.range[0] + (0.08 + 0.84 * random()) * (o.range[1] - o.range[0]), 0.1));
      items.push({ id, value });
      selected = id;
      render(true);
      roving.select(id, { silent: true });
    }, { signal });
    reset.addEventListener("click", () => {
      items = fresh();
      selected = "I";
      random = randomSource(7);
      render(true);
      roving.select(selected, { silent: true });
    }, { signal });

    const roving = rovingSelect(plot.handles, {
      signal,
      initial: selected,
      onSelect: (key) => {
        selected = key;
        render(true);
      },
    });
    draggable(plot.handles, {
      plot,
      signal,
      keys: "shift",
      pick: (event) => {
        const button = event.type === "keydown" ? event.target.closest("[data-key]") : nearestHandle(plot.handles, event);
        if (!button) return null;
        roving.select(button.dataset.key, { focus: true });
        const item = items.find((i) => i.id === button.dataset.key);
        return {
          element: button,
          get: () => [...item.value],
          set: (value) => {
            item.value = value;
            render(false);
          },
          done: () => render(true),
        };
      },
    });

    // --- drawing ----------------------------------------------------------
    function draw(p) {
      const { under, lines, marks, labels } = p.layers;
      const all = points();
      const i = indexOfSelected();
      const at = p.toScreen(all[i]);
      const layerOf = show.layers ? ranks(all, sense) : null;
      const obstacles = [];
      const worst = worstCorner();
      const best = OBJECTIVES.map((o, k) => o.range[sense[k] === "min" ? 0 : 1]);

      if (show.area) {
        const ref = worst;
        const stair = staircase(all, sense, ref).map(p.toScreen);
        under.append(s("path", { class: "pw-area", d: pathData([...stair, p.toScreen(ref)], true) }));
      }
      // Better and worse corners of the selected point.
      const corners = [["better", best], ["worse", worst]].map(([kind, corner]) => {
        const [cx, cy] = p.toScreen(corner);
        const box = { x0: Math.min(cx, at[0]), x1: Math.max(cx, at[0]), y0: Math.min(cy, at[1]), y1: Math.max(cy, at[1]) };
        under.append(s("rect", {
          class: `pw-corner pw-${kind}`, x: box.x0, y: box.y0, width: box.x1 - box.x0, height: box.y1 - box.y0,
        }));
        return { kind, box, cx, cy };
      });
      if (show.stair) lines.append(s("path", { class: "pw-stair", d: pathData(staircase(all, sense, worst).map(p.toScreen)) }));

      if (show.ideal) {
        const front = frontier(all, sense);
        if (front.length) {
          const zi = p.toScreen(ideal(all, sense));
          const zn = p.toScreen(nadir(all, sense));
          lines.append(s("path", { class: "pw-guide", d: pathData([zi, [zn[0], zi[1]], zn, [zi[0], zn[1]]], true) }));
          // With a single frontier point the two coincide.
          const same = Math.hypot(zi[0] - zn[0], zi[1] - zn[1]) < 1;
          for (const [[x, y], text, kind] of same ? [[zi, "ideal = nadir", "star"]] : [[zi, "ideal", "star"], [zn, "nadir", "square"]]) {
            marks.append(marker(kind, x, y, 6, "pw-special"));
            const half = text.length * 4 + 2;
            const tx = clamp(x, p.area.left + half, p.area.right - half);
            const ty = y > p.area.bottom - 24 ? y - 16 : y + 16;
            labels.append(p.text(tx, ty, text, "pk-label"));
            obstacles.push({ x0: tx - half, x1: tx + half, y0: ty - 9, y1: ty + 9 }, { x0: x - 9, x1: x + 9, y0: y - 9, y1: y + 9 });
          }
        }
      }

      // Name each corner, outer edge first, moving aside if something is already written there.
      for (const { kind, box, cx, cy } of corners) {
        if (box.x1 - box.x0 <= 56 || box.y1 - box.y0 <= 22) continue;
        const xs = [box.x0 + 30, box.x1 - 30];
        const ys = [box.y0 + 12, box.y1 - 12];
        if (cx >= at[0]) xs.reverse();
        if (cy >= at[1]) ys.reverse();
        xs.push((box.x0 + box.x1) / 2);
        ys.push((box.y0 + box.y1) / 2);
        const taken = [...obstacles, ...all.map(p.toScreen).map(([x, y]) => ({ x0: x - 9, x1: x + 9, y0: y - 22, y1: y + 9 }))];
        const spot = ys.flatMap((y) => xs.map((x) => ({ x, y, x0: x - 27, x1: x + 27, y0: y - 9, y1: y + 9 })))
          .find((r) => taken.every((o) => r.x1 <= o.x0 || o.x1 <= r.x0 || r.y1 <= o.y0 || o.y1 <= r.y0));
        if (!spot) continue;
        labels.append(p.text(spot.x, spot.y, kind, `pk-label pw-${kind}-text`));
        obstacles.push(spot);
      }

      const screen = all.map(p.toScreen);
      items.forEach((item, k) => {
        const [x, y] = screen[k];
        const status = statusOf(k);
        const layer = layerOf ? Math.min(layerOf[k], LAYER_MARKS.length) : 0;
        if (k === i) marks.append(s("circle", { class: "pw-halo", cx: x, cy: y, r: 12 }));
        marks.append(layer
          ? marker(LAYER_MARKS[layer - 1], x, y, 6, `pw-layer${layer}`)
          : marker(status.mark, x, y, status.mark === "cross" ? 5 : 6, `pw-${status.key}`));
      });
      const texts = items.map((item, k) => (layerOf ? `${item.id}${layerOf[k]}` : item.id));
      placeLabels(screen.map(([x, y], k) => ({ x, y, text: texts[k] })), {
        width: p.area.right + 8, height: p.area.bottom, left: p.area.left, top: 0, radius: 9, obstacles,
      }).forEach((pos, k) => {
        const text = p.text(pos.x, pos.y, items[k].id, "pk-label");
        if (layerOf) text.append(s("tspan", { class: "pw-sub", dy: 3 }, String(layerOf[k])));
        labels.append(text);
      });
    }

    function render(speak) {
      const all = points();
      const i = indexOfSelected();
      const item = items[i];
      const status = statusOf(i);
      const beats = dominatorsOf(all, i, sense);
      const beaten = dominatedBy(all, i, sense);
      const front = frontier(all, sense);
      const values = (v) => OBJECTIVES.map((o, k) => `${o.label.toLowerCase()} ${fmt(v[k])}`).join(", ");

      plot.setHandles(items.map((it, k) => ({
        key: it.id,
        value: it.value,
        pressed: it.id === item.id,
        label: `Option ${it.id}: ${values(it.value)}, ${statusOf(k).text}`,
      })));
      roving.refresh();
      plot.update({ xBetter: sense[0], yBetter: sense[1] });
      plot.describe(
        `Scatter plot of ${items.length} options, ${OBJECTIVES.map((o, k) => `${o.label} (${sense[k] === "min" ? "smaller" : "larger"} is better)`).join(" against ")}. ` +
        `Pareto-optimal: ${names(front)}. Selected: ${item.id}.`);

      moveLegend.textContent = `Values of option ${item.id}`;
      valueInputs.forEach((input, k) => {
        if (document.activeElement !== input) input.value = fmt(item.value[k]);
      });
      add.disabled = items.length >= MAX_POINTS;

      const summary = [
        h("p", { class: "pw-verdict" }, h("strong", {}, `${item.id} is ${status.text}.`), " ", values(item.value) + "."),
        h("dl", { class: "pw-facts" },
          h("dt", {}, `Beats ${item.id}`), h("dd", {}, names(beats)),
          h("dt", {}, `${item.id} beats`), h("dd", {}, names(beaten)),
          h("dt", {}, "Frontier"), h("dd", {}, names(front))),
      ];
      if (show.area) {
        const area = hypervolume2D(all, worstCorner(), sense);
        summary.push(h("p", {}, `Dominated area (hypervolume) against the reference point (${worstCorner().map((v) => fmt(v)).join(", ")}): `,
          h("strong", {}, fmt(area)), "."));
      }
      if (show.ideal) {
        const pair = (v) => `(${v.map((x) => fmt(x)).join(", ")})`;
        summary.push(h("p", {}, `Ideal ${pair(ideal(all, sense))}, nadir ${pair(nadir(all, sense))}.`));
      }
      const hv = show.area ? ` Dominated area ${fmt(hypervolume2D(all, worstCorner(), sense))}.` : "";
      readout.set(summary, speak &&
        `${item.id} is ${status.text}. Beaten by ${names(beats)}. Beats ${names(beaten)}. Frontier: ${names(front)}.${hv}`);

      const layerOf = ranks(all, sense);
      legend.replaceChildren(...(show.layers
        ? [...new Set(layerOf)].sort((a, b) => a - b).map((n) => {
            const k = Math.min(n, LAYER_MARKS.length);
            return legendItem(LAYER_MARKS[k - 1], `pw-layer${k}`, `Layer ${n} (${LAYER_WORDS[k - 1]})`);
          })
        : [legendItem("dot", "pw-optimal", "Pareto-optimal"), legendItem("diamond", "pw-weak", "Weakly efficient"),
           legendItem("cross", "pw-dominated", "Dominated")]));

      tableBody.replaceChildren(...items.map((it, k) => h("tr", {},
        h("th", { scope: "row" }, it.id), it.value.map((v) => h("td", {}, fmt(v))), h("td", {}, statusOf(k).text))));
    }

    function legendItem(kind, className, label) {
      return h("li", {},
        s("svg", { viewBox: "0 0 18 18", width: 18, height: 18, "aria-hidden": "true", class: "pk-plot-key" },
          marker(kind, 9, 9, 5, className)),
        label);
    }

    render(false);
  }
}

define("pareto-dominance", ParetoDominance);

// API frozen
// plot-kit: a tiny helper for interactive 2D data plots in inline SVG. No dependencies, no build.
// Copy this one file to reuse it. It injects its own base styles (classes `pk-*`, `m-*`), reads the
// page tokens --bg --surface --surface-2 --text --text-muted --border --accent --accent-ink --good
// --bad --warn --focus --font-body --font-mono --radius --space-1..6, and has fallbacks for all.
//
// Units: a plot's viewBox is its rendered size, so one SVG unit is one CSS pixel. "screen" means
// those pixels, measured from the plot's top-left corner; "data" means your own values.
//
// Exports
//   h(tag, attrs, ...children)          HTML element. Attrs: null/false skipped, true = empty.
//   s(tag, attrs, ...children)          SVG element, same rules.
//   setAttrs(el, attrs) -> el           Apply attributes with the rules above (null/false removes).
//   clamp(v, lo, hi), snap(v, step)     Number helpers.
//   fmt(v, maxDigits = 2)               Short number text ("2", "6.5", "52.53"); non-finite -> "none".
//   linearScale([d0, d1], [r0, r1])     f(data) -> screen; f.invert(screen) -> data; f.domain; f.range.
//   niceTicks(lo, hi, count = 5)        Round tick values inside [lo, hi].
//   pathData([[x, y], ...], close)      SVG path "d" for screen points.
//   placeLabels(points, opts)           Collision-avoiding label centres. points: [{x, y, text}] in screen
//                                       units; opts: {width, height, radius, fontSize, obstacles:[rect],
//                                       left, top}. Returns [{x, y, rect}] (use text-anchor middle).
//   nearestIndex([[x, y], ...], x, y)   Index of the closest point, -1 if empty.
//   marker(kind, x, y, r, className)    SVG mark. kind: "dot" | "ring" | "cross" | "diamond" |
//                                       "square" | "triangle" | "star".
//   createPlot(parent, options)         options: {xDomain, yDomain, xTitle, yTitle, xBetter, yBetter
//                                       ("min"|"max"|null), label, ticks, margin, signal, draw(plot)}.
//     plot.element / plot.svg           Wrapper div and its <svg role="img">.
//     plot.layers {grid, under, lines, marks, labels}   SVG groups; all but grid are emptied before draw.
//     plot.x, plot.y                    Current linear scales.
//     plot.width, plot.height, plot.area {left, top, right, bottom}
//     plot.toScreen([dx, dy]) -> [sx, sy];  plot.toData([sx, sy]) -> [dx, dy]
//     plot.eventToData(event) -> [dx, dy]   From a pointer or mouse event.
//     plot.update(options)              Merge new options and redraw.
//     plot.redraw()                     Redraw now (also called on resize).
//     plot.describe(text)               Set the plot's text alternative.
//     plot.text(x, y, text, className, anchor) -> <text> (not yet attached)
//     plot.setHandles([{key, value:[dx, dy], label, pressed}])  Keyed HTML <button>s (44px) over data
//                                       points, in plot.handles. Existing buttons keep focus.
//     plot.handles                      The handle layer element.
//   nearestHandle(container, event)     The [data-key] button whose centre is closest to the pointer.
//   rovingSelect(container, {signal, onSelect(key), initial}) -> {key, select(key, {focus, silent}), refresh()}
//                                       One tab stop; arrows / Home / End move between [data-key] buttons
//                                       (Shift+arrows are left for draggable); click or tap selects.
//   draggable(target, {plot, signal, pick(event), keys, step})
//                                       Pointer drag with capture plus keyboard. pick(event) returns
//                                       {get() -> [dx, dy], set([dx, dy]), element?, done?()} or null.
//                                       keys: "arrows" | "shift" (Shift+arrows) | "none". step: [sx, sy].
//   createReadout(parent, {signal, delay}) -> {element, set(content, spoken), announce(text)}
//                                       Visible text plus a debounced polite live region. content is a
//                                       string, Node or array; spoken is what to announce (omit = silent).
//   prefersReducedMotion()
//   tween({from, to, duration, signal, step(value), done()}) -> cancel()   Numbers or number arrays.
//   useStylesheet(url)                  Add <link rel="stylesheet"> once.
//   define(name, ElementClass)          customElements.define, only once.
//   PlotElement                         Base class. Light DOM. Subclass implements setup(signal), which
//                                       builds the widget on each connect; `signal` aborts on disconnect.
//                                       this.onScreen, override visibilityChanged(onScreen).
//                                       this.defaultLabel names the group (attribute `label` wins).

const SVG_NS = "http://www.w3.org/2000/svg";

export function setAttrs(el, attrs = {}) {
  for (const [name, value] of Object.entries(attrs ?? {})) {
    if (value === null || value === undefined || value === false) el.removeAttribute(name);
    else el.setAttribute(name, value === true ? "" : String(value));
  }
  return el;
}

function build(el, attrs, children) {
  setAttrs(el, attrs);
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export const h = (tag, attrs, ...children) => build(document.createElement(tag), attrs, children);
export const s = (tag, attrs, ...children) => build(document.createElementNS(SVG_NS, tag), attrs, children);

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const snap = (v, step) => Number((Math.round(v / step) * step).toFixed(10));
export const fmt = (v, maxDigits = 2) => (Number.isFinite(v) ? String(Number(v.toFixed(maxDigits))) : "none");

export function linearScale(domain, range) {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const f = (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);
  f.invert = (p) => d0 + ((p - r0) / (r1 - r0 || 1)) * (d1 - d0);
  f.domain = domain;
  f.range = range;
  return f;
}

export function niceTicks(lo, hi, count = 5) {
  const span = hi - lo;
  if (!(span > 0)) return [lo];
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].find((m) => m * mag >= raw - 1e-12) * mag;
  const out = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + 1e-9; k++) out.push(Number((k * step).toFixed(10)));
  return out;
}

export const pathData = (points, close = false) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${fmt(x)} ${fmt(y)}`).join("") + (close ? "Z" : "");

const overlap = (a, b) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

export function placeLabels(points, { width, height, radius = 7, fontSize = 13, obstacles = [], left = 0, top = 0 } = {}) {
  const taken = [
    ...obstacles,
    ...points.map((p) => ({ x0: p.x - radius, y0: p.y - radius, x1: p.x + radius, y1: p.y + radius })),
  ];
  const directions = [[1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0]];
  return points.map((p) => {
    const w = String(p.text).length * fontSize * 0.62 + 2;
    const hgt = fontSize + 2;
    let best = null;
    for (const reach of [1, 1.8]) {
      for (const [dx, dy] of directions) {
        const diagonal = dx && dy ? 0.75 : 1;
        const x = p.x + dx * (radius * diagonal + w / 2 + 1) * reach;
        const y = p.y + dy * (radius * diagonal + hgt / 2 + 1) * reach;
        const rect = { x0: x - w / 2, y0: y - hgt / 2, x1: x + w / 2, y1: y + hgt / 2 };
        const outside = w * hgt - overlap(rect, { x0: left, y0: top, x1: width, y1: height });
        const cost = taken.reduce((sum, r) => sum + overlap(rect, r), outside * 4);
        if (!best || cost < best.cost - 1e-9) best = { x, y, rect, cost };
      }
      if (best.cost === 0) break;
    }
    taken.push(best.rect);
    return { x: best.x, y: best.y, rect: best.rect };
  });
}

export function nearestIndex(points, x, y) {
  let best = -1;
  let distance = Infinity;
  points.forEach(([px, py], i) => {
    const d = (px - x) ** 2 + (py - y) ** 2;
    if (d < distance) [best, distance] = [i, d];
  });
  return best;
}

export function marker(kind, x, y, r = 6, className = "") {
  const at = (pairs) => pathData(pairs.map(([a, b]) => [x + a * r, y + b * r]), true);
  const cls = `pk-mark m-${kind} ${className}`.trim();
  if (kind === "dot" || kind === "ring") return s("circle", { cx: fmt(x), cy: fmt(y), r, class: cls });
  const d = {
    cross: () => `M${x - r} ${y - r}L${x + r} ${y + r}M${x - r} ${y + r}L${x + r} ${y - r}`,
    diamond: () => at([[0, -1.3], [1.3, 0], [0, 1.3], [-1.3, 0]]),
    square: () => at([[-0.95, -0.95], [0.95, -0.95], [0.95, 0.95], [-0.95, 0.95]]),
    triangle: () => at([[0, -1.3], [1.2, 0.85], [-1.2, 0.85]]),
    star: () =>
      at(Array.from({ length: 10 }, (_, i) => {
        const reach = i % 2 ? 0.6 : 1.5;
        return [Math.sin((i * Math.PI) / 5) * reach, -Math.cos((i * Math.PI) / 5) * reach];
      })),
  }[kind];
  return s("path", { d: d(), class: cls });
}

const BASE_CSS = `
.pk-host{display:block;container:pk / inline-size;color:var(--text,CanvasText);font-family:var(--font-body,system-ui,sans-serif)}
.pk-plot{position:relative;inline-size:100%;max-inline-size:40rem;margin-inline:auto;aspect-ratio:1/1;font-variant-numeric:tabular-nums}
@container pk (inline-size >= 30rem){.pk-plot{aspect-ratio:6/5}}
.pk-plot>svg{position:absolute;inset:0;display:block;inline-size:100%;block-size:100%;overflow:visible}
.pk-handles{position:absolute;inset:0;pointer-events:none}
.pk-handle{position:absolute;inline-size:44px;block-size:44px;min-inline-size:0;min-block-size:0;margin:-22px 0 0 -22px;padding:0;border:0;border-radius:50%;background:transparent;pointer-events:auto;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.pk-handle:focus-visible{outline:2px solid var(--focus,Highlight);outline-offset:-8px}
.pk-handle.pk-dragging{cursor:grabbing}
.pk-plot text{font-size:13px;fill:var(--text,CanvasText)}
.pk-plot .pk-tick{fill:var(--text-muted,GrayText);font-size:12px}
.pk-plot .pk-title{fill:var(--text-muted,GrayText)}
.pk-plot .pk-label{font-weight:600;paint-order:stroke;stroke:var(--surface,Canvas);stroke-width:3px;stroke-linejoin:round}
.pk-grid{stroke:var(--border,#8884);stroke-width:1;fill:none;opacity:.55}
.pk-axis{stroke:var(--text-muted,GrayText);stroke-width:1;fill:none}
.pk-mark{fill:var(--text,CanvasText);stroke:var(--surface,Canvas);stroke-width:1.5}
.pk-plot .m-ring{fill:var(--surface,Canvas);stroke:var(--text,CanvasText);stroke-width:2}
.pk-plot .m-cross{fill:none;stroke:var(--text,CanvasText);stroke-width:2.5;stroke-linecap:round}
.pk-hidden{position:absolute!important;clip-path:inset(50%)!important;overflow:hidden!important;inline-size:1px!important;block-size:1px!important;margin:-1px!important;white-space:nowrap!important}
@media (forced-colors:active){
.pk-grid{stroke:GrayText}.pk-axis{stroke:CanvasText}
.pk-plot text,.pk-plot .pk-tick,.pk-plot .pk-title{fill:CanvasText}
.pk-plot .pk-label{stroke:Canvas}
.pk-plot .pk-mark{fill:CanvasText;stroke:Canvas}
.pk-plot .m-ring{fill:Canvas;stroke:CanvasText}
.pk-plot .m-cross{fill:none;stroke:CanvasText}
.pk-handle:focus-visible{outline-color:Highlight}
}`;

let baseStyled = false;
function injectBase() {
  if (baseStyled) return;
  baseStyled = true;
  // Prepended, so that any page or widget stylesheet can override it.
  document.head.prepend(h("style", { "data-plot-kit": true }, BASE_CSS));
}

export function useStylesheet(url) {
  injectBase();
  const href = String(url);
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === href)) return;
  document.head.append(h("link", { rel: "stylesheet", href }));
}

export function createPlot(parent, options) {
  injectBase();
  let opts = { xDomain: [0, 1], yDomain: [0, 1], ticks: 5, ...options };
  const layers = {};
  const svg = s("svg", { role: "img", focusable: "false", "aria-label": opts.label ?? "Plot" });
  for (const name of ["grid", "under", "lines", "marks", "labels"]) svg.append((layers[name] = s("g", { class: `pk-${name}-layer` })));
  const handles = h("div", { class: "pk-handles" });
  const element = h("div", { class: "pk-plot" }, svg, handles);
  parent.append(element);
  let handleItems = [];

  const plot = {
    element, svg, layers, handles, width: 0, height: 0, x: null, y: null, area: null,
    toScreen: ([dx, dy]) => [plot.x(dx), plot.y(dy)],
    toData: ([sx, sy]) => [plot.x.invert(sx), plot.y.invert(sy)],
    eventToData(event) {
      const box = svg.getBoundingClientRect();
      return plot.toData([event.clientX - box.left, event.clientY - box.top]);
    },
    text: (x, y, text, className = "", anchor = "middle") =>
      s("text", { x: fmt(x), y: fmt(y), class: className, "text-anchor": anchor, "dominant-baseline": "central" }, text),
    describe: (text) => svg.setAttribute("aria-label", text),
    update(next) {
      opts = { ...opts, ...next };
      plot.redraw();
    },
    setHandles(items) {
      handleItems = items;
      const old = new Map([...handles.children].map((b) => [b.dataset.key, b]));
      for (const item of items) {
        const key = String(item.key);
        let button = old.get(key);
        old.delete(key);
        if (!button) handles.append((button = h("button", { type: "button", class: "pk-handle", "data-key": key, tabindex: -1 })));
        setAttrs(button, {
          "aria-label": item.label,
          "aria-pressed": item.pressed === undefined ? null : String(item.pressed),
        });
      }
      for (const button of old.values()) button.remove();
      placeHandles();
    },
    redraw,
  };

  function placeHandles() {
    if (!plot.x) return;
    const byKey = new Map([...handles.children].map((b) => [b.dataset.key, b]));
    for (const item of handleItems) {
      const [sx, sy] = plot.toScreen(item.value);
      const style = byKey.get(String(item.key)).style;
      style.left = `${sx}px`;
      style.top = `${sy}px`;
    }
  }

  function axes() {
    const { area } = plot;
    const grid = [];
    for (const t of niceTicks(...opts.xDomain, opts.ticks)) {
      const x = plot.x(t);
      grid.push(s("line", { class: "pk-grid", x1: x, x2: x, y1: area.top, y2: area.bottom }));
      grid.push(plot.text(x, area.bottom + 11, fmt(t), "pk-tick"));
    }
    for (const t of niceTicks(...opts.yDomain, opts.ticks)) {
      const y = plot.y(t);
      grid.push(s("line", { class: "pk-grid", x1: area.left, x2: area.right, y1: y, y2: y }));
      grid.push(plot.text(area.left - 6, y, fmt(t), "pk-tick", "end"));
    }
    grid.push(s("path", { class: "pk-axis", d: pathData([[area.left, area.top], [area.left, area.bottom], [area.right, area.bottom]]) }));
    // Axis titles carry an arrow and the word "better" toward the preferred end.
    const xArrow = opts.xBetter === "max" ? "  ·  better →" : opts.xBetter === "min" ? "  ·  ← better" : "";
    const yArrow = opts.yBetter === "max" ? "  ·  better →" : opts.yBetter === "min" ? "  ·  ← better" : "";
    if (opts.xTitle) grid.push(plot.text((area.left + area.right) / 2, plot.height - 9, opts.xTitle + xArrow, "pk-title"));
    if (opts.yTitle) {
      const cy = (area.top + area.bottom) / 2;
      const title = plot.text(10, cy, opts.yTitle + yArrow, "pk-title");
      title.setAttribute("transform", `rotate(-90 10 ${fmt(cy)})`);
      grid.push(title);
    }
    layers.grid.replaceChildren(...grid);
  }

  function redraw() {
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!width || !height) return;
    plot.width = width;
    plot.height = height;
    const m = { top: 14, right: 16, bottom: 46, left: 48, ...opts.margin };
    plot.area = { left: m.left, top: m.top, right: width - m.right, bottom: height - m.bottom };
    plot.x = linearScale(opts.xDomain, [plot.area.left, plot.area.right]);
    plot.y = linearScale(opts.yDomain, [plot.area.bottom, plot.area.top]);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    axes();
    for (const name of ["under", "lines", "marks", "labels"]) layers[name].replaceChildren();
    opts.draw?.(plot);
    placeHandles();
  }

  const resize = new ResizeObserver(() => {
    if (element.clientWidth !== plot.width || element.clientHeight !== plot.height) redraw();
  });
  resize.observe(element);
  opts.signal?.addEventListener("abort", () => resize.disconnect(), { once: true });
  // Let the caller finish wiring (it usually needs the returned plot) before the first draw.
  queueMicrotask(() => !opts.signal?.aborted && !plot.width && redraw());
  return plot;
}

export function nearestHandle(container, event) {
  const buttons = [...container.querySelectorAll("[data-key]")];
  const centres = buttons.map((b) => {
    const r = b.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  return buttons[nearestIndex(centres, event.clientX, event.clientY)] ?? null;
}

export function rovingSelect(container, { signal, onSelect, initial } = {}) {
  const buttons = () => [...container.querySelectorAll("[data-key]")];
  const api = {
    key: initial === undefined ? null : String(initial),
    refresh() {
      const all = buttons();
      const current = all.find((b) => b.dataset.key === api.key) ?? all[0];
      for (const b of all) b.tabIndex = b === current ? 0 : -1;
    },
    select(key, { focus = false, silent = false } = {}) {
      api.key = String(key);
      if (!silent) onSelect?.(api.key);
      api.refresh();
      if (focus) buttons().find((b) => b.dataset.key === api.key)?.focus();
    },
  };
  container.addEventListener("click", (event) => {
    const own = event.target.closest("[data-key]");
    if (!own) return;
    // A keyboard "click" has no position; a pointer click goes to the closest point.
    const target = event.detail === 0 ? own : nearestHandle(container, event);
    api.select(target.dataset.key, { focus: true });
  }, { signal });
  container.addEventListener("keydown", (event) => {
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    const all = buttons();
    const at = all.indexOf(event.target.closest("[data-key]"));
    if (at < 0) return;
    const next = {
      ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: all.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    api.select(all[(next + all.length) % all.length].dataset.key, { focus: true });
  }, { signal });
  api.refresh();
  return api;
}

export function draggable(target, { plot, signal, pick, keys = "arrows", step = [0.1, 0.1] }) {
  let drag = null;
  const limit = ([x, y]) => [
    clamp(snap(x, step[0]), ...[...plot.x.domain].sort((a, b) => a - b)),
    clamp(snap(y, step[1]), ...[...plot.y.domain].sort((a, b) => a - b)),
  ];
  target.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || drag) return;
    const item = pick(event);
    if (!item) return;
    const element = item.element ?? event.target;
    element.setPointerCapture?.(event.pointerId);
    drag = { item, element, id: event.pointerId, from: [event.clientX, event.clientY], value: item.get(), moved: false };
  }, { signal });
  target.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.from[0];
    const dy = event.clientY - drag.from[1];
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    drag.element.classList.add("pk-dragging");
    const [sx, sy] = plot.toScreen(drag.value);
    drag.item.set(limit(plot.toData([sx + dx, sy + dy])));
  }, { signal });
  const end = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    drag.element.classList.remove("pk-dragging");
    if (drag.moved) drag.item.done?.();
    drag = null;
  };
  target.addEventListener("pointerup", end, { signal });
  target.addEventListener("pointercancel", end, { signal });
  target.addEventListener("lostpointercapture", end, { signal });
  if (keys === "none") return;
  target.addEventListener("keydown", (event) => {
    if ((keys === "shift") !== event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    if (!move) return;
    const item = pick(event);
    if (!item) return;
    event.preventDefault();
    const [x, y] = item.get();
    item.set(limit([x + move[0] * step[0], y + move[1] * step[1]]));
    item.done?.();
  }, { signal });
}

export function createReadout(parent, { signal, delay = 350 } = {}) {
  injectBase();
  const element = h("div", { class: "pk-readout" });
  const live = h("div", { class: "pk-hidden", "aria-live": "polite", "aria-atomic": "true" });
  parent.append(element, live);
  let timer = 0;
  signal?.addEventListener("abort", () => clearTimeout(timer), { once: true });
  const announce = (text) => {
    clearTimeout(timer);
    timer = setTimeout(() => (live.textContent = text), delay);
  };
  return {
    element,
    announce,
    set(content, spoken) {
      element.replaceChildren(...[content].flat());
      if (spoken) announce(spoken);
    },
  };
}

export const prefersReducedMotion = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;

export function tween({ from, to, duration = 300, signal, step, done }) {
  const mix = (t) => (Array.isArray(to) ? to.map((v, i) => from[i] + (v - from[i]) * t) : from + (to - from) * t);
  if (signal?.aborted) return () => {};
  if (prefersReducedMotion() || duration <= 0) {
    step(to);
    done?.();
    return () => {};
  }
  let frame = 0;
  let start = null;
  const cancel = () => {
    cancelAnimationFrame(frame);
    signal?.removeEventListener("abort", cancel);
  };
  const tick = (now) => {
    start ??= now;
    const t = clamp((now - start) / duration, 0, 1);
    step(mix(t * t * (3 - 2 * t)));
    if (t < 1) frame = requestAnimationFrame(tick);
    else {
      cancel();
      done?.();
    }
  };
  signal?.addEventListener("abort", cancel, { once: true });
  frame = requestAnimationFrame(tick);
  return cancel;
}

export function define(name, ElementClass) {
  if (!customElements.get(name)) customElements.define(name, ElementClass);
}

export class PlotElement extends (globalThis.HTMLElement ?? class {}) {
  #abort = null;
  onScreen = true;
  defaultLabel = "Interactive plot";

  connectedCallback() {
    if (this.#abort) return;
    this.#abort = new AbortController();
    const { signal } = this.#abort;
    injectBase();
    this.classList.add("pk-host");
    this.setAttribute("role", "group");
    this.setAttribute("aria-label", this.getAttribute("label") ?? this.defaultLabel);
    this.replaceChildren();
    this.setup(signal);
    const watch = new IntersectionObserver((entries) => {
      const visible = entries.at(-1).isIntersecting;
      if (visible === this.onScreen) return;
      this.onScreen = visible;
      this.visibilityChanged(visible);
    });
    watch.observe(this);
    signal.addEventListener("abort", () => watch.disconnect(), { once: true });
  }

  disconnectedCallback() {
    this.#abort?.abort();
    this.#abort = null;
  }

  setup() {}
  visibilityChanged() {}
}

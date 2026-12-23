# Modern Web Guidance digest: static interactive math explainers
What: Google Chrome's task-specific best-practice guides for HTML/CSS/client JS, written for coding agents.
Source: https://github.com/GoogleChrome/modern-web-guidance (Apache-2.0)
Skill version string: `2026_12_03-43a3eefc`
Digest date: 2026-12-23
Scope: static, no-build, vanilla HTML/CSS/JS long-form article + interactive SVG widgets + embedded video.
Fresh search: `npx -y modern-web-guidance@latest search "<query>" --skill-version 2026_12_03-43a3eefc`
Fetch a guide: `npx -y modern-web-guidance@latest retrieve "<id>"` (ids are in [brackets] below; comma-separate several)
Status labels and dates below are what the guides state; nothing was independently verified.
"Note:" lines are digest editorial (guide conflicts, gaps, adaptation hints), not guide text.

## Support policy (SKILL.md)
- Baseline **Widely** available: use with no fallback.
- Anything else (**Newly**, **Limited**): you MUST follow the guide's fallback, unless the user sets a different browser policy.
- "Progressive enhancement" counts as the fallback only where the guide says so.
- A project may record a policy in CLAUDE.md/AGENTS.md (e.g. "allow Newly if feature-detected with graceful degradation").

---

## 1. Document skeleton & head

**Rule:** doctype, `lang`, viewport, unique front-loaded title, `color-scheme` meta followed at once by a tiny blocking theme script. [html] [accessibility] [dark-mode] [dark-mode-toggle] [respect-os-text-scale]

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <script>
  document.querySelector('meta[name="color-scheme"]').content = localStorage.getItem("color-scheme") ?? "light dark";
  </script>
  <meta name="text-scale" content="scale">
  <title>Page Topic | Site Name</title>
  <link rel="stylesheet" href="styles.css">
  <script type="module" src="app.js"></script>
</head>
```
- Theme script: NOT `type=module`, NOT `defer`, immediately after the meta. Wrap in `try/catch` if blocked storage matters (still apply the theme). The `<meta name="color-scheme">` is MANDATORY.
- `text-scale` is **Limited** (Chrome/Edge 146); unsupported browsers degrade to default size, no fallback code. With it, do NOT set `font-size` on `html`/`:root` and do not also use `env(preferred-text-scale)`.
- Never disable zoom. `type="module"` is deferred by default. No CSS `@import`.
- Edge-to-edge only: add `viewport-fit=cover` and pad fixed bars with `max(0.75rem, env(safe-area-inset-bottom, 0px))`. [form-factor-adaptation]
- Critical CSS may be inlined; fonts: `<link rel="preload" href="x.woff2" as="font" type="font/woff2" crossorigin>` (crossorigin even same-origin), do not preload all. [performance]

## 2. Semantics & landmarks

**Rule:** one `<main>`, one `<h1>`, no skipped heading levels, native elements before ARIA. [html] [accessibility]

```html
<header>
  <a href="#content" class="skip-link visually-hidden">Skip to content</a>
  <nav aria-label="Primary">…</nav>
</header>
<main>
  <h1 id="content" tabindex="-1">Title</h1>
  <section id="intro" tabindex="-1"><h2>Intro</h2></section>
</main>
<footer>…</footer>
```
- Multiple `<nav>`: give each a distinct `aria-label` (without the word "navigation").
- Do not label every `<section>` (makes it a `region` landmark; last resort).
- `list-style: none`/flex/grid on `ul`/`ol` outside `<nav>` removes list semantics in Safari: add `role="list"` there.
- `<button type="button">` for actions, `<a href>` for navigation.
- Figures: `<figure>` + `<figcaption>`; code is `<pre><code>`; a scrollable `<pre>` needs `tabindex="0" role="region"` + name.
- Tables: `<caption>`, `<th scope="col|row">`, never for layout.

## 3. Accessibility

### Keyboard and focus
**Rule:** DOM order = tab order; `:focus-visible` outline always visible; no positive `tabindex`; no `order`/`*-reverse` on interactive content. [accessibility] [natural-interactions]
```css
:where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
  outline: 2px solid CanvasText;
  outline-offset: 3px;
}
```
- Ring contrast >= 3:1; if you set your own page background pick a matching ring color (`currentColor` can fail on buttons).
- Custom button-like element: Enter on `keydown`, Space on `keyup` (preventDefault Space on keydown). Never add key handlers to native buttons/links.
- Targets >= 24x24 CSS px; 44x44 on `@media (pointer: coarse)`. Use `min-inline-size`/`min-block-size`.
- When hiding or removing the focused element, move focus somewhere logical. Sticky bars must not cover focus: set `scroll-padding-top` (WCAG 2.4.11).
- `inert` for custom overlays; never `aria-hidden="true"` on anything focusable or its ancestor.
- Hover-revealed controls must also appear on `:focus-within` and be visible under `@media (hover: none)`.

### Visually hidden
```css
.visually-hidden:where(:not(:focus-within, :active)) {
  position: absolute !important;
  clip-path: inset(50%) !important;
  overflow: hidden !important;
  width: 1px !important;
  height: 1px !important;
  margin: -1px !important;
  padding: 0 !important;
  border: 0 !important;
  white-space: nowrap !important;
}
```

### Live regions (plot readouts)
**Rule:** one page-wide `polite` region present at load; debounce fast updates; `assertive` only for critical events; no "Loading…" noise. [accessibility] [drag]
```html
<div class="visually-hidden" aria-live="polite"></div>
```
- Announce meaning, not raw coordinates, where possible; clear after about a second.
- If a slider has `aria-valuetext` and a visible `<output for>`, put `aria-hidden="true"` on the output to avoid double announcements. [rating]

### SVG and custom widgets
**Rule:** informative SVG gets `role="img"` + `<title>` or `aria-label`; decorative gets `aria-hidden="true"`; charts need a text alternative (figcaption / `aria-describedby`) and preferably a data table. [accessibility] [html]
```html
<svg role="img" viewBox="0 0 24 24"><title>Home</title><path d="…"/></svg>
<svg aria-hidden="true" viewBox="0 0 24 24"><path d="…"/></svg>
```
- Note: the guides do not cover SVG with focusable children. `role="img"` is for images; put interactive controls (handle buttons, sliders) where their semantics survive, e.g. HTML controls beside the SVG, and verify in the accessibility tree.
- ARIA roles must come with their real keyboard behavior. Do not convey state by color alone (use shape, dash pattern, label).
- A control's accessible name must contain its visible text; no `title` or `placeholder` as names.

### Draggable points
**Rule:** pointer capture + arrow keys on a real button-role handle + a non-drag single-pointer alternative + announce moves. [drag]
```css
.drag-handle { cursor: grab; touch-action: none; -webkit-user-select: none; user-select: none; }
.drag-handle.dragging { cursor: grabbing; }
```
```js
handle.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  const rect = draggable.getBoundingClientRect();
  offsetX = event.clientX - rect.left;
  offsetY = event.clientY - rect.top;
  handle.setPointerCapture(event.pointerId);
});
handle.addEventListener('pointermove', (event) => {
  if (!handle.hasPointerCapture(event.pointerId)) return;
  handle.classList.add('dragging');
  moveTo(event.clientX - offsetX, event.clientY - offsetY);
});
handle.addEventListener('lostpointercapture', () => handle.classList.remove('dragging'));
```
- `moveTo` clamps to bounds; keyboard uses the same function, calls `preventDefault()` on arrows (15px step as a starting point).
- If the handle may be re-rendered mid-drag, use document-level `pointermove/up/cancel` instead (do not rebuild the SVG node being dragged).
- `user-select` unprefixed is Limited (no Safari): keep `-webkit-user-select` first.
- Without JS: keep content visible; do not show a dead handle.
- Note: the guide is for floating HTML panels; for SVG points convert client to viewBox coordinates yourself. It puts `touch-action: none` on the handle only; [accessibility] warns against `none` for gestures (use `pan-y`/`pan-x`, reserve `none` for drawing surfaces). So: `none` on the small handle, never on the whole plot.

### Reduced motion, forced colors, contrast, text
- Reduced motion: per rule, never a global `animation-duration: .01ms`; see section 10. [motion]
- Contrast: 4.5:1 text; 3:1 large text (>=24px, or >=18.66px bold), icons, control boundaries, focus indicators. [color]
- Forced colors: `box-shadow`, `text-shadow`, gradients vanish: convey borders/state with `border`/`outline`, using system colors under `@media (forced-colors: active)`. `forced-color-adjust: none` only where color is the information (then set both text and background). [color]
- `@media (prefers-contrast: more)` only to reinforce deliberately subtle accents.
- Text must reflow at 320px, resize to 200%, tolerate spacing overrides (line-height 1.5, paragraph 2em, letter .12em, word .16em): no fixed heights on text boxes. [typography]

## 4. CSS architecture

**Rule:** declare layer order; low specificity with `:where()`; no `*` resets; native nesting; logical properties; no inline literal values. [css]
```css
@layer reset, base, theme, components, utilities;
```
- Tokens on `:root`; one tier is enough for small projects.
- Exclude with `:not()` instead of override (`button:hover:not(:disabled)`).
- `:has()` for parent state (no nested `:has()`, no pseudo-elements inside).
- Use `:is()/:where()` (forgiving) to combine a native pseudo-class with a polyfill class; never comma-list vendor pseudo-elements.
- Logical properties where RTL flipping is wanted; physical where not (e.g. plot axes).

### @scope
**Rule:** use when proximity should beat specificity, or to stop at a subtree. [css]
```css
@scope (.card) to (.content) { /* inside .card but not inside .content */ }
```
Note: the digested guides state no Baseline status or fallback for `@scope`, nesting, `@layer` or `:has()`; retrieve before relying on `@scope` for anything essential.

### @property
**Rule:** register only values that must interpolate or must not inherit; do NOT register color design tokens. [tabs] [icons] [component-specific-light-dark-theme]
```css
@property --fade-start { syntax: "<length>"; inherits: false; initial-value: 0px; }
```
- Registered properties: **Newly** (2024-07-09). Unregistered custom properties do not animate.
- A `<color>`-registered inherited token freezes one side of `light-dark()`.

### Dynamic data
**Rule:** JS passes raw values as custom properties (`el.style.setProperty('--x', v)`), CSS does the styling; no inline static styles, no `onclick` attributes. [html]

### Container style queries
**Newly** (2026-05-19), not for core features; fallback `:where([data-density="compact"]) .card`. [design-token-reactivity]

## 5. Color & theming

### Tokens with light-dark()
**Rule:** `color-scheme: light dark` on `:root` (not body); pairs via `light-dark()`; keep raw values in separate properties. [dark-mode]
```css
:root {
  --color-brand-light: oklch(45% 0.23 270);
  --color-brand-dark: oklch(85% 0.15 210);
  --color-brand: light-dark(var(--color-brand-light), var(--color-brand-dark));
  color-scheme: light dark;
}
```
- `color-scheme`: **Widely** (2022-02-03). `light-dark()` colors: **Widely** (2024-05-13): no fallback needed by policy. For older targets the guide gives: plain value, override in `@media (prefers-color-scheme: dark)`.
- `light-dark()` resolves at computed-value time: any element that sets its own `color-scheme` must re-declare inherited color properties (`color`, `fill`, `stroke`, `accent-color`, `caret-color`) and must have a background.
```css
pre, code { color-scheme: dark; background: var(--surface-color);
  color: var(--text-color); accent-color: var(--accent-color); }
```
- `light-dark()` for images is **Newly** (2026-09-14), needs an `image-set()` switch fallback: [dark-mode].

### Tri-state toggle, persistence, no flash
**Rule:** system = no stored value; override stored as `"light"`/`"dark"`; reflected into the meta; CSS maps meta back to `color-scheme`. [dark-mode-toggle]
```css
:root {
  color-scheme: light dark;
  &:has(> head > meta[name="color-scheme"][content="dark"]) { color-scheme: dark; }
  &:has(> head > meta[name="color-scheme"][content="light"]) { color-scheme: light; }
}
```
- Without this mapping, updating the meta is a no-op (author CSS wins). Never hardcode light/dark as the root default.
- Head script: section 1. Removing the override = `localStorage.removeItem`. Sync tabs via the `storage` event.
- Do NOT delete the stored value just because the OS later matches it. Any JS reading `matchMedia("(prefers-color-scheme: dark)")` must handle `change`.
- Header (two-state) toggle: target = opposite of what is *rendered*; if target equals system preference, remove storage, else store it.
- Three-state (settings surface): System/Light/Dark, show what System currently resolves to.
- Toggle markup: include both icon + hidden action text ("Switch to dark theme"), hide the inactive one with CSS `:has()`/media query. No JS needed to stay current.
- Note: the guide says most sites need no persistent header toggle; prefer system default, add one only if asked or it suits the audience.

### Browser UI
**Rule:** tint native UI rather than rebuilding it. [dark-mode] [browser-ui-theming]
```css
html { accent-color: light-dark(var(--color-accent-light), var(--color-accent-dark)); }
:root { scrollbar-color: var(--color-scrollbar-thumb) var(--color-scrollbar-track); }
```
- `accent-color`: **Limited** (Safari 26.2), pure progressive enhancement. Test checkbox marks in Safari.
- `scrollbar-color`: **Newly** (2025-12-12), enhancement; never transition it; avoid `scrollbar-width: thin`.
- Never `user-select: none` on content text.
- Note: `theme-color` meta is not mentioned in any guide (grep of all guides).

### Generating tints / contrast
**Rule:** prefer predefined tokens; else `color-mix(in oklab, var(--c), white 30%)`. [color]
- Do NOT only change the lightness channel of oklch/oklab (no browser gamut mapping). Never `color-mix(in oklch, …)` with neutrals (Chromium bug gives pink tint). Lightness tweaks <= 30% when combined with mixing.
- Note: oklch literals for tokens are fine per [dark-mode]; the warnings apply to *derived* colors.
- `contrast-color(var(--bg))` (**Newly**, 2026-04-10): foreground only; declare a static `color` first and wrap in `@supports`. [contrast-color]

## 6. Typography & text layout

**Rule:** rem sizes, unitless line-height, measure capped, left/start aligned. [typography]
```css
body { line-height: 1.5; text-align: start; overflow-wrap: break-word; }
article { max-width: 60ch; }
:where(a, code) { overflow-wrap: anywhere; }
h1, h2, h3, h4, h5, h6 { text-wrap: balance; }
p, li, blockquote { text-wrap: pretty; }
```
- `balance`: **Widely** (2024-05-13); only short blocks (about 6 lines Chromium, 10 Firefox); avoid on boxed elements; never on `*`.
- `pretty`: **Limited** (no Firefox); harmless if ignored.
- No `px` font sizes; no justify without `hyphens: auto`.
- Fluid type: `font-size: clamp(2rem, 1rem + 5vw, 4rem);` min/max font-relative, max <= 2.5 x min, never bare `vw`.
- `text-fit` (poster headings): Limited, needs JS fallback; skip unless wanted [equal-width-text-lines].

## 7. Layout & responsiveness

**Rule:** flex for 1D, grid for 2D, container queries for components, media queries for page layout and user preferences. [css-layout] [size-aware-styling]
```css
.card-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 1rem; }
.media { aspect-ratio: 16 / 9; inline-size: 100%; block-size: auto; }
img, video { max-inline-size: 100%; block-size: auto; }
```
- Flex/grid items with long content need `min-inline-size: 0`.
- `dvh`/`svh` not `vh`; never `100vw` for full width; never `overflow-x: hidden` on html/body.
- Plots that need 2D may scroll in their own `tabindex="0" role="region" aria-label` wrapper.
- `svg`/`canvas`/`iframe` are inline by default: set `display: block`.
- Subgrid: **Widely** (2023-09-15). `flex-wrap: balance`: Limited (enhancement after `wrap`). Masonry/grid lanes: Limited.

### Container queries and fluid scaling
**Widely** (2023-02-14). [css-layout] [fluid-scaling]
```css
.wrap { container: card / inline-size; }
@container card (inline-size > 400px) { .content { display: flex; gap: 2rem; } }
.title { font-size: clamp(1rem, 4cqi, 2rem); }
```
- A container query cannot style the container itself; `inline-size` containers cannot be queried on height; `size` containment needs a definite block-size.

### Responsive tables and cards [responsive-table] [card]
- Wrap: `<div tabindex="0" role="region" aria-labelledby="cap" class="table-wrapper">` with `overflow:auto; max-inline-size:100%; container-type:inline-size`. Sticky `thead` (`inset-block-start:0; z-index:1`) and `tbody th` (`inset-inline-start:0`, opaque background). Narrow: `@container (width < 600px)` makes parts `display:block`, hides `thead`, labels cells via `td::before { content: var(--label-2) ": "; }`.
- Cards: `<article>`, regions as direct children (media, header, content, footer). Whole-card link: `a.card-link::after { content:""; position:absolute; inset:0 }`, other controls `z-index:1`, focus ring on the card via `:has()`.

### Scroll boxes
`overflow: auto; overscroll-behavior: contain; scrollbar-gutter: stable` (gutter **Newly**, 2024-12-11; overscroll-behavior Limited, enhancement). [css-layout] [dialog]

### Frame
Persistent bars under 12% of viewport height, one row; no load-time modals; reserve space so content never jumps. [content-first-noise-reduction]

## 8. Navigation

### Table of contents + scrollspy
**Rule:** fragment links; CSS `scroll-target-group` where supported, IntersectionObserver otherwise; always mirror with `aria-current`. **Limited** (Chrome/Edge 140): fallback REQUIRED. [scrollspy]
```css
nav.toc { scroll-target-group: auto; }
nav.toc a:is(:target-current, .target-current) { font-weight: bold; }
```
```js
const links = document.querySelectorAll('nav.toc a');
if (CSS.supports('scroll-target-group: auto')) {
  const sync = () => {
    const current = document.querySelector('nav.toc a:target-current');
    links.forEach(a => a.setAttribute('aria-current', a === current ? 'true' : 'false'));
  };
  sync();
  document.addEventListener('scrollend', sync);
} else {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(a => {
        const on = a.getAttribute('href') === `#${entry.target.id}`;
        a.classList.toggle('target-current', on);
        a.setAttribute('aria-current', on);
      });
    });
  }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });
  document.querySelectorAll('main section').forEach(s => observer.observe(s));
}
```
- Note: the two branches are the guide's two scripts merged, with a `.toc` selector added. Put `:is()` around both; a comma list would invalidate the rule.
- Each target has `id` + `tabindex="-1"`. Indicator must not be color only.
- `scrollend` is **Newly** (2025-12-12); fallback is a debounced `scroll`. [defer-work-until-scroll-ends]

### Scroll progress
Scroll-driven animations: **Newly** (2026-10-27; Chrome 115, Firefox 159, Safari 26): fallback typically required; purely decorative effects may skip it. No scroll-timeline polyfill. `animation-timeline` goes AFTER the `animation` shorthand. [scroll-progress-indicator]
```css
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: scroll()) {
    @keyframes grow-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    #progress {
      position: fixed; left: 0; top: 0; width: 100%; height: 0.25em;
      background: var(--accent); transform-origin: 0 50%;
      animation: grow-progress auto linear;
      animation-timeline: scroll();
    }
  }
}
```
```js
if (!CSS.supports('animation-timeline', 'scroll()')) {
  const progress = document.querySelector('#progress');
  window.addEventListener('scroll', () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${window.scrollY / scrollable})`;
  });
}
```
Note: guide example uses `height: 1em; background: red`; trimmed values above. Under its CSS, supported browsers with reduced motion get an unstyled empty div.

### Navbar [navbar]
- One `<nav>`; links stay in Tab order; NO `role="menu"`, no arrow keys. `aria-current="page"` (not color only).
- Collapsed is the default/no-JS state: `<button popovertarget="site-menu">Menu</button><ul id="site-menu" popover="auto">`. JS adds `.is-wide` when the row fits (compare `scrollWidth`/`clientWidth` in a ResizeObserver) and removes the `popover` *attribute* (not the property).
- Single in-page TOC can be simpler: a plain `<nav>` list or `<details>`.
- Popover **Newly** (2025-01-27): polyfill only if missing:
```js
if (!Object.hasOwn(HTMLElement.prototype, "popover")) import("@oddbird/popover-polyfill");
```

### Sticky header, scroll targets
```css
html { scroll-padding-top: 4rem; }  /* header height */
:target { scroll-margin-top: 4rem; }
```
- Hide-on-scroll-down uses `html { container-type: scroll-state }` + `@container scroll-state((scrolled: bottom) and (scrollable: top))`: **Limited** (Chrome/Edge 144); keep visible on `:focus-within`. [content-first-noise-reduction]
- Shrinking header: scroll-driven, `animation-range: 0px 150px`, `@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%))`; a shrinking in-flow header changes scroll length. [shrinking-header-on-scroll]
- `scroll-initial-target: nearest` (start at an item): Limited, fallback `scrollIntoView()`. [scroll-target-on-load]

## 9. Components

### Tabs [tabs]
**Rule:** buttons in `focusgroup="tablist"`, panels with initial state rendered in HTML; never for page navigation. `focusgroup` is **Limited** (Chrome/Edge 150): polyfill REQUIRED.
```html
<div class="tabs">
  <div focusgroup="tablist nomemory" aria-label="Views">
    <button type="button" id="a-tab" aria-selected="true" focusgroupstart>A</button>
    <button type="button" id="b-tab">B</button>
  </div>
  <div role="tabpanel" aria-labelledby="a-tab" tabindex="0">…</div>
  <div role="tabpanel" aria-labelledby="b-tab" hidden="until-found">…</div>
</div>
```
```js
if (!(Object.hasOwn(HTMLElement.prototype, 'focusGroup'))) {
  const { polyfill } = await import('@microsoft/focusgroup-polyfill');
  polyfill();
}
// on selection:
for (const tab of tabs) {
  tab.ariaSelected = tab === selected;
  tab.toggleAttribute('focusgroupstart', tab === selected);
}
```
- `focusgroup` only moves focus: your script selects, toggles `hidden`, moves `tabindex="0"`, and handles `beforematch`. No `aria-controls`. Selection follows focus unless panels are costly.
- Indicator is a pseudo-element `border-block-end` (not box-shadow/background), no size change. No padding/border on the panel itself; stack panels in one grid cell.
- `hidden="until-found"` Limited (no Safari); enhancement, no polyfill.
- Note: a no-build page needs a CDN/import map for the bare `@microsoft/...` specifier.

### Slider [slider]
**Rule:** labelled native `<input type="range">`, never a div slider; update `aria-valuetext` for formatted values.
```html
<label for="w">Weight</label> <input type="range" id="w" min="0" max="1" step="0.01" value="0.5">
```
```css
input[type="range"] { accent-color: var(--brand-color); }
```
- Keep native rendering unless track/thumb must be custom. Custom: `appearance:none`, separate `::-webkit-slider-*` and `::-moz-range-*` rules, restore `:focus-visible` outline, track 3:1; fill needs a JS-synced `--control-value` (`progress()` **Newly** 2026-09-01; typed `attr()` Limited, no Safari).
- Do not let broad `:user-valid` input styles hit range inputs. [browser-ui-theming]

### Glossary terms: tooltip / toggletip [tooltip]
**Rule:** information users may need goes in a click-openable toggletip or inline, not a hover-only hint.
```html
<button type="button" interestfor="g-pareto" popovertarget="g-pareto"
        popovertargetaction="show" aria-expanded="false">Pareto optimal</button>
<div id="g-pareto" popover="hint" role="tooltip">No objective can improve without another getting worse.</div>
```
```js
if (!("interestForElement" in HTMLButtonElement.prototype)) {
  await import("https://unpkg.com/interestfor@latest"); // prefer bundling/self-hosting
}
document.addEventListener('toggle', ({ target }) => {
  for (const t of document.querySelectorAll(`[interestfor="${CSS.escape(target.id)}"]`))
    t.setAttribute('aria-expanded', target.matches(':popover-open'));
}, true); // toggle does not bubble
// popover="hint" fallback (Safari): make toggletips "auto" before they open
const probe = document.createElement("div");
probe.popover = "hint";
if (probe.popover !== "hint") {
  document.addEventListener("beforetoggle", ({ target, newState }) => {
    const toggletip = target.getAttribute("popover") === "hint"
      && document.querySelector(`[popovertarget="${CSS.escape(target.id)}"]`);
    if (newState === "open" && toggletip) target.popover = "auto";
  }, true);
}
```
- Note: the `toggle` listener and static `role`/`aria-expanded` are a condensed version of the guide's described wiring script; the glossary wording is illustrative.
- Interest invokers: **Limited** (Chrome/Edge 149). `popover="hint"`: **Limited** (no Safari). Popover: Newly.
- Toggletip trigger: `aria-expanded`, hint right after it in DOM. A link trigger instead: `aria-describedby`, never `aria-expanded`. Never move focus on hover. Must be dismissible, hoverable, persistent (WCAG 1.4.13). No `title` tooltips.
- Polyfill styling: `:is(:interest-target, .interest-target)`.

**Positioning** (implicit anchor from popovertarget/interestfor):
```css
@supports (position-area: block-end) {
  [popover].anchored-overlay {
    inset: auto; margin: 0;
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
  }
}
```
- Never set `inset:auto; margin:0` outside the `@supports` (popover lands at 0,0). Unsupported = centered popover (acceptable) or polyfill `@oddbird/css-anchor-positioning` (needs explicit `anchor-name`, `anchor()` insets, no `@supports` wrapper).
- **Guide conflict:** [tooltip] [hovercard] [css-layout] say anchor positioning is **Limited** (Chrome/Edge 157, Safari 27, no Firefox); [navbar] says `anchor()` is **Newly** since 2026-01-13 (Chrome 125, Firefox 147, Safari 26). Keep the fallback.

### Hovercard [hovercard]
`<a href interestfor="id">` + `<div id popover="hint">`; supplemental preview only. Same polyfills and ARIA rules as tooltip.

### Accordion / details [accordion]
**Rule:** `<details>`; no headings or interactive content inside `<summary>`; no arrow-key handling; avoid exclusive `name` groups unless needed.
```html
<section class="accordion" aria-labelledby="faq-h">
  <h2 id="faq-h">Questions</h2>
  <details><summary>Why?</summary><p>…</p></details>
</section>
```
```css
details::details-content { interpolate-size: allow-keywords; overflow: clip; contain: layout; }
details:not([open])::details-content { block-size: 0; }
@media (prefers-reduced-motion: no-preference) {
  details::details-content {
    transition: block-size, content-visibility, display;
    transition-duration: 0.3s;
    transition-behavior: allow-discrete;
  }
}
```
- `::details-content` Newly (2025-09-16), `interpolate-size` Limited: enhancement, no fallback.
- `name=` Newly (2024-09-03); optional `toggle`-capture fallback.
- Items needing headings: `<h3><button aria-expanded>` + `hidden="until-found"` panel.
- Hiding `summary` marker (`list-style:none`) requires your own open/closed indicator.

### Dialog [dialog]
**Rule:** modal = `<dialog>` + `showModal()`/`command="show-modal"`; no added role, focus trap, Esc handler or scroll lock via body.
```html
<button type="button" command="show-modal" commandfor="help">Help</button>
<dialog id="help" aria-labelledby="help-t" closedby="any">
  <h1 id="help-t">Help</h1>
  <button type="button" commandfor="help" command="close" autofocus>Close</button>
</dialog>
```
```css
dialog:modal { overscroll-behavior: contain; }
dialog::backdrop { overflow: hidden; overscroll-behavior: contain; }
```
```js
if (!('commandForElement' in HTMLButtonElement.prototype)) import('invokers-polyfill');
```
- Invoker commands **Newly** (2025-12-12): polyfill. `closedby` **Limited** (no Safari): Esc still works; light dismiss needs a small pointer fallback [dialog].
- Command buttons inside a form need `type="button"`; never both `popovertarget` and `commandfor` on one button. [declarative-dialog-popover-control]
- Do not set `display` on `dialog` except `dialog[open]`.

### Copy button [copy-button]
```html
<span class="copy">
  <button type="button" command="--copy" commandfor="snippet" aria-label="Copy CSS code">…</button>
  <span class="tip" role="status"></span>
</span>
<pre><code id="snippet">…</code></pre>
```
```js
async function copy(button, target) {
  const text = target.matches('input, textarea') ? target.value : target.innerText.trim();
  if (!text) return;
  try { await navigator.clipboard.writeText(text); report(button, true); }
  catch { report(button, false); }
}
// command events do not bubble: capture
document.addEventListener('command', (e) => {
  if (e.command.startsWith('--copy')) copy(e.source, e.target);
}, true);
if (!('CommandEvent' in window)) {   // REQUIRED fallback; register only one path
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    const b = e.target.closest('button[command^="--copy"]');
    const t = b && document.getElementById(b.getAttribute('commandfor'));
    if (t) copy(b, t);
  });
}
```
`report()` writes "Copied"/"Copy failed" into the role=status bubble (outside the button), clears after ~2s; hide bubble with `opacity`, not display. Do not disable the button. Clipboard: Widely; HTTPS/localhost only.

### Switch and icons [switch] [icons]
- `<input type="checkbox" switch>` is **Limited** (Safari only; polyfill `input-switch-polyfill` if `!('switch' in HTMLInputElement.prototype)`). Note: a plain checkbox avoids it.
- Icons: inline SVG + `<use href="#id">` (viewBox on `<symbol>`) or CSS `mask` with `currentColor` + `forced-color-adjust: none`. Decorative `aria-hidden="true"`; icon-only button `aria-label`.

## 10. Motion

**Rule:** animate `opacity`/`transform`/`translate`/`scale`/`rotate`; opt in with `no-preference` (or tune with `reduce`); keep color transitions; end state must remain visible. [motion]
```css
.spinner { @media (prefers-reduced-motion: no-preference) { animation: spin 1s linear infinite; } }
```
- Auto-moving content > 5s needs a visible pause button (reduced-motion is not a substitute; do not combine changing Pause/Play label with `aria-pressed`). Never flash > 3/s.
- Under reduced motion `transitionend` may never fire: check `element.getAnimations()`.
- If an element gets a transform on state change, give the base an identity value (`translate: 0px; scale: 1`). [individual-transform-properties]
- JS-driven tweens (SVG attributes) are not covered by CSS media queries: check `matchMedia('(prefers-reduced-motion: …)')` yourself (the guides do this in scroll fallbacks).

### Entry/exit [animate-element-entry-exit] [animate-to-from-top-layer]
`@starting-style` + `transition-behavior: allow-discrete` **Newly** (2024-08-06). Never put `allow-discrete` inside the `transition` shorthand.
```css
.card { opacity: 1; translate: 0; transition: display, opacity ease-out, translate ease-out;
  transition-duration: 0.4s; transition-behavior: allow-discrete; }
@starting-style { .card { opacity: 0; translate: 0 -20px; } }
.card[hidden] { display: none; opacity: 0; translate: 0 -20px; }
```
- Firefox parses but does not transition `display` (bug 1882408): exit is instant unless you use the guide's probe + `[data-closing]` fallback; acceptable if exit animation is cosmetic.
- Dialog/popover: also transition `overlay`.

### Same-document view transitions [same-document-transitions]
**Newly** (2025-10-14); enhancement.
```js
if (!document.startViewTransition) updateDOM();
else document.startViewTransition(() => updateDOM());
```
```css
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
}
```
`view-transition-name` must be unique per state (duplicates skip the transition). Move focus if the focused element disappears.

### Scroll-driven reveals [scroll-entry-exit-effects]
Status as section 8 (Newly 2026-10-27).
```css
@media (prefers-reduced-motion: no-preference) {
  @supports ((animation-timeline: view()) and (animation-range: entry)) {
    @keyframes grow { from { scale: 0.5; } }
    .reveal { animation: grow auto linear backwards; animation-timeline: view(); animation-range: entry; }
  }
}
```
- Content must be visible by default: hide only inside the `@supports`/class added by JS. Decorative reveals: skip the fallback. Otherwise IntersectionObserver, gated on `matchMedia('(prefers-reduced-motion: no-preference)')`.

### Scrollytelling [scrollytelling]
Named `view-timeline` on steps, `animation-timeline` on the graphic, `timeline-scope` on a shared ancestor; `animation-range: entry 25% cover 50%, exit 50% exit 75%`; gate on `@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%))`; reduced motion: no animation, `opacity:1; transform:none`; IntersectionObserver fallback adds a class so content stays visible without JS.

### Easing [physics-based-easing]
`linear()` **Widely** (2023-12-11). Declare a keyword easing first as fallback for old browsers; always give a duration; no overshoot on `opacity`.
```css
.element { transition: transform 0.8s ease-out; transition-timing-function: linear(0, 1.1, 0.95, 1.02, 1); }
```
**Caveat** [natural-interactions]: a `linear()` placed in a custom property makes the whole declaration fail late, losing the earlier fallback; write it inline ([physics-based-easing] stores it in a variable).

### Intrinsic size [animate-to-intrinsic-sizes]
`:root { interpolate-size: allow-keywords; }`: **Limited** (Chromium only); instant jump elsewhere, fine.

## 11. Media

### Video [lazy-load-video-and-audio] [accessibility] [performance]
**Rule:** `controls`, `width`/`height`, `poster`, captions `<track>`; `loading="lazy"` + `preload="none"` below the fold only.
```html
<video controls loading="lazy" preload="none" width="800" height="450" poster="poster.webp">
  <source src="v.webm" type="video/webm">
  <source src="v.mp4" type="video/mp4">
  <track src="v.vtt" kind="captions" srclang="en" label="English">
</video>
```
- Media `loading="lazy"`: **Limited** (Chrome/Edge 150). Recommended default: progressive enhancement with `preload="none"` (poster still loads eagerly elsewhere). Strict version: IntersectionObserver gated on `Object.hasOwn(HTMLMediaElement.prototype, 'loading')`.
- MANDATORY accessibility: captions for audio in video; transcript; text description for video-only animation (e.g. a `<details>` under a silent explainer).
- Autoplay loops: `muted playsinline`, visible controls/pause, and stop under reduced motion:
```js
const q = matchMedia('(prefers-reduced-motion: reduce)');
const sync = (reduce) => { if (reduce) for (const v of document.querySelectorAll('video[autoplay]')) { v.removeAttribute('autoplay'); v.pause(); } };
sync(q.matches); q.addEventListener('change', e => sync(e.matches));
```
- Purely decorative background video: muted, no `controls`, `aria-hidden="true"` (still needs pause if > 5s [motion]).
- iframes: `title`, `loading="lazy"`, width/height; do not `aria-hidden`. Safari ignores parent `color-scheme` in iframes: pass the theme by `?theme=` or `postMessage`.

### Images [optimize-image-priority] [html]
`width`, `height`, `alt` always; `loading="lazy"` below fold, never on the LCP image; `fetchpriority="high"` on at most 1-2 (**Newly** 2024-10-29, enhancement).

## 12. Performance

- LCP content in raw HTML; do not render the hero with JS. [performance]
- Scripts: `type="module"`/`defer`; dynamic `import()` for heavy widgets; self-host critical third-party code; third-party scripts deferred.
- INP: long task = >50ms. <50ms run; 50-250ms slice and yield; >250ms Web Worker.
```js
async function yieldToMain() {
  if ('scheduler' in window && 'yield' in scheduler) return await scheduler.yield();
  return new Promise(resolve => setTimeout(resolve, 0));
}
let deadline = performance.now() + 50;
for (const item of items) {
  processItem(item);
  if (performance.now() >= deadline) { await yieldToMain(); deadline = performance.now() + 50; }
}
```
  `scheduler.yield` **Limited** (no Safari): fallback REQUIRED as above. [break-up-long-tasks]
- Update UI first, compute after; throttle `input`/`scroll`/`resize`; batch DOM reads then writes.
- `content-visibility: auto` only for heavy below-fold blocks on large pages, always with a size; skip on small pages; check keyboard reachability. **Newly** (2025-09-15). [defer-rendering-heavy-content]
```css
.heavy-section { content-visibility: auto; contain-intrinsic-size: auto none auto 150px; }
.isolated-widget { contain: layout style paint; }
```
- No global `will-change`. `content-visibility: hidden` removes content from the a11y tree and needs a `display: none` default under `@supports` as fallback.

## 13. JavaScript

### Modules and built-ins [js]
- `element.replaceChildren(...nodes)` to re-render (not `innerHTML = ''`); plain strings are inserted as text.
- `structuredClone`, `toSorted`/`toReversed`/`with`/`findLast`, `Object.groupBy`/`Map.groupBy`, `URLSearchParams` (shareable widget state; does not strip `#`, so `slice(1)` for hashes), `AbortSignal.timeout()/any()`.
- `addEventListener(..., { signal })` for teardown.
```js
const ev = new CustomEvent('filter-change', { detail, bubbles: true, cancelable: true, composed: true });
el.dispatchEvent(ev); // bubbles/cancelable default to false
```
- `toSorted` on a Set/NodeList throws; default sort is lexicographic for arrays. Pareto sorting needs a numeric comparator.
- `command`, `toggle` events do not bubble: listen with capture.

### Custom elements [custom-elements] [web-components] [accessible-web-components]
**Rule:** only when you need encapsulated state/behavior (an interactive plot qualifies); wrap native controls; light DOM + progressive enhancement is preferred for mostly-markup pages.
- Kebab-case name; `super()` first; `connectedCallback` can run repeatedly (idempotent; clean up in `disconnectedCallback`); children may not be parsed yet; upgrade may find existing attributes.
- `static observedAttributes` must exist before `define()`; guard `oldVal !== newVal`.
- Update only changed nodes; replacing a focused node drops focus to body.
- Fail open:
```css
my-plot:not(:defined) { visibility: hidden; animation: defined-fallback 0.2s 2s forwards; }
@keyframes defined-fallback { to { visibility: visible; } }
```
- Shadow DOM (if used): `mode: 'open'`; `aria-*` id refs cannot cross the boundary; `@property` does not work inside shadow roots; `:host([hidden]) { display: none }` when setting host `display`.
- Host-as-control: role/state via `attachInternals()`, set `tabIndex` in `connectedCallback`. Custom states (`:state()`) are invisible to AT: mirror in ARIA. No `is="…"` built-ins (no Safari).

## 14. Anti-patterns: legacy → modern

| Stop writing | Write instead | Status / guide |
|---|---|---|
| div modal, focus trap, Esc handler, body `overflow:hidden` | `<dialog>` `showModal()` | [dialog] |
| click-outside JS dropdown, z-index stacking | `popover` + `popovertarget` | Newly [content-first-noise-reduction] |
| click listeners just to open things | `command`/`commandfor` | Newly [declarative-dialog-popover-control] |
| `title=""` tooltip | toggletip / `interestfor` | Limited [tooltip] |
| Popper-style JS positioning | `position-area` + `@supports` | [tooltip] |
| manual roving tabindex tabs | `focusgroup` + polyfill | Limited [tabs] |
| duplicated `prefers-color-scheme` color blocks | `light-dark()` + `color-scheme` | Widely [dark-mode] |
| `.dark` class applied by JS | meta + `color-scheme` mapping | [dark-mode-toggle] |
| viewport media queries for components | container queries | Widely [size-aware-styling] |
| `vh`, `100vw` | `dvh`, `100%` | Widely [css-layout] |
| scroll listener effects | scroll/view timelines + fallback | Newly [scroll-progress-indicator] |

Note: [accessibility] and [html] examples themselves contain inline `onclick`/`<script>` handlers in places; follow the [html] rule (use `addEventListener`).

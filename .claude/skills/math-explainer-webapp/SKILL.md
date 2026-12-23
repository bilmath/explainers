---
name: math-explainer-webapp
description: Use when building or changing the web page of a maths or operations-research explainer (a long-form article with MathML, inline figures, interactive widgets and video), scaffolding a new concept folder, or when asked for "an explainer page", "an interactive article" or a page that follows Chrome's Modern Web Guidance. Static HTML, CSS and vanilla JS with no dependencies.
---

# Math explainer web page

A static article that reads fully without JavaScript and loads nothing from other sites. Paths below
are relative to this skill folder unless they start with a concept folder.

| File | Purpose |
|---|---|
| `assets/explainer.css`, `assets/explainer.js` | Concept-neutral shell: tokens, theme control, contents and scrollspy, grid, cards, table, tooltips, timeline, sources, print |
| `assets/page.template.html` | Starter `src/page.html` |
| `assets/build.mjs` | Zero-dependency page build |
| `assets/plot-kit.js` | SVG plot helper for widgets (exports are listed at the top of the file) |
| `scripts/new-explainer.mjs` | `node scripts/new-explainer.mjs <folder> "<Title>"` scaffolds a concept folder |
| `references/modern-web-guidance-digest.md` | The platform rules, with required fallbacks |

## Workflow

1. **Read the digest.** For anything it does not cover, fetch fresh guidance first:
   `npx -y modern-web-guidance@latest search "<2-5 words>"`, then `... retrieve "<id>"`.
   A feature that is not Baseline Widely available needs the guide's fallback.
2. **Model first.** The page quotes only what `model/` computes and research supports.
3. **Scaffold** with `new-explainer.mjs`, then write `src/page.html`. Keep concept styles in the
   concept stylesheet; change the shell in the skill and copy it out.
4. **Write** (rules below), add generators to `build.mjs`, place figure markers and widgets.
5. **Build** with `node <folder>/build.mjs`. `index.html` is generated; never edit it.
6. **Serve** over HTTP (ES modules do not load from `file://`) and run the gates.

## Tokens

Defined on `:root`, light and dark from one declaration through `light-dark()`:
`--bg --surface --surface-2 --text --text-muted --border --border-strong --accent --accent-ink --good
--bad --warn --focus --font-body --font-mono --radius --space-1 .. --space-6`.
Figures, widgets and the video use these names. Colour never carries meaning alone: add a shape,
dash pattern or word.

## Content rules

- Audience: advanced high school to early graduate. Short sentences, one idea per section.
- Each section opens with its takeaway (`<p class="takeaway">`). Define a term at first use.
- Formulas are native MathML. Give display formulas an `aria-label` that reads them aloud.
- Glossary: write `<a class="term" href="#g-x">` and a `<dt id="g-x" tabindex="-1">` followed by one
  `<dd>`. The script turns the link into a click tooltip; without script it stays a link.
- Sources: cite with `[@key]` and list `<li id="src-key" tabindex="-1">` in order of appearance.
  Leave out, or hedge, anything the research marks unverified.

## Contracts

**Model markers.** `<!-- model: name -->` is replaced by `generators[name]()` in `build.mjs`. Use it
for every table and number that comes from the data.

**Figures.** `<!-- figure: NAME -->` inlines `figures/dist/NAME.fragment.html` (root
`<div class="iso" data-figure="NAME">`), `NAME.live.js` as a module at the end of `<body>`, and
`figures/dist/iso.css` once in `@layer figures`. A missing fragment becomes a labelled placeholder
with a warning. The shell sets `data-theme="light"` on every `.iso` in light mode.

**Widgets.** Custom elements in `assets/widgets/`, registered by `index.js`:

```html
<figure class="widget">
  <my-widget><p>One sentence saying what the interactive shows.</p></my-widget>
  <figcaption>What to try.</figcaption>
</figure>
```

The inner sentence is the no-script content. Set `--widget-size` per element to reserve its height.

**Video.** `controls`, `width`, `height`, `poster`, `loading="lazy"`, `preload="none"`, plus a
transcript in `<details>`. Silent video still needs the text description.

## Gates

- Build has no unexplained warnings; `node --test` passes on the model.
- Screenshots at 1440x900 and 390x844, light and dark, and the theme control. Read every one.
- No horizontal scroll at 390 and 320 px. One `h1`, no skipped heading levels, one `main`.
- Tab through everything: each control reachable, focus visible.
- Toggle persists after reload; "System" removes the stored value.
- JavaScript disabled: all prose, tables and widget sentences readable.
- Network log shows only same-origin requests; console has no errors.
- No machine names, user names or absolute paths in any project file.

## Pitfalls met in practice

- Updating the `color-scheme` meta does nothing unless CSS maps it back with `:has()`.
- Use a classic `defer` script for the shell so theme and contents also work from `file://`.
- Inline formulas wrap away from the following comma or full stop; `build.mjs` wraps both in
  `.nowrap`.
- A contents `<details open>` is right for no-script and wide screens; the script closes it on narrow
  ones. Make it sticky only when script runs, or it covers the page.
- Video controls take several Tab presses on one element; a keyboard test must not stop at the first
  repeat.
- Widgets load when scrolled near: scroll the whole page before checking errors or screenshots.
- Inlined CSS goes in a named layer so the shell's cascade order stays predictable; unlayered widget
  CSS overrides every layer.

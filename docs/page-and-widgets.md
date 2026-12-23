# Page and widgets

A static article about the Pareto frontier with the figures inline, six widgets, the video and a
numbered source list.

## Files in `Pareto-Boundary/`

| File | Role |
|---|---|
| `src/page.html` | Written source |
| `build.mjs` | Builds `index.html` |
| `index.html` | Generated and committed |
| `assets/explainer.css`, `assets/explainer.js` | Page shell: tokens, theme control, contents, tooltips |
| `assets/pareto.css` | Styles for this concept |
| `assets/widgets/` | `index.js` (loader), `plot-kit.js`, `widgets.css`, six `pareto-*.js`, tests, demo pages |

## Build markers

| Marker in `src/page.html` | Becomes |
|---|---|
| `<!-- model: name -->` | Output of `generators[name]()` in `build.mjs` |
| `<!-- figure: NAME -->` | The inlined figure |
| `[@key]` | A numbered citation to `<li id="src-key">` |

An unknown model marker or citation key stops the build.

## Widgets

| Element | What the reader does |
|---|---|
| `pareto-dominance` | Select, compare and move options; flip objectives |
| `pareto-sweep` | Step through the sort-and-sweep algorithm |
| `pareto-weights` | Compare weighted sum, cap and Chebyshev distance (the largest weighted gap) |
| `pareto-schaffer` | Move along a problem with a smooth frontier |
| `pareto-dimensions` | See how many options stay non-dominated as objectives are added |
| `pareto-edgeworth` | Split two goods between two people and look for trades that hurt no one |

## Contract

- Widgets get every verdict from the model and announce each state in words.
- They take colours from the page tokens only.
- Without JavaScript the prose, the tables and each widget's sentence remain.

## Verify

```sh
node --test Pareto-Boundary/assets/widgets/*.test.mjs
node Pareto-Boundary/build.mjs
node scripts/serve.mjs
```

Open `http://localhost:4173/Pareto-Boundary/`. Check light and dark, keyboard only, 390 px width, and
JavaScript off. No console errors and no horizontal scrolling.

## Known limits

- Widgets need JavaScript and are served over HTTP, not from `file://`.
- Formulas use native MathML, so their look varies between browsers.
- Some example numbers in the prose are typed, not generated.
- The shell and plot kit are copies of the files in the `math-explainer-webapp` skill, so a fix in one
  place does not reach the other by itself.

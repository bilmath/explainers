# Architecture

One concept is one folder. The folder holds a truth model, and every other part reads from it.

## Data flow

```mermaid
flowchart TB
  research["Research<br/>reports/ and research_notes/"]
  model["Truth model<br/>Pareto-Boundary/model/"]
  figures["Figures<br/>figures/*.mjs to figures/dist/"]
  widgets["Widgets<br/>assets/widgets/"]
  video["Video<br/>video/ to assets/video/"]
  page["Page<br/>src/page.html + build.mjs to index.html"]
  catalogue["Catalogue<br/>explainers.json, .claude/skills/, docs/"]
  site["Site build<br/>scripts/build-site.mjs to _site/"]
  pages["GitHub Pages"]
  research --> model
  research --> page
  model --> figures
  model --> widgets
  model --> video
  model --> page
  figures --> page
  widgets --> page
  video --> page
  page --> site
  catalogue --> site
  site --> pages
```

The same picture as plain text is in [diagrams/ascii_architecture.txt](diagrams/ascii_architecture.txt).

- **Figures** import the model when they are built, and carry a copy of the model code into the page.
- **Widgets** import the model in the browser, so the site publishes `model/` as well.
- **The video** is generated: `video/generate.mjs` computes positions, winners and captions.
- **The page** is assembled by `build.mjs`, which fills tables and numbers from the model.
- **The site** is assembled from `explainers.json`, the skills, the documents and the files present.

Some prose in `src/page.html` states example numbers directly and is not generated. Tests do not check
it against the model, so re-read it after any data change (see [how-to.md](how-to.md)).

## Folder contract for a concept

```text
<Concept>/
  index.html       built page, committed so hosting needs no build
  build.mjs        assembles index.html
  src/page.html    the written source, with markers
  model/           <concept>.mjs, data.mjs, <concept>.test.mjs
  figures/         figure scripts, shared bench, dist/ (generated)
  assets/          styles, scripts, widgets/, video/, icon and social card
  video/           the HyperFrames project and its data generator
```

- Item names, objective names and units come from `model/data.mjs`.
- The site publishes only `index.html`, `assets/`, `model/` and `figures/dist/` of each concept.
- Each concept has an entry in `explainers.json`.

## Figure embedding contract

A marker `<!-- figure: NAME -->` in `src/page.html` is replaced using these files:

| File in `figures/dist/` | Content |
|---|---|
| `NAME.fragment.html` | `<div class="iso" data-figure="NAME">` holding the card; no style or script |
| `NAME.live.js` | One ES module that mounts on that root and queries only inside it |
| `iso.css` | Shared styles, inlined once in the cascade layer `figures` |

The light theme is `data-theme="light"` on the `.iso` element itself; the page script sets it. A
missing fragment becomes a labelled placeholder and a build warning.

## Widget kit

Widgets are custom elements without shadow DOM, built on
`assets/widgets/plot-kit.js` (marked `API frozen`). `index.js` imports each widget only when its
element comes near the viewport. Colours come from the page's CSS tokens (`--bg`, `--text`,
`--accent`, and so on). The sentence inside each element is what a reader without JavaScript sees.

## Build and deploy pipeline

```mermaid
flowchart TB
  test["node --test model/*.test.mjs"]
  figs["node figures/figN-name.mjs (and --light)"]
  vid["npm run generate, check, render (in video/)"]
  build["node Pareto-Boundary/build.mjs"]
  cat["node scripts/build-site.mjs"]
  push["commit and push to main"]
  ci["CI: npm ci, viewer bundle check, npm test, build _site/"]
  deploy["deploy to GitHub Pages"]
  test --> figs
  test --> vid
  figs --> build
  vid --> build
  build --> cat
  cat --> push
  push --> ci
  ci --> deploy
```

The workflow [`.github/workflows/pages.yml`](../.github/workflows/pages.yml) runs on pushes to `main`
and on manual dispatch. It does not rebuild the page, figures or video, and it does not run the model
or widget tests: run those before you commit.

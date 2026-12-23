---
name: math-explainer
description: Use when asked to explain, teach, visualise or "make an explainer for" a mathematical or operations-research concept (a definition, theorem, algorithm or method) as an interactive web page, a set of diagrams, a short video, or all three. Orchestrates the whole pipeline: research, a tested truth model, isometric anatomy figures, a Modern Web Guidance page with widgets, a HyperFrames video, verification and publishing. Start here, then follow the three companion skills.
---

# Math explainer

One concept becomes one folder that holds a tested model and everything drawn from it. Nothing on the
page, in a figure or in the video is typed by hand: every number, highlight and caption is computed
from the same pure module, so the pieces cannot disagree.

Companion skills (use each for its stage; they do not repeat this file):

| Stage | Skill |
|---|---|
| Figures | `math-anatomy-figures` (builds on the `anatomy` skill) |
| Page and widgets | `math-explainer-webapp` (follows Chrome's Modern Web Guidance) |
| Video | `math-explainer-video` (HyperFrames) |

## The pipeline

Do the stages in this order. Stages 3, 4 and 5 can run in parallel once stage 2 is green.

1. **Research.** Split the concept four ways and research each independently, with sources:
   formal mathematics (exact definitions, theorems with their conditions, conventions that differ
   between sources); history and the field that named it; algorithms and computation (pseudocode,
   complexity); applications, teaching practice and common misconceptions. Ask each for two or three
   small worked examples with the arithmetic checked. Synthesize one report and keep a table of
   anything unverified. A claim marked unverified never reaches the page as fact.
2. **Truth model.** Write `model/<concept>.mjs`: pure functions, no DOM, no dependencies, runs in
   Node and in the browser. Write `model/data.mjs`: one small running example designed to show every
   case the explainer needs (the ordinary case, the edge case, the counterexample), plus a `FACTS`
   object listing what the prose will quote. Write `model/<concept>.test.mjs` with `node:test` that
   proves every entry in `FACTS`, cross-checks two independent algorithms on random inputs, and tests
   each closed form against the general routine. Do not start a figure, widget or scene until
   `node --test` is green.
3. **Figures.** Two or three physical instruments whose mechanism is the mathematics, on one shared
   bench so the set reads as a series. See `math-anatomy-figures`.
4. **Page.** A long-form article with native MathML, the figures inline, and custom-element widgets
   that call the model. See `math-explainer-webapp`.
5. **Video.** About 50 seconds, silent, on-screen text, scene data generated from the model. See
   `math-explainer-video`.
6. **Verify.** Run every gate below and read every screenshot.
7. **Publish.** Add the concept to `explainers.json`, rebuild the site, update the docs, commit.

## Choosing the running example

This choice decides the quality of everything after it. A good example:

- is small enough to hold in the head (8 to 12 items, two dimensions when the idea allows);
- contains one instance of every phenomenon the explainer will name, so no section needs new data;
- includes the counterexample to the most tempting wrong belief (for the Pareto frontier: a point in
  a dent that no weighted sum can find);
- uses a setting a reader already has opinions about (cost and time of a trip), with numbers labelled
  as illustrative when they are made up;
- is referred to by short stable names (A to L) used identically in prose, figures, widgets and video.

## Folder layout

```
<Concept>/
  index.html          built page (committed so hosting needs no build)
  build.mjs           assembles index.html from src/page.html, the model and the figures
  src/page.html       the written source, with <!-- figure: NAME --> markers
  model/              <concept>.mjs, data.mjs, <concept>.test.mjs
  figures/            kit.mjs, bench.mjs, figN-name.mjs, NOTES.md, dist/ (fragments, live modules)
  assets/             explainer.css, explainer.js, <concept>.css, widgets/, video/, icon.svg, og.png
  video/              the HyperFrames project and its data generator
explainers.json       the catalogue: one entry per concept (site, docs and tests read it)
reports/              the research report per concept
research_notes/       the notes behind each report
```

## Contracts between the stages

- **Names.** Item ids, objective names and units come from `model/data.mjs` and nowhere else.
- **Senses and conventions.** State the convention once (for example "smaller is better on both
  axes") in the model, and have every figure, widget and scene read it from there.
- **Figures in the page.** Each figure ships `figures/dist/NAME.fragment.html` (root
  `<div class="iso" data-figure="NAME">`) and `NAME.live.js` (an ES module that queries only inside
  that root). `build.mjs` inlines them at the marker. The page sets `data-theme="light"` on `.iso`
  roots in light mode.
- **Widgets.** Custom elements in `assets/widgets/`, light DOM, colours only from the page tokens
  (`--bg --surface --surface-2 --text --text-muted --border --accent --accent-ink --good --bad
  --warn --focus`), each importing the model directly.
- **Video in the page.** `assets/video/<name>.mp4`, a poster `.jpg`, captions `.vtt`, and a
  transcript the page shows in a `<details>`.

## Gates

A stage is done when its gate passes, not when its files exist.

| Gate | Passes when |
|---|---|
| Model | `node --test <Concept>/model/` is green; every `FACTS` entry is proven by a test |
| Figures | the anatomy line check prints `line ends: 0` in both themes; desktop, 390 px and 4x close-ups read and judged |
| Page | builds with no warnings; no console errors; no horizontal scroll at 390 px; light and dark; keyboard-only pass; readable with JavaScript off |
| Widgets | every number traced to a model call; each state announced in words; works at 360 px and 1200 px |
| Video | framework lint clean; `ffprobe` facts as planned; one frame per scene read; two positions spot-checked against the data |
| Truth | every sentence about the example matches `FACTS`; every outside claim has a source; nothing from the unverified table is stated as fact |
| Portability | no machine names, user names or absolute home paths in any committed file |

## Working with parallel builders

When delegating stages to subagents: give each a list of the files it owns and forbid the rest; fix
the contracts above in every brief before anyone starts; freeze shared APIs early (a plot kit carries
a `// API frozen` line once others may build on it); have the first figure builder write
`figures/NOTES.md` for the next ones; ask every builder to read its own screenshots and to report
what it did not verify. Review the pictures yourself before integrating: a builder's "done" is a
claim, not a gate.

## Pitfalls

- Starting visuals before the model is tested. Every later fix then has to be made three times.
- A running example that lacks the counterexample, so a section needs different data and the story
  breaks.
- Two conventions in one explainer (minimise in the prose, maximise in a borrowed formula). Convert
  at the model boundary and say so once.
- Quoting an asymptotic formula where the exact value is cheap. Compute it; mention the asymptote as
  a growth rate only where it is accurate.
- Letting a decorative animation carry meaning that the text does not state. Every animation has a
  sentence, a caption or a live readout that says the same thing.

## Worked example

`Pareto-Boundary/` in this repository: twelve ways to make one trip, scored on cost and time. The
model proves the frontier is A to F, that C sits in a dent no weighted sum reaches, that I is only
weakly efficient, and that peeling gives layers of 6, 4 and 2. Three figures share one pegboard bench
(a try square for dominance, a straightedge for the weighted sum, a fence and pusher for the
epsilon-constraint). Six widgets and a 50-second video read the same module.

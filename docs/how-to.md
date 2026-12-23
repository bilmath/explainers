# How to

## Add a new explainer with the skills

In Claude Code, opened at the repository root, ask for an explainer of your concept. The
`math-explainer` skill ([skills.md](skills.md)) takes it through research, model, figures, page,
video, checks and publishing.

## Add a new explainer by hand

1. Scaffold the folder:

   ```sh
   node .claude/skills/math-explainer-webapp/scripts/new-explainer.mjs My-Concept "My concept"
   ```

2. Write `My-Concept/model/`: the functions, `data.mjs` with the example and a `FACTS` object, and a
   `*.test.mjs` that proves every fact. Make `node --test My-Concept/model/*.test.mjs` pass.
3. Write `My-Concept/src/page.html`, then run `node My-Concept/build.mjs`. The fresh template warns
   that figure `fig1` is missing until you build it or remove its marker.
4. Add figures, widgets and video as below.
5. Add an entry to `explainers.json`, copying the fields of the existing one.
6. Put the research report in `reports/` and the notes in `research_notes/`.
7. Publish.

## Add or change a number in the running example

1. Edit `Pareto-Boundary/model/data.mjs`, both the data and `FACTS`.
2. Run `node --test Pareto-Boundary/model/*.test.mjs`. Several tests state expected results for the
   current data (who dominates whom, for instance); update them only after checking the new result.
3. Run the widget tests.
4. Rebuild all three figures and the page.
5. Run `npm run generate` in `video/`. It stops with an error if the storyboard's claims no longer
   hold. Then render again.
6. Search by hand for typed statements: `src/page.html`, widget text and starting selections, figure
   captions, video captions and layout, [purpose.md](purpose.md), `README.md`.

## Add a widget

1. Create `Pareto-Boundary/assets/widgets/pareto-<name>.js`: a subclass of `PlotElement` that calls
   the model and registers itself with `define`.
2. Add the tag to `WIDGETS` in `assets/widgets/index.js`.
3. Place it in `src/page.html` inside `<figure class="widget">`, with a `<p>` saying what it shows.
4. Reserve its height and set `display: block` in `assets/pareto.css`.
5. Add the tag to `widgets` in `explainers.json`.
6. Rebuild the page, then try it by keyboard, at 360 px wide, and in light and dark.

## Add a figure

1. Read [`figures/NOTES.md`](../Pareto-Boundary/figures/NOTES.md).
2. Write `figures/figN-name.mjs` that imports `bench.mjs` and the model and writes the files in the
   [embedding contract](architecture.md#figure-embedding-contract).
3. Build it with and without `--light`, run the line check and read the screenshots
   ([figures.md](figures.md)).
4. Add `<!-- figure: figN-name -->` to `src/page.html` and the name to `explainers.json`.
5. Rebuild the page.

## Re-render the video

In `Pareto-Boundary/video/`, edit `generate.mjs` (captions and data) or `src/composition.src` (layout
and motion), then `npm run generate`, `npm run check`, `npm run render`, and remake the poster
([video.md](video.md)). Rebuild the page so the transcript updates.

## Rebuild the page

`node Pareto-Boundary/build.mjs`, then check that it reports `0 warnings`.

## Refresh the site catalogue

Run `node scripts/build-site.mjs` after adding or renaming a skill, explainer, figure, diagram or
document. Commit `docs/assets/data/site.json` and `docs/index.html` with your change.

## Publish

1. Run the model tests, widget tests and page build.
2. `node scripts/build-site.mjs`, then `npm test`.
3. Commit and push to `main`. The workflow deploys the site ([running.md](running.md#deployment)).

Keep machine names, user names and absolute home paths out of every committed file.

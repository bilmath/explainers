# bilmath explainers

Interactive explainers for mathematics and operations research. One folder per concept; everything
in a folder is drawn from one tested model. Start any new concept with the `math-explainer` skill
in `.claude/skills/`.

## Rules for this repository

- **Truth model first.** No figure, widget, scene or sentence about the running example may state a
  number that `model/` does not compute. `node --test <Concept>/model/` must be green before visual
  work starts and before any commit.
- **One convention per concept**, declared in `model/data.mjs` and read from there.
- **No dependencies in the pages.** Static HTML, CSS and ES modules; no framework, bundler, CDN,
  web font or analytics. The only bundled code is the Markdown viewer for the docs hub.
- **Browser support:** follow Modern Web Guidance. Baseline Widely available features need no
  fallback; anything newer needs the fallback its guide requires. Fetch fresh guidance with
  `npx -y modern-web-guidance@latest search "<query>"` then `retrieve "<id>"`.
- **Accessibility is part of done:** keyboard operation, visible focus, live readouts in words,
  reduced motion, forced colours, and meaning never carried by colour alone.
- **Portable files only:** never commit machine names, user names or absolute home paths.
- **Sources:** every outside claim links to a source; claims the research marks unverified are left
  out or hedged the same way.

## Commands

```sh
node --test Pareto-Boundary/model/          # prove the model
node Pareto-Boundary/build.mjs              # rebuild the explainer page
node scripts/build-site.mjs                 # refresh the catalogue and assemble _site/
node scripts/serve.mjs _site                # preview at http://localhost:4173
npm test                                    # site checks
```

## Layout

- `Pareto-Boundary/` the first explainer (model, figures, page, widgets, video).
- `.claude/skills/` reusable skills: `math-explainer`, `math-anatomy-figures`,
  `math-explainer-webapp`, `math-explainer-video`.
- `docs/` documentation and the GitHub Pages hub; `explainers.json` the catalogue.
- `reports/`, `research_notes/` the research behind each explainer.

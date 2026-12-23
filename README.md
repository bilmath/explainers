![Banner: a cost against time plot with a staircase joining the options that nothing beats](docs/assets/hero.png)

# bilmath explainers

Interactive explainers for mathematics and operations research. Each concept gets one folder, and
everything in that folder (figures, page, widgets, video) is drawn from one tested program, the
**truth model**. That way the pieces cannot quietly disagree about the numbers.

- **Live site:** <https://bilmath.github.io/explainers/>
- **First explainer, the Pareto frontier:** <https://bilmath.github.io/explainers/Pareto-Boundary/>

The Pareto frontier is the set of options that no other option beats: nothing else is at least as good
on every score and strictly better on one. The explainer works it through on twelve ways to make one
trip, each scored on cost and time (made-up teaching numbers).

[![A frame from the video: the staircase of the frontier over the twelve options](Pareto-Boundary/assets/video/pareto-frontier.jpg)](https://bilmath.github.io/explainers/Pareto-Boundary/)

## What is inside one explainer

| Part | In `Pareto-Boundary/` | What it is |
|---|---|---|
| Model | `model/` | Pure functions, the example data and the tests that prove the quoted facts |
| Figures | `figures/` | Three interactive isometric ("anatomy") drawings: dominance, weighted sum, cap |
| Page | `src/page.html`, `build.mjs`, `index.html` | A long-form article that reads without JavaScript |
| Widgets | `assets/widgets/` | Six interactive custom elements that call the model |
| Video | `video/`, `assets/video/` | A silent 51-second film with captions and a transcript |

## Quick start

You need Node.js 22 or later.

```sh
node --test Pareto-Boundary/model/*.test.mjs   # prove the model
node scripts/build-site.mjs                    # refresh the catalogue and assemble _site/
node scripts/serve.mjs _site                   # open http://localhost:4173/
```

The pages have no runtime dependencies. `npm ci` is needed only for the site tests and for rebuilding
the documentation viewer. See [docs/running.md](docs/running.md) for every command.

## Repository layout

```text
Pareto-Boundary/    the first explainer
.claude/skills/     four reusable skills for making explainers
docs/               documentation and the GitHub Pages hub
scripts/            site build and local preview server
tests/              site tests
reports/            the research report behind each explainer
research_notes/     the notes behind each report
explainers.json     the catalogue of explainers
```

## Make a new explainer

The skills in `.claude/skills/` are written instructions that [Claude Code](https://claude.com/claude-code)
loads. Ask for an explainer of your concept; the `math-explainer` skill runs the pipeline: research,
tested model, figures, page and widgets, video, checks, publishing. To start a folder by hand:

```sh
node .claude/skills/math-explainer-webapp/scripts/new-explainer.mjs My-Concept "My concept"
```

The full recipe is in [docs/how-to.md](docs/how-to.md).

## Documentation

Start at [docs/README.md](docs/README.md). The same documents render on the
[Pages site](https://bilmath.github.io/explainers/).

## Credits

| Tool | Used for | Licence |
|---|---|---|
| [anatomy](https://github.com/wheresryan22/anatomy) skill by wheresryan22 | The isometric figure kit and its checks | MIT |
| [HyperFrames](https://github.com/heygen-com/hyperframes) by HeyGen | Rendering the video | Apache-2.0 |
| [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) by Google Chrome | Rules for the web page | Apache-2.0 |

## Licence

MIT. See [LICENSE](LICENSE).

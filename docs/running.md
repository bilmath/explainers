# Running

All commands run from the repository root unless a line says otherwise.

## Prerequisites

| Need | For |
|---|---|
| Node.js 22 or later (`engines` in `package.json`) | Everything |
| `npm ci` | Site tests and rebuilding the Markdown viewer |
| Chromium or Chrome | Site tests, figure checks, video |
| The anatomy skill | Rebuilding figures |
| Node.js 22.19 or later, FFmpeg, Chrome | The video |

The model tests, the page build, the site build and the preview server need only Node. The site tests
look for a browser at `CHROME_PATH`, then at the usual Linux locations.

The figure scripts look for the anatomy skill in `ANATOMY_HOME`, then `~/.agents/skills/anatomy`,
`~/.claude/skills/anatomy` and `.claude/skills/anatomy`. Install it with
`npx skills add wheresryan22/anatomy`, or point `ANATOMY_HOME` at a checkout of
<https://github.com/wheresryan22/anatomy>.

## Model and widget tests

```sh
node --test Pareto-Boundary/model/*.test.mjs
node --test Pareto-Boundary/assets/widgets/*.test.mjs
```

Each ends with a summary showing `fail 0` (16 model tests and 11 widget tests at the time of writing).

## Build the page

```sh
node Pareto-Boundary/build.mjs
```

Rewrites `Pareto-Boundary/index.html` and prints
`wrote index.html (... KiB, 3 figures, 0 warnings)`. Do not edit `index.html` by hand.

## Build the figures

```sh
node Pareto-Boundary/figures/fig1-corner-test.mjs
node Pareto-Boundary/figures/fig1-corner-test.mjs --light
```

Do the same for `fig2-straightedge.mjs` and `fig3-fence.mjs`. Each writes to
`Pareto-Boundary/figures/dist/`; `--light` writes the standalone light page. Checks are in
[figures.md](figures.md).

## Build the site

```sh
node scripts/build-site.mjs           # or: npm run build:site
node scripts/build-site.mjs --check   # fails if the committed catalogue is stale
```

The first rewrites `docs/assets/data/site.json` and the generated regions of `docs/index.html`, then
assembles `_site/` and prints `built _site/: ...` with counts. The second changes nothing and prints
`site catalogue is current` or `stale: ...`.

## Preview locally

ES modules do not load from `file://`, so serve the files. The server takes an optional folder and an
optional port, in either order. The defaults are the repository root and 4173.

```sh
node scripts/serve.mjs _site       # the built site at http://localhost:4173/
node scripts/serve.mjs             # the repository: open /Pareto-Boundary/ or /_site/
node scripts/serve.mjs _site 4181  # another port
npm run serve                      # build the site, then serve the repository root
```

With the repository root served there is no page at `/` itself; use the paths shown.

## Site tests

```sh
npm ci
npm test
```

Eight tests check that the catalogue is current, links resolve, private files are not published,
counters match, and the Markdown viewer renders correctly in a headless browser. After adding or
renaming a document or figure, run `node scripts/build-site.mjs` first.

`node tests/screenshots.mjs` writes review screenshots to `docs/shots/`, which git ignores.

## Rebuild the Markdown viewer

```sh
npm run build:viewer
```

Type-checks `docs/viewer/md-viewer.ts` and rewrites the bundle in `docs/assets/js/` and the styles in
`docs/assets/css/`. These outputs are committed.

## Video

```sh
cd Pareto-Boundary/video
export HYPERFRAMES_NO_TELEMETRY=1
npm install
npm run generate
npm run check
npm run preview
npm run render
```

See [video.md](video.md) for what each prints and for the poster frame.

## Deployment

Pushing to `main` starts the Pages workflow. It runs `npm ci`, rebuilds the viewer and fails if the
committed bundle differs, runs `npm test`, builds `_site/` and deploys it. It uses Node 24. In a new
GitHub repository, set the Pages source to "GitHub Actions" in the repository settings.

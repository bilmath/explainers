# Site

The GitHub Pages hub at <https://bilmath.github.io/explainers/>: explainer cards, the pipeline, a
gallery, the skills, recipes, and every Markdown document rendered in the browser.

## Files

| Path | Role |
|---|---|
| `explainers.json` | Catalogue of explainers, written by hand |
| `scripts/build-site.mjs` | Generates the catalogue data and assembles `_site/` |
| `scripts/serve.mjs` | Local static server |
| `docs/index.html`, `docs/assets/` | The hub page, its scripts, styles and images |
| `docs/assets/data/site.json` | Generated, committed |
| `docs/viewer/` | TypeScript source of the Markdown viewer |
| `tests/` | Site tests |

## Contract

- The site contains `docs/` (without screenshots, viewer source and private notes), each explainer's
  `index.html`, `assets/`, `model/` and `figures/dist/`, the skills, `README.md`, `reports/` and
  `research_notes/`.
- The gallery lists the figure pages in `figures/dist/` and the `.mmd`, `.svg` and `.png` files in
  `docs/diagrams/`.
- All links are relative, because the site is served under `/explainers/`.
- Links in a document to files that are not published open on GitHub.

## Verify

```sh
node scripts/build-site.mjs
npm ci && npm test
node scripts/serve.mjs _site
```

## Known limits

- The landing page needs JavaScript to build its lists.
- The catalogue and the viewer bundle are committed and must be regenerated after changes; the tests
  and the workflow fail if they are stale.
- The viewer is aimed at GitHub-style rendering but is a separate renderer, so small differences from
  github.com are possible.

# bilmath brand

## Marks

| Mark | Meaning | Use for |
|---|---|---|
| Staircase (`icon.svg`) | Pareto frontier through points A, B, D and F of the example data (a simplified subset, so it reads at 16 px) | The `explainers` repository, its site, favicons |
| Constructed b (org `avatar.svg`) | A stem tangent to a circle, centre marked | The `bilmath` organisation |
| Lockup (`logo*.svg`) | Staircase mark and "bilmath explainers" | Headers. `logo-dark.svg` (same as `logo.svg`) on dark, `logo-light.svg` on white |

## Colour

| Role | Hex | OKLCH |
|---|---|---|
| Obsidian (canvas) | `#050811` | `oklch(0.136 0.021 266.0)` |
| Panel | `#0b1326` | `oklch(0.190 0.041 265.5)` |
| Neon cyan (frontier) | `#00e5ff` | `oklch(0.844 0.146 209.3)` |
| Sky (grid, second word) | `#38bdf8` | `oklch(0.754 0.139 232.7)` |
| Ice (text, points) | `#f0f6fc` | `oklch(0.970 0.010 247.9)` |
| Slate (secondary) | `#94a3b8` | `oklch(0.711 0.035 256.8)` |
| Deep blue (text on white) | `#0369a1` | `oklch(0.500 0.119 242.7)` |
| Mid cyan (both themes) | `#0891b2` | `oklch(0.609 0.111 221.7)` |

Neon cyan and sky are for dark backgrounds only. On white, use the marks inside their dark tile.

## Type

Space Grotesk (SIL Open Font License), Bold and Medium. All lettering in the graphics is converted to paths, so no font is loaded. Category icons carry no text. In HTML, fall back to `system-ui, sans-serif`.

## Space and size

- Clear space: one quarter of the mark's height on every side.
- Minimum: mark 16 px, lockup 160 px wide, category icons 16 px (drawn on a 24 px grid).

## Do and don't

- Do keep the tile dark, and keep both axes "smaller is better" in any staircase.
- Do draw staircases from the real example points.
- Don't recolour, stretch, rotate or add effects to the marks.
- Don't place `logo.png` (light lettering) on a light background; use `logo-light.png`.
- Don't use the organisation mark for a single explainer.

## Files

In `docs/assets/`:

- `logo.svg`, `logo-dark.svg`, `logo-light.svg`, `logo.png`, `logo-light.png`
- `icon.svg`, `icon-512.png`, `icon-192.png`, `apple-touch-icon.png`, `favicon-32.png`, `favicon.ico`
- `hero.svg`, `hero.png` (README banner)
- `og.svg`, `og.png` (site social card)
- `icons/`: `optimization`, `economics`, `algorithms`, `geometry`, `probability`, `linear-algebra`, `calculus`, `graph-theory`, `model`, `figure`, `widget`, `video`, `research`, `skill` (all `.svg`, `currentColor`)

In `Pareto-Boundary/assets/`: `icon.svg`, `og.svg`, `og.png`.

In the organisation profile repository, `profile/assets/`: `avatar.svg`, `avatar.png`, `banner.svg` (self-contained dark card for both themes), `divider.svg`, `glyph-explain.svg`, `glyph-model.svg`, `glyph-prove.svg`, `glyph-build.svg`.

# Figure notes (for the next figure builders)

Run from the repo root: `node Pareto-Boundary/figures/fig1-corner-test.mjs` (add `--light`). Output goes to
`figures/dist/`. `kit.mjs` finds the anatomy skill (`ANATOMY_HOME` or the usual skill folders).

## Bench API (`bench.mjs`)
- `UNIT` = 20. `worldOf([cost, time], z)` = `[cost*20, -time*20, z]`: cost runs right and down, time up and away.
  The ideal corner is world (0, 0), on the left of the picture.
- `VIEW` (600 x 400), `projectionOf(k)` (azimuth 52, elevation 40). Use both unchanged so the figures match.
- `Z`: flange top 1.6, stem top 14, head top 20 (the dominator cap reaches 22.4).
- `EDGE`: data square x 0..200, y -200..0; board; ruler strips at y 7..15 (cost) and x -15..-7 (time);
  free tool bands y 17..32 (near) and x -34..-17 (far). The datum stop occupies x -5..16, y -16..5.5, z 0..7.
- `benchOf(k, P)` -> `{ back, rings, flanges, pins: [{ id, at, world, depth, stem, head }] }`, pins far to near.
- `setPinState(root, id, "idle"|"selected"|"dominator"|"optimal")`: self-contained, inline with `.toString()`.

## Painter's-order slots
1. `back`, `rings`, `flanges`
2. tool parts on the far side of the data square
3. pin stems interleaved with low tool parts (z between 1.6 and 14)
4. all pin heads
5. whatever is above z 20, or nearer than the data square

Low parts never hide a head, so only stems need sorting. For a box-shaped tool part, decide "pin before or
after" by which side of the part the pin is on (see `slotOf`), not by centre depth. A straight edge at an
angle (Fig 2) is a separating line too: sign of `w1*cost + w2*time - c` picks the slot. In the live code,
re-append stem nodes into slot `<g>`s only when the assignment changes.

## Embedding contract
- `fragment.html` is `<div class="iso" data-figure="NAME">card</div>`; set `data-theme="light"` on that same
  element (the inner `.iso` resets the tokens, so a theme on an ancestor alone does nothing).
- `live.js` is one ES module: kit via `kitScript()`, the model file wrapped in an IIFE, `toString()`ed
  functions, data as JSON. It queries only inside its root and skips roots with `data-mounted`.
- `dist/iso.css` is `ISO_CSS` plus the stage focus ring and phone rule. All figure scripts write the same text,
  so copy that block if yours writes it.
- No SVG ids yet. If you add a clipPath or gradient, prefix the id with the figure name.

## Kit gotchas
- `topTicks(from, to, step, every, edge, ...)` grows from `edge` toward +y (or +x with `"y"`). Put `edge` on the
  strip's edge or the line check reports every tick as floating.
- `extrude(..., { convex: false })` on a small L drew badly; two `slabOf` bars read better.
- Lit (`data-lit`) and `hi` look nearly alike on small parts, so the optimal pin also gets a solid disc.
- A function sent to the page with `toString()` cannot see imports or module constants: pass them in.
- An overhead gantry would put parallax between tool and pins. Keep the tool low, under the heads.

## Verify (both themes)
```sh
F=Pareto-Boundary/figures; A=$ANATOMY_HOME/scripts
node $F/fig1-corner-test.mjs && node $F/fig1-corner-test.mjs --light
node $A/lines.mjs $F/dist/fig1-corner-test.html --out $F/shots/lines-dark.png     # line ends: 0
node $A/lines.mjs $F/dist/fig1-corner-test-light.html --out $F/shots/lines-light.png
node $A/capture.mjs $F/dist/fig1-corner-test-light.html --out $F/shots/phone.png --width 390
node $A/drive.mjs $F/dist/fig1-corner-test.html --actions $F/verify-fig1-zoom.json    # 4x to 8x close-ups
node $A/drive.mjs $F/dist/fig1-corner-test-light.html --actions $F/verify-fig1-motion.json  # tour sheet, hover
```

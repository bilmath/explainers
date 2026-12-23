# Figures

Interactive isometric SVG drawings in which a physical instrument acts out the mathematics. All three
stand on one shared pegboard with the twelve options as pins.

| Figure | Instrument | Shows |
|---|---|---|
| `fig1-corner-test` | A try square on two carriages | Dominance |
| `fig2-straightedge` | A pivoting straightedge | The weighted sum |
| `fig3-fence` | A fence and a pusher bar | The epsilon-constraint |

## Files in `Pareto-Boundary/figures/`

| File | Role |
|---|---|
| `kit.mjs` | Finds the installed anatomy skill and loads its drawing kit |
| `bench.mjs` | The shared board, pins, camera and data-to-drawing mapping |
| `figN-*.mjs` | One script per figure |
| `verify-*.json` | Browser actions for close-up and motion checks |
| `dist/` | Generated output, committed |
| `NOTES.md` | Bench API, drawing order, pitfalls |

## Contract

See the [embedding contract](architecture.md#figure-embedding-contract). Because `dist/` is committed,
the page and site build without the anatomy skill.

## Verify

Set `ANATOMY_HOME` to the skill folder. For Figure 1:

```sh
F=Pareto-Boundary/figures; A=$ANATOMY_HOME/scripts
node $F/fig1-corner-test.mjs && node $F/fig1-corner-test.mjs --light
node $A/lines.mjs $F/dist/fig1-corner-test.html --out $F/shots/lines-dark.png
node $A/lines.mjs $F/dist/fig1-corner-test-light.html --out $F/shots/lines-light.png
node $A/capture.mjs $F/dist/fig1-corner-test-light.html --out $F/shots/phone.png --width 390
node $A/drive.mjs $F/dist/fig1-corner-test.html --actions $F/verify-fig1-zoom.json
node $A/drive.mjs $F/dist/fig1-corner-test-light.html --actions $F/verify-fig1-motion.json
```

The line check must print `line ends: 0` and the console must be clean. Then look at the pictures; a
passing line check does not show that a drawing reads well.

## Known limits

- Rebuilding needs the external anatomy skill.
- The bench assumes two objectives, both minimised.

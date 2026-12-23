# The truth model

The one place where definitions and example numbers live. Pure JavaScript, no DOM, no dependencies,
so it runs in Node and in the browser.

## Files

| File in `Pareto-Boundary/model/` | Content |
|---|---|
| `pareto.mjs` | The functions |
| `data.mjs` | `OBJECTIVES`, `OPTIONS`, `REFERENCE`, `FACTS`, and `SENSE`, `POINTS`, `IDS` |
| `pareto.test.mjs` | Tests, using `node:test` |

## Functions

| Group | Exports |
|---|---|
| Dominance | `orient`, `dominates`, `strictlyDominates`, `dominatorsOf`, `dominatedBy` |
| Frontier | `frontier` (any number of objectives), `frontier2D`, `weaklyEfficient`, `ranks` |
| Reference points and shape | `ideal`, `nadir`, `staircase`, `hypervolume2D` |
| Choosing one option | `weightedSum`, `weightSweep2D`, `supported2D`, `unsupported2D`, `epsilonConstraint`, `chebyshev` |
| Many objectives | `expectedFrontierSize`, `randomSource`, `randomPoints` |
| Worked problems | `schaffer` (a smooth frontier), `edgeworth` (two people, two goods) |

## Contract

- A point is an array of objective values. `sense` is an array of `"min"` or `"max"`; by default every
  objective is minimised.
- Functions that pick or list options return **indices** into the input array, not names. Map them
  through `IDS`.
- `epsilonConstraint` returns `-1` when no option meets the cap.
- Anything quoted about the example is listed in `FACTS` and proved by a test.

## Verify

```sh
node --test Pareto-Boundary/model/*.test.mjs
```

The tests also compare the two frontier algorithms on random inputs, check the closed forms for the
smooth problem and the exchange economy, and check the expected-size formula by simulation.

## Known limits

- `frontier2D`, `weightSweep2D`, `supported2D`, `unsupported2D`, `staircase` and `hypervolume2D` work
  for two objectives only.
- `frontier` compares pairs of points, which is fine for small sets and slow for very large ones.
- The example data is illustrative, not measured.

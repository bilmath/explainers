# Purpose

## Who this is for

- **Readers** from advanced high school to early graduate level who want to understand one concept by
  handling it.
- **Authors** who want to add an explainer without the text, pictures and video drifting apart.

## What an explainer must do

- Define the concept exactly, with a source for each outside claim.
- Show it on one small running example that contains every case the text names, including the
  counterexample to the most tempting wrong belief.
- Let the reader change something and see what follows.
- Still be readable with JavaScript off, by keyboard, and without relying on colour.

## Principles

1. **Truth model first.** The model is a pure program that holds the definitions and the example data.
   No statement about the example may give a number the model does not compute. Its tests pass before
   any visual work starts.
2. **One convention per concept.** For example "smaller is better on both axes", declared in
   `model/data.mjs` and read from there.
3. **No dependencies in the pages.** Static HTML, CSS and ES modules: no framework, bundler, CDN, web
   font or analytics. The one bundled piece of code is the Markdown viewer of the documentation hub.
4. **Accessibility is part of done.** Keyboard operation, visible focus, live readouts in words,
   reduced motion, forced colours, and meaning never carried by colour alone.
5. **Sources for every outside claim.** A claim the research marks as unverified is left out or hedged
   the same way.

## The maths of the Pareto explainer

Take $k$ objectives, all to be minimised. Option $x$ has scores $f_1(x), \dots, f_k(x)$.

**Dominance.** $a$ dominates $b$ when $a$ is no worse everywhere and better somewhere
([Emmerich and Deutz](https://arxiv.org/pdf/2407.00359)):

$$
f_i(a) \le f_i(b) \text{ for all } i, \qquad f_j(a) < f_j(b) \text{ for at least one } j.
$$

**Pareto optimal.** An option is Pareto optimal when no available option dominates it. It is *weakly*
Pareto optimal when no option is strictly better on every objective.

**Pareto frontier** (also front or boundary). The score vectors of all Pareto optimal options
([MathWorld](https://mathworld.wolfram.com/ParetoOptimum.html),
[Wikipedia](https://en.wikipedia.org/wiki/Pareto_frontier)).

**Weighted sum.** Choose weights $w_i \ge 0$ and minimise

$$
\sum_{i=1}^{k} w_i \, f_i(x).
$$

With all weights positive, a minimiser is Pareto optimal
([Ehrgott](https://www.lamsade.dauphine.fr/~projet_cost/ALGORITHMIC_DECISION_THEORY/pdf/Ehrgott/HanLecture1_ME.pdf)).
The converse needs convexity: a Pareto optimal point lying in a dent of the frontier is chosen by no
weights. Such a point is called *unsupported*
([Könen and Stiglmayr](https://arxiv.org/pdf/2501.13842)).

**Epsilon-constraint.** Minimise one objective while capping the others:

$$
\min f_1(x) \quad \text{subject to} \quad f_j(x) \le \varepsilon_j \text{ for } j \ne 1.
$$

It needs no convexity, and suitable caps reach every efficient (Pareto optimal) point
([Ehrgott](https://www.lamsade.dauphine.fr/~projet_cost/ALGORITHMIC_DECISION_THEORY/pdf/Ehrgott/HanLecture1_ME.pdf)).

## The running example

Twelve options, A to L, each with a cost (in hundreds of dollars) and a time (in hours), smaller being
better for both. The numbers are made up for teaching. The facts below are the `FACTS` object in
[`model/data.mjs`](../Pareto-Boundary/model/data.mjs), each proved by a test.

| Fact | Value |
|---|---|
| Frontier | A, B, C, D, E, F |
| Frontier points no weighted sum finds | C |
| Weakly Pareto optimal but not Pareto optimal | I |
| Layers when the frontier is repeatedly removed | A to F, then G to J, then K and L |
| Ideal point: best value of each objective separately | (1.0, 1.0) |
| Nadir point: worst value of each objective on the frontier | (9.2, 9.0) |
| Weighted-sum winner as the weight on cost grows from 0 to 1 | F, E, D, B, A |
| Weights on cost at which the winner changes | 3/14, 7/17, 7/13, 5/7 |
| Hypervolume (area dominated) up to the reference point (10, 10) | 52.53 |

A cap of 6 on time, minimising cost, picks C. The research behind the explainer is in
[the report](<../reports/Pareto optimum and Pareto frontier.md>), which ends with a table of items
that are still unverified.

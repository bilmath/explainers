---
name: math-anatomy-figures
description: Use when making an isometric anatomy figure, instrument-style diagram or interactive drawing that explains a MATH or operations-research concept (definition, theorem, algorithm, method). Triggers include "make a figure for this concept", "show how this theorem works", Pareto dominance or frontier, weighted sum, epsilon-constraint, convex hull, gradient descent, linear programming or simplex, eigenvectors, derivatives, Bayes' rule, or adding another figure to an existing math series.
---

# Math anatomy figures

A figure is a physical instrument whose mechanism IS the mathematics. Craft, the kit and its checks come from
the `anatomy` skill (github.com/wheresryan22/anatomy; `npx skills add wheresryan22/anatomy`). Read it first.
This skill adds only what is particular to math.

## 1. Truth model first
Write (or find) a pure module, no DOM, with the definitions as functions and the running example as data, and
test it. Every number, lit part, readout and caption claim is computed from it, at build time and in the page.
Never type a result by hand. If a figure and the model disagree, fix the model or the figure, not the text.
Choose example data that shows every case (a tie, a boundary case, the counterexample).

## 2. Turn the statement into a mechanism
Ask: what are the variables (axes, dials), what is the condition (a jaw, stop, blade, fence that physically
enforces it), and what is the answer (the one lit part)? Moving the control must be the quantifier or parameter.

| Concept | Instrument | What the motion means |
|---|---|---|
| Pareto dominance | try square on two edge carriages over a pegboard | the corner is "no worse on both"; an empty corner lights the pin |
| Weighted sum | straightedge on a protractor head, sliding from the ideal corner | tilt is the weights; first pin touched wins |
| Epsilon-constraint | a fence capping one axis, a pusher bar sweeping the other | fence position is epsilon; first contact is the optimum |
| Convex hull | rubber band on a winder around nails | taut band touches exactly the hull vertices |
| Gradient descent | a ball on a turned surface, with a step-length screw | screw is the learning rate; too long overshoots |
| Linear programming, simplex | rails as constraint fences, a follower pin riding vertex to vertex, a level for the objective | each click is one pivot |
| Eigenvectors | a pantograph or linkage that maps a pointer to its image | pointer and image line up only along eigenvectors |
| Derivative | a two-point caliper whose tips close on a cam, needle on a slope dial | closing the tips takes the limit |
| Bayes' rule | a balance of sliding partitions in a tray of beads | the evidence gate removes beads; the ratio left is the posterior |
| Central limit theorem | Galton board with a ruler rail | rows are the number of summed terms |

Reject a mapping if the reader must be told what a part stands for, or if the motion is only decoration.
Check that nothing false is implied: a physical band cannot show an unsupported point, a ball cannot show a
non-convex case it would not roll through.

## 3. Keep positions readable
Isometric height shifts things on screen. Put measuring tools low (below the subject's tops) or in the same
plane as the values, mount them on edge rails instead of an overhead gantry, and put rulers at the edges the
tool rides so the carriages read the numbers. Dominance, membership and activity must be readable without
colour (ring, cap, solid disc).

## 4. A series shares one bench
One module for the table, axes, data points, camera and data-to-world mapping, containing nothing about any
tool. Each figure imports it and adds one instrument. Document painter's-order slots there. Separate each
tall subject into floor, stem and head layers so a low tool only has to be sorted against the stems, by the
side of the tool the point lies on (a separating line), not by centre depth.

## 5. Several figures on one page
Each build writes: `NAME.fragment.html` = `<div class="iso" data-figure="NAME">card</div>` (no style, script or
baked theme); `NAME.live.js` = one ES module that mounts on `[data-figure="NAME"]` and queries only inside it;
one shared `iso.css`; standalone dark and light pages made from the same two files.
- Light theme is `data-theme="light"` on the `.iso` element itself.
- Inline the kit with `kitScript()`, the model file wrapped in an IIFE (names clash with the kit otherwise),
  and shared geometry with `Function.prototype.toString()`; such functions take everything as arguments.
- Prefix any SVG id with the figure name.

## 6. Find the kit without hard-coded paths
A small `kit.mjs`: `ANATOMY_HOME`, else the first of `~/.agents/skills/anatomy`, `~/.claude/skills/anatomy`,
`<repo>/.claude/skills/anatomy` that has `kit/iso-kit.mjs`; export the kit, `kitScript` and the script paths;
fail with the install command.

## 7. Gates (all before reporting)
- Model tests pass.
- `lines.mjs` prints `line ends: 0` on the dark and light pages; `lines.mjs`/`capture.mjs` show a clean console.
- Readouts for a few cases (including ties and the boundary case) match the model.
- Read every PNG: desktop, 390 px wide, 4x to 8x close-ups of each junction in both themes, a slowed contact
  sheet of the motion, reduced motion, keyboard and pointer.

## 8. Pitfalls met
- Ruler ticks rooted in mid-strip: the line check fails them all. Root on the strip edge.
- A concave `extrude` of a small L looks broken; use two bars.
- `lit` and `hi` edges look alike on small parts: give the answer a second mark.
- A point exactly on a boundary (tie) must sit inside the tool's inner edge by more than its stem radius.
- `drive.mjs --theme` does not switch a built page; capture the `-light.html` file.

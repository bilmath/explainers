# Pareto frontiers: applications, teaching, visualization, misconceptions

Research date: 2026-12-23. "Illustrative" marks made-up numbers. "Computed" marks dominance results calculated for these notes from the cited data.

## Q1. Real applications with numbers or published cases

### Takeaway
The best verifiable cases are the EfficientNet accuracy-vs-FLOPs table, torchvision's model table, the 1974 Motor Trend cars data, LLM Arena's price-vs-score chart, a power-system cost-vs-emissions result, and Shoval et al.'s biological "triangles".

### Cited Findings
**Machine learning**
- EfficientNet Table 2 (ImageNet top-1, params, FLOPs): B0 77.1%/5.3M/0.39B; B1 79.1%/7.8M/0.70B; B2 80.1%/9.2M/1.0B; B3 81.6%/12M/1.8B; B4 82.9%/19M/4.2B; B5 83.6%/30M/9.9B; B6 84.0%/43M/19B; B7 84.3%/66M/37B — [Tan & Le 2019](https://arxiv.org/pdf/1905.11946)
- Comparators in the same table: ResNet-50 76.0%/26M/4.1B; DenseNet-169 76.2%/14M/3.5B; ResNet-152 77.8%/60M/11B; Inception-v4 80.0%/48M/13B; SENet 82.7%/146M/42B; NASNet-A 82.7%/89M/24B; GPipe 84.3%/557M — [Tan & Le 2019](https://arxiv.org/pdf/1905.11946)
- Accuracy vs fairness: the "fairness Pareto frontier" is the best accuracy a classifier can reach under a group-fairness constraint for a given data distribution — [The Fairness-Accuracy Pareto Front](https://ar5iv.labs.arxiv.org/html/2008.10797); [2310.12785](https://arxiv.org/pdf/2310.12785)
- A 2024 study on COMPAS, Adult and LSAC reports that common fair classifiers fall short of the optimal trade-off — [2409.17643](https://arxiv.org/pdf/2409.17643)

**LLM cost vs quality (volatile; date-stamp it)**
- Arena's text leaderboard has a "Pareto frontier" chart of Arena score vs median cost per task (log or linear cost axis). As fetched, dated Dec 21, 2026, frontier entries included GPT-6.3 Astra (Max) 1552 at $0.18; Gemini 4 Carbon (High) 1528 at $0.09; Gemini 4 Argon (High) 1523 at $0.04; Muse Spark 1.3 (Max) 1498 at $0.02; Gemini 3.8 Flash (High) 1497 at $0.01; MiMo-V2.6-Pro 1481 at $0.01; DeepSeek-V4-Flash 1436 at $0.01; Granite 4.1 8B 1305 at $0.01 — [Arena](https://arena.ai/leaderboard/text). Verify on the live page before publishing; values were extracted by a small summarizing model, and prices are rounded.

**Cars (fuel economy vs acceleration)**
- R's `mtcars` comes from the 1974 *Motor Trend* magazine: 32 cars (1973–74 models), with mpg and qsec (quarter-mile time, s) — [R documentation](https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/mtcars.html)

**Finance**
- Markowitz, "Portfolio Selection", *Journal of Finance* 7(1):77–91 (1952): an E-V (expected return, variance) combination is efficient if no other gives higher E for the same or lower V, or lower V for the same or higher E — [paper copy](https://www.math.hkust.edu.hk/~maykwok/courses/ma362/07F/markowitz_JF.pdf)

**Energy and policy**
- A power-system expansion study for Europe and North Africa: the minimum life-cycle GHG system cost about 63% more than the cost-optimal one and cut life-cycle GHG emissions by about 82% — [search hit, likely MPRA paper 115504](https://mpra.ub.uni-muenchen.de/115504/1/MPRA_paper_115504.pdf). The number came from a search summary; confirm which document and its wording before quoting.
- With cost and emissions as objectives, the slope of the Pareto front corresponds to the marginal CO2 abatement cost — [search results incl. arXiv 1804.06464](https://arxiv.org/pdf/1804.06464) (same caveat on exact source).

**Drug discovery / materials**
- Fromer & Coley (2022 review): scalarization reduces the problem to single-objective form but limits exploration of trade-offs; they argue Pareto optimization is the most robust approach to multi-objective molecular discovery. Example tension: higher target potency versus selectivity — [arXiv 2210.07209](https://arxiv.org/pdf/2210.07209)
- Materials selection uses Ashby strength-vs-density charts with constant-performance lines, e.g. index σ_y^(2/3)/ρ for a light strong cantilever — [UIUC ME598 slides](https://courses.grainger.illinois.edu/me598dm/sp2020/4.selection.pdf). These slides were not shown to use the word "Pareto".

**Operations research**
- Project crashing (time vs cost) is a decades-old textbook LP; there is a teaching article with a spreadsheet — [INFORMS Trans. on Education](https://pubsonline.informs.org/doi/pdf/10.1287/ited.2019.0236)
- Other documented cases: paper-mill design (capital cost, quality variation, break time), airfoil and chip design, human–robot task allocation (time vs ergonomics), infrastructure inspection (coverage vs time and cost) — [Wikipedia MOO](https://en.wikipedia.org/wiki/Multi-objective_optimization)

**Biology**
- Shoval, Sheftel, Shinar, Hart, Ramote, Mayo, Dekel, Kavanagh & Alon, "Evolutionary trade-offs, Pareto optimality, and the geometry of phenotype space", *Science* 336:1157–1160 (2012), DOI 10.1126/science.1217405: best-trade-off phenotypes are weighted averages of archetypes (task specialists); two tasks give a line segment, three a triangle (supported with morphology studies incl. Darwin's finches), four a tetrahedron — [HUJI record](https://cris.huji.ac.il/en/publications/evolutionary-trade-offs-pareto-optimality-and-the-geometry-of-phe/) (read via search summary; direct fetch gave 403)
- The straight-edge result assumes one archetype per task and performance falling with the same distance measure. A follow-up finds edges generally curve; a 108-species bat wing dataset fits a triangle with hyperbolic edges — [PMC3686184](https://pmc.ncbi.nlm.nih.gov/articles/PMC3686184)

### Inferences
- "Slope of the frontier = price of one objective in units of the other" is a strong, concrete idea for the advanced audience (abatement cost).
- Teach Shoval as a model with assumptions, not as a law: the frontier there lives in trait (decision) space, which is also a useful contrast with the usual objective-space picture.

### Gaps
- No verified worked numbers for potency-vs-toxicity, aircraft weight/strength/fuel, or EPA fuel economy (fueleconomy.gov showed a maintenance page).
- No verified Markowitz numeric portfolio; make any two-asset example illustrative.

## Q2. Everyday teaching example, and plottable datasets

### Takeaway
The canonical example is the database "skyline" hotel search: cheap and close to the beach. Three ready datasets follow: ML models (real), cars (real, historical), hotels (illustrative).

### Cited Findings
- Börzsönyi, Kossmann & Stocker, "The Skyline Operator" (ICDE 2001): "a hotel might be interesting for somebody traveling to Nassau if no other hotel is both cheaper and closer to the beach"; example: a $50 hotel 0.8 miles away dominates a $100 hotel 1.0 miles away — [paper](https://www.cs.ucr.edu/~ravi/CS236Papers/skyline-operator.pdf)
- Same paper: however you weigh price and distance (any monotone score), your favourite is on the skyline, and every skyline point is the favourite under some monotone score; the skyline contains no hotel that is "nobody's favorite". It also uses the Manhattan building skyline as the visual metaphor — [paper](https://www.cs.ucr.edu/~ravi/CS236Papers/skyline-operator.pdf)

**Dataset A: ImageNet models (real)**, maximize Acc@1, minimize GFLOPs — [torchvision table](https://docs.pytorch.org/vision/stable/models.html) (V1 weights)

| Model | Acc@1 % | GFLOPs | Params M | Non-dominated (acc vs GFLOPs, computed) |
|---|---|---|---|---|
| MobileNetV3-Small | 67.668 | 0.06 | 2.5 | yes |
| MobileNetV3-Large | 74.042 | 0.22 | 5.5 | yes |
| SqueezeNet 1.1 | 58.178 | 0.35 | 1.2 | no |
| EfficientNet-B0 | 77.692 | 0.39 | 5.3 | yes |
| AlexNet | 56.522 | 0.71 | 61.1 | no |
| GoogLeNet | 69.778 | 1.5 | 6.6 | no |
| ResNet-18 | 69.758 | 1.81 | 11.7 | no |
| DenseNet-121 | 74.434 | 2.83 | 8.0 | no |
| ResNet-50 | 76.13 | 4.09 | 25.6 | no |
| EfficientNet-B4 | 83.384 | 4.39 | 19.3 | yes |
| ConvNeXt-Tiny | 82.52 | 4.46 | 28.6 | no |
| ResNet-152 | 78.312 | 11.51 | 60.2 | no |
| VGG16 | 71.592 | 15.47 | 138.4 | no |

- Computed: switching the cost axis to parameters gives the frontier {SqueezeNet 1.1, MNv3-Small, EfficientNet-B0, EfficientNet-B4}. SqueezeNet joins and MNv3-Large drops out. This is a good "the frontier depends on which objectives you choose" demo.

**Dataset B: 12 cars from mtcars (real, 1974)**, maximize mpg, minimize quarter-mile seconds — [R documentation](https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/mtcars.html); values from the [Rdatasets CSV](https://raw.githubusercontent.com/vincentarelbundock/Rdatasets/master/csv/datasets/mtcars.csv)

| Car | mpg | qsec | Status (computed) |
|---|---|---|---|
| Ford Pantera L | 15.8 | 14.50 | frontier |
| Ferrari Dino | 19.7 | 15.50 | frontier, unsupported |
| Mazda RX4 | 21.0 | 16.46 | frontier, unsupported |
| Porsche 914-2 | 26.0 | 16.70 | frontier, unsupported |
| Lotus Europa | 30.4 | 16.90 | frontier |
| Toyota Corolla | 33.9 | 19.90 | frontier |
| Duster 360 | 14.3 | 15.84 | dominated (Pantera) |
| Merc 450SL | 17.3 | 17.60 | dominated (Mazda) |
| Datsun 710 | 22.8 | 18.61 | dominated (Porsche) |
| Hornet 4 Drive | 21.4 | 19.44 | dominated (Porsche) |
| Merc 230 | 22.8 | 22.90 | dominated (Porsche) |
| Honda Civic | 30.4 | 18.52 | dominated (Lotus: same mpg, faster) |

- "Unsupported" = no linear weighting of the two objectives picks it (computed by sweeping weights). This is a real-data demonstration of the weighted-sum blind spot. In the full 32-car set, Fiat 128 also joins the frontier and is unsupported.

**Dataset C: hotels (ILLUSTRATIVE, invented)**, minimize price and distance

| Hotel | A | B | C | D | E | F | G | H | I | J |
|---|---|---|---|---|---|---|---|---|---|---|
| $/night | 60 | 70 | 85 | 95 | 110 | 130 | 150 | 175 | 190 | 230 |
| km to beach | 3.0 | 2.2 | 2.5 | 1.4 | 1.8 | 1.1 | 0.9 | 0.3 | 0.6 | 0.1 |
| frontier | yes | yes | no (B) | yes | no (D) | yes | yes | yes | no (H) | yes |

- Computed: F and G are on the frontier but no weighted sum selects them.

### Inferences
- Hotels work because both objectives are felt, the conflict is intuitive, "cheaper AND closer" states dominance in one breath, and there is a citable origin. Its weak point is that "lower is better on both axes" puts the frontier at lower-left, so always draw a "better" arrow.
- Cars and ML plots mix max and min objectives, so the frontier sits upper-left or upper-right. Offer a toggle or keep one orientation per lesson.
- A quarter-mile time is a proxy for acceleration; label the axis as such.

### Gaps
- No source quantifying which example is most used in teaching. "Most used" cannot be claimed; hotels/skyline is the canonical example in the database literature only.

## Q3. How good explainers visualize it

### Takeaway
Use a scatter with shaded dominance regions and a staircase for finite sets, a smooth curve only for continuous feasible sets, and parallel coordinates or pairwise scatter for more than three objectives. I found no standout beginner interactive explainer.

### Cited Findings
- Standard figure: for minimization, point C is dominated by both A and B, which lie on the frontier — [Wikipedia Pareto front](https://en.wikipedia.org/wiki/Pareto_front)
- Finite point sets have a front drawn as a rectilinear staircase — [arXiv 2101.06079](https://arxiv.org/pdf/2101.06079); the dominated region is shaded grey in the [pareto library docs](https://alandefreitas.github.io/pareto/front-container/front-concept/)
- Scatter plots serve only 2–3 objectives; parallel coordinates are the most common technique beyond that — [Gao, Nie & Li survey](https://arxiv.org/pdf/1903.01768)
- A radar chart is a polar form of parallel coordinates; axis order can affect interpretation — [search results incl. arXiv 1705.00368](https://arxiv.org/pdf/1705.00368v1.pdf)
- Decision-support visuals (parallel coordinates, pairwise scatter, heat maps, radar) are surveyed in [What Lies beyond the Pareto Front?](https://arxiv.org/pdf/2311.11288)
- PAVED is an interactive Pareto-front visualization tool for engineering design (Cibulski et al. 2020) — [Computer Graphics Forum](https://onlinelibrary.wiley.com/doi/full/10.1111/cgf.13990)
- Good lecture material: [MIT OCW 16.888 lecture 15](https://ocw.mit.edu/courses/ids-338j-multidisciplinary-system-design-optimization-spring-2010/4f69df56d2573e66f7c0841d062b6a3a_MITESD_77S10_lec15.pdf) (weighted-sum failure in pictures, utopia point); [Boyd & Vandenberghe §4.7](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf) (Fig. 4.9: achievable set, supporting lines, a Pareto point scalarization cannot find); [Miettinen slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf)
- Short beginner-level post: [The Geometry of Good Enough (Medium)](https://medium.com/@AdithyaGiridharan/the-geometry-of-good-enough-understanding-the-pareto-front-e5189476862d) (seen only in search summary; quality not vetted)

### Inferences (design recommendations, not sourced findings)
- Interaction sequence: hover a point to show its "better-than-me" quadrant (empty means non-dominated); peel dominated points; draw the staircase; then add a weight slider as a sliding tangent line that visibly never touches unsupported points.
- Do not join discrete options with a smooth curve or straight diagonals: that implies options that do not exist.
- Avoid radar-polygon area as a quality cue; it depends on axis order.
- For video: cone attached to a moving point; front "shrink-wrapping" the data; a rotating 3D surface only briefly, followed by pairwise projections.

### Gaps
- No well-regarded interactive explainer or educational video was identified or evaluated.

## Q4. Common misconceptions, with correct statements

### Takeaway
All nine can be corrected with a definition plus one picture. Numbers 5, 7 and 9 have especially good sources.

### Cited Findings
**1. "Pareto optimality = the 80/20 rule."** Correct: they are different ideas sharing a name. The 80/20 principle is an empirical concentration pattern, only tangentially related to Pareto efficiency — [Wikipedia Pareto principle](https://en.wikipedia.org/wiki/Pareto_principle). Juran popularized the label and later wrote a "mea culpa" about it — [Juran, "The Non-Pareto Principle"](https://www.juran.com/wp-content/uploads/2021/03/The-Non-Pareto-Principle-1974.pdf)

**2. "Optimal means best or fair."** Correct: it only means no one/no objective can be improved without worsening another. Giving half a pie each to two people and nothing to a third is Pareto efficient yet inequitable — [Wikipedia Pareto efficiency](https://en.wikipedia.org/wiki/Pareto_efficiency)

**3. "There is one Pareto optimum."** Correct: there is generally a set, often many or infinitely many values — [Boyd & Vandenberghe §4.7.3](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf); it can be nonconvex and disconnected — [Miettinen slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf). (When one point is best on every objective, the set is that single point; this is the non-conflicting case.)

**4. "Every boundary point of the feasible set is Pareto optimal."** Correct: only the part of the boundary facing the "better" direction with no dominating point qualifies. Pareto values lie on the boundary, but not conversely — [Boyd §4.7.3](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf). Nonconvex regions have boundary stretches that are dominated — [MIT lecture 15](https://ocw.mit.edu/courses/ids-338j-multidisciplinary-system-design-optimization-spring-2010/4f69df56d2573e66f7c0841d062b6a3a_MITESD_77S10_lec15.pdf). Flat edges can be only *weakly* Pareto optimal (no point strictly better in all objectives) — [MathWorld](https://mathworld.wolfram.com/ParetoOptimum.html)

**5. "Sweeping weights finds every Pareto point."** Correct: only supported points (on the convex hull). Nonconvex parts are unreachable and smaller weight steps do not help; even weight spacing also does not give even point spacing — [MIT lecture 15](https://ocw.mit.edu/courses/ids-338j-multidisciplinary-system-design-optimization-spring-2010/4f69df56d2573e66f7c0841d062b6a3a_MITESD_77S10_lec15.pdf). For convex problems weights recover essentially all of them — [Boyd §4.7.4](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf). Also, zero weights can return weakly optimal points — [Miettinen slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf). ε-constraint can reach any Pareto point "with some effort" — same slides. Source for the classic geometric critique: Das & Dennis 1997 (not read directly).

**6. "Moving along the frontier is a Pareto improvement."** Correct: a Pareto improvement makes something better and nothing worse; between two frontier points each is better on something and worse on something, so it is a trade-off. Follows from the definitions — [Wikipedia Pareto efficiency](https://en.wikipedia.org/wiki/Pareto_efficiency)

**7. "A dominated option is always a bad choice."** Correct: dominance is relative to the objectives in the model. Miettinen: focusing on the Pareto set and forgetting other solutions is acceptable only if we know there are no unexpressed or approximated objective functions — [Miettinen slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf). Analogy in statistics: admissibility alone does not make a rule good — [Wikipedia admissible decision rule](https://en.wikipedia.org/wiki/Admissible_decision_rule)

**8. "The frontier plot shows the designs" (objective vs decision space).** Correct: decisions x live in the feasible set S; the plot shows their objective vectors f(x) in Z. "Pareto set" (decisions) maps to "Pareto front" (objectives) — [Miettinen slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf). Note some sources use "Pareto set" and "front" interchangeably — [Wikipedia](https://en.wikipedia.org/wiki/Pareto_front)

**9. "More objectives make the frontier more informative."** Correct: with more objectives, ever more solutions are mutually non-dominated, so dominance filters less. Reported: almost all vectors non-dominated beyond about 10 objectives — [Ishibuchi et al. 2008](https://ci-labo-omu.github.io/assets/paper/pdf_file/multiobjective/CEC2008_Many_Objective_Final.pdf); probability analysis — [Allmendinger et al.](https://arxiv.org/pdf/2106.03275)

### Inferences
- Extra pitfalls worth showing: rounding or noise creates false ties and false dominance (Arena shows several models at "$0.01"); benchmark uncertainty makes small-margin dominance (EfficientNet-B4 vs ConvNeXt-Tiny, 4.39 vs 4.46 GFLOPs) fragile; a sample's non-dominated set is not the true frontier of all possible designs.
- Adding an objective never removes a strictly-unique non-dominated option from the frontier (ties aside); it typically adds more.

### Gaps
- No education-research study on which of these misconceptions learners actually hold. "Common" is editorial judgment.

## Q5. Choosing a point on the frontier

### Takeaway
The frontier removes clearly inferior options; choosing needs preference information from a decision maker.

### Cited Findings
- Roles: the decision maker expresses preferences and owns the final choice; the analyst handles the mathematics — [Miettinen slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf)
- Classes of methods: no-preference (neutral compromise, e.g. global criterion), a priori (preferences first; utility, lexicographic, goal programming), a posteriori (generate the set, then choose), interactive (iterate) — [Wikipedia MOO](https://en.wikipedia.org/wiki/Multi-objective_optimization); Miettinen's slides give the same four classes — [slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf)
- Ideal vector = best value of each objective (usually unattainable); nadir = worst values over the Pareto set (usually estimated); utopian = slightly better than ideal — [Wikipedia MOO](https://en.wikipedia.org/wiki/Multi-objective_optimization)
- Compromise programming / weighted metrics: minimize distance to the ideal; the weighted Chebyshev (L∞) form with a utopian vector can find any Pareto optimal point — [Miettinen slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf)
- Lexicographic: rank objectives, optimize in order — [Wikipedia MOO](https://en.wikipedia.org/wiki/Multi-objective_optimization)
- Knees: points where a small gain in one objective costs a large loss in another; Branke et al., "Finding Knees in Multi-objective Optimization", PPSN VIII, LNCS 3242:722–731 (2004). There is no unique definition — [search results incl. arXiv 2501.16993](https://arxiv.org/pdf/2501.16993)
- Why weights are hard: not easy to interpret (correlation, nonlinear effects), small changes can change the solution dramatically, even weights do not give even coverage — [Miettinen slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf)
- Decision making may aim at value maximization or satisficing; a Satisficing Trade-Off Method exists — [Miettinen slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf)

### Inferences
- TOPSIS ranks alternatives by closeness to an ideal and distance from an anti-ideal (standard background, not verified here).
- Knee and utopia-distance picks depend on axis scaling; show that rescaling or changing units can move the "best compromise", while the non-dominated set stays the same.
- Lexicographic choice on a frontier always lands at an extreme end.

### Gaps
- No primary source fetched for TOPSIS (Hwang & Yoon 1981) or for Simon's satisficing.

## Q6. Terminology map

### Takeaway
Many names for one dominance idea; the main traps are set vs front, and weak vs strict.

### Cited Findings
- Pareto optimal = Pareto efficient = non-dominated = noninferior; also vector, multicriteria, multiattribute optimization; bicriteria for two objectives — [Wikipedia MOO](https://en.wikipedia.org/wiki/Multi-objective_optimization)
- Pareto front = frontier = boundary = curve (and often "set") — [Wikipedia](https://en.wikipedia.org/wiki/Pareto_front)
- Economics: Pareto efficient; production-possibility frontier — [Wikipedia](https://en.wikipedia.org/wiki/Pareto_front)
- Convex optimization: Pareto optimal/efficient = minimal element w.r.t. a cone; "minimum" (beats all) differs from "minimal" (beaten by none); "efficient production frontier" — [Boyd & Vandenberghe](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf)
- Databases: skyline; computer science: maximum vector problem — [skyline paper](https://www.cs.ucr.edu/~ravi/CS236Papers/skyline-operator.pdf)
- Finance: efficient frontier — [Wikipedia MOO](https://en.wikipedia.org/wiki/Multi-objective_optimization)
- Statistics: admissible (no rule does at least as well everywhere and better somewhere) — [Wikipedia](https://en.wikipedia.org/wiki/Admissible_decision_rule)
- MathWorld: Pareto optimum (no y with all f_i(y) ≤ f_i(x) and one strict); weak Pareto optimum excludes only all-strict improvement (cites Luc 1989) — [MathWorld](https://mathworld.wolfram.com/ParetoOptimum.html)
- Hierarchy: weakly PO ⊇ PO ⊇ properly PO — [Miettinen slides](https://mcda-school18.tuc.gr/Slides/Miettinen2018.pdf)

### Inferences
- In the app, use "Pareto frontier" and "non-dominated" throughout and put synonyms in a glossary. "Trade-off curve/surface" is the plain-language alias.
- "Non-inferior" is associated with older engineering/water-resources literature (e.g. Cohon); not verified here.

### Gaps
- No source documenting field-by-field frequency of each term.

## Q7. Quotes and framing

### Takeaway
The skyline paper's "nobody's favorite" line and Sen's "perfectly disgusting" remark are the most memorable; the Sen wording has only second-hand support.

### Cited Findings
- "A society can be Pareto Optimal and still be perfectly disgusting." Amartya Sen, as recalled from a seminar in Ravi Kanbur's working paper "Pareto's Revenge" — [Kanbur, Cornell WP](https://ageconsearch.umn.edu/record/127065/files/Cornell_Dyson_wp0501.pdf). Attribute as "as recalled by Kanbur"; shorter variants on quote sites are unsourced.
- "the Skyline does not contain any hotels which are nobody's favorite" (scope: monotone preferences over the listed dimensions) — [Börzsönyi et al.](https://www.cs.ucr.edu/~ravi/CS236Papers/skyline-operator.pdf)
- "Although an outcome may be a Pareto improvement, this does not imply that the outcome is equitable." — [Wikipedia](https://en.wikipedia.org/wiki/Pareto_efficiency)

### Inferences
- Suggested framing: "The math throws out the options nobody should pick. It does not tell you which one you should." (Add: "given these objectives".)

### Gaps
- No verified primary-source quote from Pareto himself.

# Formal mathematics of Pareto optimality and the Pareto frontier

Convention: **MINIMIZE every objective** unless a line says MAXIMIZE. Problem: min F(x) = (f1(x),...,fm(x)), x in X ⊆ R^n; Y = F(X) ⊆ R^m is the feasible objective set.
Componentwise orders: a ≦ b means a_i ≤ b_i for all i; a ≤ b means a ≦ b and a ≠ b; a < b means a_i < b_i for all i ([Könen & Stiglmayr, Def. 1.2](https://arxiv.org/pdf/2501.13842)).

## What the named references say (MathWorld and Wikipedia)

### Takeaway
All four pages use the same "no worse everywhere, better somewhere" idea. MathWorld and Wikipedia MOO minimize; the economics page maximizes utilities. Naming differs: Wikipedia calls "Pareto set" a synonym of "front", while optimization texts separate the decision-space set from the objective-space front.

### Cited Findings
- MathWorld (minimization): x in K is a Pareto optimum if no y in K has f_i(y) ≤ f_i(x) for all i with strict inequality for at least one i. For a weak Pareto optimum the excluded improvement is f_i(y) < f_i(x) for every i (cites Luc 1989). — [MathWorld](https://mathworld.wolfram.com/ParetoOptimum.html)
- MathWorld's only theorem (Trung & Tuyen 2026): if K = {x : g_j(x) ≤ 0} is nonempty and all g_j, f_i are convex polynomials, the Pareto and weak Pareto solution sets are closed and each nonempty one is a strong deformation retract of K, hence contractible, even for unbounded K. A semialgebraic (non-polynomial-constraint) example has solution sets with two components although the objective values form one compact arc. — [MathWorld](https://mathworld.wolfram.com/ParetoOptimum.html), [arXiv 2612.03593](https://arxiv.org/abs/2612.03593) (very new preprint, Dec 2026; not independently checked)
- Wikipedia "Pareto frontier": "also called the Pareto front, Pareto set, Pareto boundary or Pareto curve", the set of all Pareto efficient solutions. A dominates B if A is no worse in every objective and better in at least one. — [Wikipedia](https://en.wikipedia.org/wiki/Pareto_frontier) (`/wiki/Pareto_front` redirects there)
- Its formula: f: X → R^m, X compact in R^n, Y = f(X), and P(Y) = { y' in Y : { y'' in Y : y'' ≻ y', y' ≠ y'' } = ∅ }, where y'' ≻ y' means y'' "is preferred to (strictly dominates)" y'. The direction (min or max) is left as "assumed known". Its main figure uses smaller-is-better. — [Wikipedia](https://en.wikipedia.org/wiki/Pareto_frontier)
- Same page, marginal rate of substitution (MAXIMIZE utilities): consumers i=1..m, goods j=1..n, z_i = f^i(x^i), Σ_i x^i_j = b_j. Lagrangian first-order conditions give f^i_{x^i_j} / f^i_{x^i_s} = μ_j/μ_s = f^k_{x^k_j} / f^k_{x^k_s}: at a Pareto optimum every consumer has the same MRS. (The page's displayed Lagrangian/derivatives have index typos; use the final ratio identity, not the intermediate lines.) — [Wikipedia](https://en.wikipedia.org/wiki/Pareto_frontier)
- Wikipedia "Pareto efficiency": a situation is Pareto efficient/optimal if no one can be made better off without making someone worse off (MAXIMIZE). Weak efficiency: no alternative makes everyone strictly better off. Example: Alice values two goods (10,0), George (5,5); utility profile (10,0) is weakly but not strongly efficient since (10,5) is feasible. It defines the "Pareto order" for minimization. — [Wikipedia](https://en.wikipedia.org/wiki/Pareto_efficiency)
- Wikipedia "Multi-objective optimization" (MINIMIZE, k≥2): x1 dominates x2 if ∀i f_i(x1) ≤ f_i(x2) and ∃i f_i(x1) < f_i(x2). x* is Pareto optimal if nothing dominates it; the set of Pareto optimal **outcomes** X* is the front/frontier/boundary. z^ideal_i = inf_{X*} f_i, z^nadir_i = sup_{X*} f_i, z^utop_i = z^ideal_i − ε (ε>0 small). The nadir is in practice only approximated. — [Wikipedia](https://en.wikipedia.org/wiki/Multi-objective_optimization)

### Inferences
- For an explainer, use "Pareto set" (decision space) vs "Pareto front" (objective space) and footnote that Wikipedia's frontier page treats them as synonyms.

### Gaps
- none material.

## Precise definitions

### Takeaway
Three nested notions: properly efficient ⊆ efficient ⊆ weakly efficient. "Set" lives in decision space, "front" in objective space.

### Cited Findings
- Dominance: y1 dominates y2 iff y1 ≤ y2 (∀i y1_i ≤ y2_i, ∃i strict). Strict dominance: y1 < y2 (all strict). Incomparable: neither weakly dominates the other. Y_N = {y in Y : no y' in Y dominates y} (non-dominated set = front); X_E = F^{-1}(Y_N) (efficient set). — [Emmerich & Deutz tutorial](https://arxiv.org/pdf/2407.00359)
- Efficient (Pareto optimal): no x with f(x) ≤ f(x*). Weakly efficient: no x with f(x) < f(x*). Images: non-dominated / weakly non-dominated points. — [Könen & Stiglmayr, Def. 1.3](https://arxiv.org/pdf/2501.13842)
- Properly efficient (Geoffrion 1968): x* is efficient and there is M>0 such that for every i and every x in X with f_i(x) < f_i(x*) there is j with f_j(x*) < f_j(x) and (f_i(x*) − f_i(x)) / (f_j(x) − f_j(x*)) ≤ M. In words: gain-to-loss trade-offs are bounded. — [Könen & Stiglmayr](https://arxiv.org/pdf/2501.13842), [Giovannelli et al., Def. 3](https://arxiv.org/pdf/2501.16993)
- Locally Pareto optimal: there is a ball/neighbourhood U of x* such that x* is Pareto optimal for F restricted to U (locally weak: same with strict dominance). For convex objectives every local (weak) Pareto solution is global (cited there as Miettinen Thm 2.2.3). — [Villacorta & Oliveira](https://arxiv.org/pdf/1305.1592), [BFGS multiobjective paper](https://arxiv.org/pdf/2307.08429)
- Cone form: with K = R^m_+, x is Pareto optimal iff (f(x) − K) ∩ O = {f(x)}, where O = set of achievable values. — [Boyd & Vandenberghe §4.7.3](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf)
- Ideal point: componentwise min over Y. Nadir: componentwise max over Y_N only. "Maximal"/anti-ideal point: max over all Y. For m>2 the nadir cannot in general be found by m single-objective optimizations. — [Emmerich & Deutz, Def. 39](https://arxiv.org/pdf/2407.00359)
- Attainment surfaces originate with Fonseca & Fleming (and Grunert da Fonseca et al. on the attainment function), used to assess stochastic multiobjective optimizers. — [Knowles, plot_attainments](https://staff.cs.manchester.ac.uk/~jknowles/plot_attainments/)

### Inferences
- Dominated region of a finite set A (min): D(A) = ∪_{a in A} (a + R^m_+). The attainment surface is the boundary of D(A). (Standard construction; dominance cones are drawn this way in [Emmerich & Deutz §2](https://arxiv.org/pdf/2407.00359).)
- Proper-efficiency counterexample: minimize (y1,y2) over the disc centred (1,1) with radius 1; the front is the lower-left arc from (0,1) to (1,0): the endpoints are efficient but not proper, because the slope there is 0 or infinite (unbounded trade-off).

### Gaps
- Miettinen's and Ehrgott's books were not accessed directly; definitions come from papers/tutorials quoting them.

## Scalarization theorems

### Takeaway
Positive weighted sums always give (properly) Pareto points but find all of them only under convexity; ε-constraint and weighted Chebyshev reach non-convex parts, at the price of possibly returning weakly efficient points.

### Cited Findings
**Weighted sum**: min Σ λ_i f_i(x), x in X.
- (No convexity) λ ≥ 0, λ≠0 ⇒ optimum is weakly efficient; λ ≥ 0 and optimum unique ⇒ efficient; λ > 0 ⇒ properly efficient. — [Ehrgott, MOO Lecture 1](https://www.lamsade.dauphine.fr/~projet_cost/ALGORITHMIC_DECISION_THEORY/pdf/Ehrgott/HanLecture1_ME.pdf)
- (Geoffrion 1968) If Y = f(X) is convex (the slides' condition): every weakly efficient x is optimal for some λ ≥ 0; every properly efficient x is optimal for some λ > 0. — [Ehrgott Lecture 1](https://www.lamsade.dauphine.fr/~projet_cost/ALGORITHMIC_DECISION_THEORY/pdf/Ehrgott/HanLecture1_ME.pdf)
- Convex vector problem version: every Pareto optimal point solves the scalarized problem for some nonzero λ ⪰ 0, but not every solution with λ ⪰ 0 is Pareto optimal (every solution with λ ≻ 0 is). Convexity is needed for A = O + R^m_+, not for O. — [Boyd & Vandenberghe §4.7.4](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf)
- Geometry: minimizing λᵀf gives a supporting hyperplane of O with normal λ; the open half-space {u : λᵀ(u − f(x)) < 0} contains no achievable point. Some Pareto points (on non-convex parts) are optimal for no λ ≻ 0. — [Boyd & Vandenberghe §4.7.4, Fig. 4.9](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf)
- Multiobjective linear programs (Isermann 1974): every efficient solution is optimal for some λ > 0. — [Könen & Stiglmayr, Thm 1.8](https://arxiv.org/pdf/2501.13842)
- Supported = optimal for some positive weighted sum; unsupported = optimal for none with λ ≥ 0, images lie inside the "upper image" conv(Y_N + R^m_+). In multiobjective combinatorial problems unsupported points typically outnumber supported ones. Different definitions of "supported" are not equivalent for general problems. — [Könen & Stiglmayr](https://arxiv.org/pdf/2501.13842)
- Das & Dennis (1997) analyse why evenly spread weights do not give evenly spread points even on convex fronts and why non-convex parts are missed. — [Lancaster summary](https://www.lancaster.ac.uk/stor-i-student-sites/peter-greenstreet/?p=607), [MIT ESD.77 lecture 15](https://ocw.mit.edu/courses/ids-338j-multidisciplinary-system-design-optimization-spring-2010/4f69df56d2573e66f7c0841d062b6a3a_MITESD_77S10_lec15.pdf) (seen via search summaries only)

**ε-constraint**: min f_l(x) s.t. f_k(x) ≤ ε_k (k≠l), x in X. (Chankong & Haimes 1983; no convexity)
- (1) any optimum is weakly efficient; (2) if its f(x) is unique it is efficient; (3) x̂ is efficient iff there is ε̂ such that x̂ is optimal for **every** l = 1..p. — [Ehrgott Lecture 1](https://www.lamsade.dauphine.fr/~projet_cost/ALGORITHMIC_DECISION_THEORY/pdf/Ehrgott/HanLecture1_ME.pdf)

**Weighted Chebyshev**: min max_i λ_i (f_i(x) − z*_i), z* = ideal or utopian point, λ_i > 0.
- x is weakly Pareto optimal iff it solves this problem for some positive weights (z* utopian); cited as Miettinen Thms 3.4.2 and 3.4.5. — [IITJ preprint](https://research.iitj.ac.in/pdf/postprint-a-new-scalarization-and-numerical-method-for-constructing), [arXiv 2205.00528](https://arxiv.org/pdf/2205.00528) (secondary; seen via search summary)
- The Chebyshev metric can obtain all front points but may also return weakly dominated ones; an augmentation ρ Σ f_i(x) (ρ>0 tiny) mitigates this. — [Emmerich & Deutz](https://arxiv.org/pdf/2407.00359)

**Achievement scalarizing function (Wierzbicki)**: min max_i [(f_i(x) − z̄_i)/(z^nad_i − z^utop_i)] + ρ Σ_i f_i(x)/(z^nad_i − z^utop_i), ρ>0 small, reference point z̄. — [Wikipedia MOO](https://en.wikipedia.org/wiki/Multi-objective_optimization)

**Normal boundary intersection (Das & Dennis, SIAM J. Optim. 8(3):631–657, 1998, DOI 10.1137/S1052623496307510)**: searches along normals from the convex hull of individual minima (CHIM); solutions are boundary points and are not guaranteed Pareto optimal when the region is non-convex. — [library record](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_journals_920040410), [arXiv 2607.04902](https://arxiv.org/pdf/2607.04902)
- For 3+ objectives the simplex-based projection of NBI can miss parts of the front (claimed capture fraction 1/(n−1)!). — [GNC preprint](https://arxiv.org/pdf/2607.00405) (single unrefereed preprint; treat with caution)

### Inferences
- With λ>0 and ε set as above, augmented Chebyshev returns properly Pareto points with trade-offs bounded by roughly 1/ρ (standard result, not verified here).

### Gaps
- NBI subproblem was not retrieved from a source. From background knowledge (UNVERIFIED, check before publishing): max t s.t. Φβ + t n̂ = F(x) − F*, x in X, where columns of Φ are F(x*_i) − F*, β ≥ 0, Σβ_i = 1, n̂ points from the CHIM toward the ideal point.
- Marler & Arora (2004) survey not accessed.

## Geometry of the front

### Takeaway
The front is the "lower-left" boundary of Y. Its slope is the trade-off rate and, at a supported smooth point, equals −w1/w2.

### Cited Findings
- Y_N (Pareto values) ⊆ O ∩ bd O: every Pareto value is on the boundary of the achievable set (not every boundary point is Pareto). — [Boyd & Vandenberghe §4.7.3](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf)
- Bicriterion trade-off: if a small change in one objective buys a large decrease in the other, the trade-off is "strong" there; otherwise "weak". The front is called the optimal trade-off curve (q=2) or surface. — [Boyd & Vandenberghe §4.7.5](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf)
- 2D finite sets: the dominance region is bounded by a staircase through the non-dominated points. — [layers-of-maxima paper](https://typeset.io/pdf/three-dimensional-layers-of-maxima-1vqpb97ulj.pdf) (seen via search summary)
- Knee: points where a small improvement in any objective causes a large deterioration in another. No widely accepted quantitative definition exists; methods are angle-based (reflex/bend angle), utility-based (marginal utility), or NBI-based (max distance from the CHIM). Giovannelli et al. define the knee as the efficient point minimizing the largest Geoffrion trade-off ratio. — [Giovannelli, Raimundo, Vicente](https://arxiv.org/pdf/2501.16993)

### Inferences
- Staircase: for finite A (min), point z is dominated-or-equal iff z ∈ ∪ [a1,∞)×[a2,∞). A union of quadrants has a boundary of only horizontal and vertical segments. Sorted by increasing f1, non-dominated points have strictly decreasing f2 (assuming distinct points), giving the steps. Corners of the form (a_{k+1,1}, a_{k,2}) are not feasible points.
- Do not connect finite-set front points with straight segments: segments would claim achievability of mixtures, true only if convex combinations/randomization are allowed.
- "Convex front" (min): O + R^m_+ is convex; in 2D f2 is a convex function of f1. "Non-convex/concave front": bulges away from the origin; interior points are unsupported.
- Supporting line: level set w1 f1 + w2 f2 = c has slope −w1/w2. At a smooth supported front point, df2/df1 = −w1/w2, so w is normal to the front. The marginal rate of substitution between objectives is −df2/df1 = w1/w2 (= the multiplier μ of the constraint f2 ≤ ε in the ε-constraint problem min f1: df1*/dε = −μ).
- Front points where the front is flat or vertical have unbounded trade-off and correspond to improper efficiency / zero weights.

### Gaps
- No single primary source retrieved stating the slope = −w1/w2 identity; it follows from the supporting hyperplane statement in Boyd §4.7.4 plus differentiability.

## Optimality conditions (Kuhn–Tucker 1951)

### Takeaway
Plain form: at a Pareto optimum (with a constraint qualification) the objective gradients and active constraint gradients can be combined with non-negative multipliers, not all objective multipliers zero, to give zero.

### Cited Findings
- Unconstrained necessary condition: x* Pareto optimal ⇒ there are α ≥ 0, Σα_i = 1, with Σ α_i ∇f_i(x*) = 0. Points satisfying it are "Pareto critical"; necessary only. — [Gebken, Peitz & Dellnitz, Thm 2.3](https://arxiv.org/pdf/1803.06864)
- Constrained (min, g_i ≤ 0), Fritz John form for local efficiency: multipliers λ, υ non-negative, not all zero: Σ λ_i ∇f_i(x*) + Σ υ_j ∇g_j(x*) = 0, υ_j g_j(x*) = 0. Sufficient when objectives and constraints are (locally) convex and differentiable, with constraint qualification (the tutorial itself says its treatment lacks rigour). — [Emmerich & Deutz, Thms 73–74](https://arxiv.org/pdf/2407.00359)
- Kuhn and Tucker's 1951 "Nonlinear Programming" paper included a multicriteria formulation. — [Emmerich & Deutz §4](https://arxiv.org/pdf/2407.00359)
- Two objectives, unconstrained: either one gradient vanishes or the gradients are antiparallel (contours of f1 and f2 are tangent). — [Emmerich & Deutz §4.5](https://arxiv.org/pdf/2407.00359)

### Inferences
- The tutorial's sufficiency statement needs all λ_i > 0 to guarantee efficiency under mere convexity; with some λ_i = 0 convexity gives only weak efficiency (consistent with the weighted-sum theorem above). State sufficiency as: convex problem + KKT with all λ>0 ⇒ Pareto optimal.
- The wording "collinear" in the 2D case must mean opposite directions.

### Gaps
- Kuhn & Tucker 1951 original not accessed.

## Size and dimension facts

### Takeaway
An m-objective front is typically (m−1)-dimensional; the share of non-dominated random points grows rapidly with m.

### Cited Findings
- Hillermeier: for C² objectives, under a rank condition the set of KKT-critical points together with multipliers is an (m−1)-dimensional submanifold. This concerns the critical set, a superset of the Pareto set; the projection to x need not be a manifold, and the set generically has boundary and corners (where some multiplier is zero). — [Gebken et al., Thm 3.4](https://arxiv.org/pdf/1803.06864)
- n points i.i.d. uniform in [0,1]^d (independent coordinates): expected number of skyline (non-dominated) points ~ (ln n)^(d−1)/(d−1)! for fixed d as n → ∞. It reaches order n once d is about ln n. For uniform points in a simplex (negatively correlated coordinates) it is ~ Γ(1/d) n^(1−1/d). — [Hwang et al., k-dominant skylines](https://arxiv.org/pdf/1111.6224)
- Bentley, Kung, Schkolnick & Thompson (1978) proved O((ln n)^(d−1)). — [CMU record](https://kilthub.cmu.edu/articles/journal_contribution/On_the_Average_Number_of_Maxima_in_a_set_of_Vectors_and_Applications/6607934)
- Adding an objective: mutually non-dominated points stay mutually non-dominated, and formerly dominated points may become non-dominated (assuming no ties). — [Emmerich & Deutz §1](https://arxiv.org/pdf/2407.00359)

### Inferences
- Exact expectation (derived and computed here): E(n,1)=1, E(n,d) = Σ_{i=1}^n E(i,d−1)/i; so E(n,2) = H_n (harmonic number). Reason: sort by coordinate 1; the i-th best is non-dominated iff it is non-dominated among the first i in the other d−1 coordinates.

| d | n=100 exact (approx) | n=1000 exact (approx) | n=10000 exact (approx) |
|---|---|---|---|
| 2 | 5.19 (4.61) | 7.49 (6.91) | 9.79 (9.21) |
| 3 | 14.27 (10.6) | 28.84 (23.86) | 48.72 (42.42) |
| 5 | 43.85 (18.74) | 157.45 (94.87) | 426.3 (299.84) |
| 10 | 93.81 (2.57) | 765.25 (98.69) | 4947 (1314.37) |

- **Warning for the app:** the asymptotic formula is badly wrong when d is not small relative to ln n (d=10, n=100: 2.57 vs true 93.8). Use the exact recursion.
- Why: for two random points with independent continuous coordinates, P(one dominates the other) = 2·(1/2)^d = 2^(1−d): 50% at d=2, about 0.2% at d=10.

### Gaps
- The exact recursion is classical but I did not retrieve a source for it (derivation given above).

## Worked examples (verified)

### Takeaway
Three examples: a 12-point finite set, a convex continuous front, and a concave front where weighted sums fail. Arithmetic for example A was checked by script; B and C are closed-form.

### Cited Findings
- The underlying rules used here are the definitions and scalarization theorems cited above — [Ehrgott Lecture 1](https://www.lamsade.dauphine.fr/~projet_cost/ALGORITHMIC_DECISION_THEORY/pdf/Ehrgott/HanLecture1_ME.pdf), [Boyd & Vandenberghe §4.7](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf). The examples themselves are constructed by me.

### Inferences
**A. Finite set (min f1, f2)**
A(1,12) B(2,9) C(3,10) D(4,6) E(5,8) F(6,5.5) G(7,3) H(8,7) I(9,4) J(10,2) K(11,5) L(12,1)

- Front: A, B, D, F, G, J, L (7 points).
- Dominated: C by B; E by D; H by D, F, G; I by G; K by G, I, J.
- Supported (lower convex hull): A, B, D, G, L. Hull slopes: AB −3, BD −1.5, DG −1, GL −0.4.
- Unsupported: F (hull at f1=6 is 4.0, F has 5.5) and J (hull at f1=10 is 1.8, J has 2).
- Weighted sum w·f1 + (1−w)·f2, winner by w: L for 0<w<2/7; G for 2/7<w<1/2; D for 1/2<w<3/5; B for 3/5<w<3/4; A for 3/4<w<1. Ties at 2/7, 1/2, 3/5, 3/4.
- Ideal (1,1); nadir (12,12).
- ε-constraint (min f1 s.t. f2 ≤ ε): ε=12→A, 9→B, 6→D, 5.5→F, 3→G, 2→J, 1→L. All 7 found.
- Weighted Chebyshev with utopia (0.9, 0.9), sweeping w in (0,1): selects exactly all 7 front points, including F and J.
- Dominated-area (hypervolume) with reference (13,13): 94.5.

**B. Convex continuous:** f1 = x², f2 = (x−2)², x in R.
- Pareto set x ∈ [0,2]. Front: f2 = (2 − √f1)², 0 ≤ f1 ≤ 4; symmetric form √f1 + √f2 = 2.
- Ideal (0,0), nadir (4,4).
- Weighted sum w f1 + (1−w) f2: derivative 2wx + 2(1−w)(x−2) = 0 ⇒ x = 2(1−w). Objective point (4(1−w)², 4w²). Every front point is reached.
- Slope df2/df1 = (x−2)/x = −w/(1−w). KKT: w·2x + (1−w)·2(x−2) = 0.
- Balanced/knee point x=1 → (1,1), slope −1. Endpoints: slope −∞ at x=0 and 0 at x=2 (efficient but not properly efficient).

**C. Concave front:** min f1 = x, f2 = √(1 − x²), x ∈ [0,1] (quarter circle f1² + f2² = 1, bulging away from the origin).
- Every x in [0,1] is Pareto optimal (f1 increases, f2 decreases).
- Weighted sum g(x) = w x + (1−w)√(1−x²) is concave in x, so minima are at endpoints: g(0) = 1−w, g(1) = w. w>1/2 → x=0, point (0,1); w<1/2 → x=1, point (1,0); w=1/2 → both. Only 2 of infinitely many front points are ever found; the answer jumps at w=1/2. The interior stationary point is a **maximum**.
- ε-constraint: min x s.t. √(1−x²) ≤ ε ⇒ x = √(1−ε²): every point reached.
- Chebyshev with z*=(0,0): balance w x = (1−w)√(1−x²) ⇒ x = (1−w)/√(w² + (1−w)²): every point reached (w=1/2 → (0.7071, 0.7071)).

### Gaps
- The hypervolume and unsupported-point illustrations have not been cross-checked against a published example (they are new data).

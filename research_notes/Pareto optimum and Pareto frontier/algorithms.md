# Algorithms for computing and approximating Pareto frontiers

Notation: unless stated otherwise, **every objective is MINIMIZED**. `a` dominates `b` (a ≺ b) iff a_i ≤ b_i for all i and a_j < b_j for some j. Source labels: "NSGA-II paper" = Deb et al. 2002; "Tutorial/notes" = Emmerich & Deutz, *Multicriteria Optimization and Decision Making* lecture notes (arXiv 2407.00359; the lecture notes, not the 2018 journal tutorial, which was not opened).

**Worked example used throughout** (min, min). All values hand-runnable and checked by script:
A(1,9) B(2,7) C(3,8) D(4,4) E(4,6) F(6,5) G(7,2) H(9,3) I(2,7) (I is an exact duplicate of B).

## Q1. Finite point sets: maxima / skyline

### Takeaway
The problem is called "maxima of a point set" or "skyline query". In 2D a sort plus one sweep gives O(n log n); the naive method is O(d·n²); Kung–Luccio–Preparata (KLP) give O(n log n) for d = 2, 3 and O(n (log n)^(d−2)) for d ≥ 4.

### Cited Findings
- A point is maximal if no other point is ≥ in every coordinate; finding all maxima is the same as finding the Pareto frontier. Brute-force pairwise testing is O(d·n²). — [Wikipedia: Maxima of a point set](https://en.wikipedia.org/wiki/Maxima_of_a_point_set)
- 2D (stated there for maximization): sort by x decreasing, scan, output a point if its y exceeds the largest y seen so far; O(n log n). — [Wikipedia: Maxima](https://en.wikipedia.org/wiki/Maxima_of_a_point_set)
- 3D: sweep in one coordinate while keeping a dynamic 2D set of maxima of the other two in a balanced search tree; O(n log n). — [Wikipedia: Maxima](https://en.wikipedia.org/wiki/Maxima_of_a_point_set); [Tutorial/notes §6.2](https://arxiv.org/pdf/2407.00359)
- KLP (J. ACM 22(4):469–476, 1975) bounds: O(n log n) for d = 2, 3; O(n (log n)^(d−2)) for d ≥ 4; lower bound Ω(⌈log(n!)⌉). — [Tutorial/notes §6.2](https://arxiv.org/pdf/2407.00359)
- KLP divide and conquer (max convention): sort by first coordinate; split into low half R and high half S; recurse to get R̂ and Ŝ; discard from the worse half every vector dominated by a survivor of the better half; return the union. The notes' prose says T = members of Ŝ not dominated by R̂, after defining S as the *higher* half, which is inconsistent for maximization: the filtering must remove points of the lower half that are dominated by the higher half. — [Tutorial/notes §6.2.2](https://arxiv.org/pdf/2407.00359)
- Later improvement for constant d ≥ 4: O(n (log n)^(d−3) log log n) (Gabow, Bentley, Tarjan 1984). Linear expected time is possible for random inputs (Bentley, Clarkson, Levine 1993). — [Wikipedia: Maxima](https://en.wikipedia.org/wiki/Maxima_of_a_point_set)
- Skyline operator: Börzsönyi, Kossmann, Stocker, ICDE 2001; proposed SQL clause `SKYLINE OF` with MIN / MAX / DIFF per column; expressible in plain SQL with `NOT EXISTS` but slow. — [Wikipedia: Skyline operator](https://en.wikipedia.org/wiki/Skyline_operator)
- Block-nested-loop (BNL): keep a window of incomparable tuples in memory; a new tuple that is dominated is dropped; one that dominates window tuples evicts them; otherwise it joins the window; if the window is full it goes to a temp file that is processed in a later pass. Good when the skyline is small. — [Survey of Skyline Query Processing](https://arxiv.org/pdf/1704.01788); [NPTEL notes](https://archive.nptel.ac.in/content/storage2/courses/106104021/lecture39/39_9.htm) (read via search summary)
- Pareto optimal (min): no feasible y is no worse in all objectives and strictly better in one; weakly Pareto optimal: no y is strictly better in all. — [MathWorld](https://mathworld.wolfram.com/ParetoOptimum.html)
- Wikipedia groups front computation into maxima-of-point-set / skyline, scalarization, ε-constraint and MOEAs, and mentions ε-approximation (Legriel et al.): directed Hausdorff distance ≤ ε, obtainable with (1/ε)^d queries. — [Wikipedia: Pareto front](https://en.wikipedia.org/wiki/Pareto_front)

### Inferences
- Weakly Pareto points are what a `<=` bug in the 2D sweep (or unaugmented Chebyshev / ε-constraint) lets through; a good visual teaching point.

Pseudocode below is written for this note (min convention), not copied from a source.

Naive:
```
front = []
for p in P:
    dominated = false
    for q in P:
        if all(q[i] <= p[i] for i) and any(q[i] < p[i] for i): dominated = true; break
    if not dominated: front.append(p)
return front          # identical copies are all kept (they do not dominate each other)
```

2D sort-and-sweep:
```
sort P by (f1 ascending, then f2 ascending)
front = []; best = +inf; last = none
for p in P:
    if p.f2 < best:                       # strictly better f2 than everything to its left
        front.append(p); best = p.f2; last = p
    else if last != none and p.f1 == last.f1 and p.f2 == last.f2:
        front.append(p)                   # exact duplicate of a front point
return front
```
- The secondary sort on f2 matters: with equal f1, the smallest f2 comes first, so its dominated ties are rejected.
- The strict `<` matters: equal f2 with larger f1 is dominated. `<=` would wrongly admit weakly dominated points.
- To report unique objective vectors only, drop the `else if` branch.
- For maximize/maximize, negate both objectives first.

Hand run (sorted order A, B, I, C, D, E, F, G, H): A f2=9 < inf keep; B 7<9 keep; I duplicate of B keep; C 8 no; D 4<7 keep; E 6 no; F 5 no; G 2<4 keep; H 3 no. Front = **A, B, I, D, G**.

BNL core (unbounded window):
```
window = []
for p in stream:
    if any(w dominates p for w in window): continue
    window = [w for w in window if not p dominates w]
    window.append(p)
return window
```
This is the simplest version to animate ("points arrive, evict or get evicted"); worst case O(n²).

### Gaps
- The KLP original and the Börzsönyi original were not read directly; bounds come from the notes and Wikipedia. BNL temp-file timestamp bookkeeping is not reproduced here.

## Q2. Non-dominated sorting, crowding distance

### Takeaway
Rank 1 is the Pareto front; remove it, and the front of the remainder is rank 2, and so on. Deb's fast non-dominated sort does this in O(M N²) time (O(N²) storage); crowding distance then measures how isolated each point is within its front.

### Cited Findings
- Fast non-dominated sort: for each solution p compute a domination count n_p (how many dominate p) and a set S_p (those p dominates). Those with n_p = 0 form front 1. For each p in the current front, decrement n_q for q in S_p; any q reaching 0 goes to the next front. Time O(M N²), storage O(N²); the naive repeated approach is O(M N³) worst case. — [NSGA-II paper](https://www.cse.unr.edu/~sushil/class/gas/papers/nsga2.pdf)
- Crowding distance for a front I of size l: set all distances to 0; for each objective m: sort I by f_m ascending; set I[1].dist = I[l].dist = ∞; for i = 2..l−1: I[i].dist += (I[i+1].m − I[i−1].m) / (f_m^max − f_m^min). Cost O(M N log N). — [NSGA-II paper](https://www.cse.unr.edu/~sushil/class/gas/papers/nsga2.pdf)
- Crowded-comparison: i ≺_n j iff i_rank < j_rank, or (i_rank = j_rank and i_distance > j_distance). — [NSGA-II paper](https://www.cse.unr.edu/~sushil/class/gas/papers/nsga2.pdf)

### Inferences
```
for p in P: S[p]=[]; n[p]=0
  for q in P:
      if p dominates q: S[p].append(q)
      elif q dominates p: n[p]+=1
  if n[p]==0: rank[p]=1; F[1].append(p)
i=1
while F[i] not empty:
    for p in F[i]:
        for q in S[p]:
            n[q]-=1
            if n[q]==0: rank[q]=i+1; F[i+1].append(q)
    i+=1
```
Worked example: front 1 = {A, B, I, D, G}; front 2 = {C, E, F, H}. Domination counts before peeling: C is dominated by B and I (count 2); E only by D (count 1); F only by D; H only by G.

Crowding, front 1 (f1 range 1..7 = 6, f2 range 2..9 = 7), order by f1 = A, B, I, D, G (tie B/I broken by name): A = ∞, G = ∞, B ≈ 0.595 (1/6 + 3/7), I ≈ 0.619, D ≈ 1.548. Front 2: C = ∞, H = ∞, E = 1.1, F ≈ 1.433.
- Teaching pitfalls: with duplicates or ties the values depend on sort tie-breaking; guard against f_max = f_min (divide by zero).

### Gaps
- None material.

## Q3. Evolutionary multi-objective algorithms

### Takeaway
NSGA-II = elitist merge + non-dominated sort + crowding; SPEA2 = strength-based fitness + k-nearest-neighbour density + external archive; MOEA/D = many coupled scalar subproblems; NSGA-III = NSGA-II with reference points replacing crowding, for 4+ objectives.

### Cited Findings
**NSGA-II** — [NSGA-II paper](https://www.cse.unr.edu/~sushil/class/gas/papers/nsga2.pdf)
1. Random P_0 of size N; make Q_0 by binary tournament, recombination, mutation.
2. R_t = P_t ∪ Q_t (size 2N) (this gives elitism).
3. Fast non-dominated sort R_t into F_1, F_2, ...
4. P_{t+1} = ∅; while |P_{t+1}| + |F_i| ≤ N: compute crowding of F_i, add it whole.
5. Sort the first front that does not fit by ≺_n and take the best N − |P_{t+1}|.
6. Make Q_{t+1} from P_{t+1} with binary tournament using ≺_n, crossover, mutation; repeat.
- Per-generation cost O(M N²).
- Paper's settings: p_c = 0.9; p_m = 1/n (real-coded, n variables); SBX index η_c = 20; polynomial mutation η_m = 20; 250 generations, 25,000 evaluations (so N = 100).

**SPEA2** (Zitzler, Laumanns, Thiele, TIK report 103, 2001)
- Population plus fixed-size archive. Strength S(x) = number of solutions in archive ∪ population that x dominates. Raw fitness R(x) = sum of S(y) over all y that dominate x (0 means non-dominated; smaller is better). Fitness F(x) = R(x) + 1/(σ_x^k + 2), σ_x^k = distance to k-th nearest neighbour. New archive = all non-dominated; if too many, repeatedly remove the one with the lexicographically smallest sorted neighbour distances; if too few, fill with the best dominated. — [Ren et al., running-time analysis of SPEA2](https://arxiv.org/pdf/2406.16116)
- Commonly k = √(N + N̄) (population + archive size). — [VUW slides](https://ecs.wgtn.ac.nz/foswiki/pub/Groups/ECRG/Talks/EMONSGAII_and_SPEA2.pdf) (search summary only)

**MOEA/D** — [Zhang & Li 2007](https://faculty.csu.edu.cn/_resources/group1/M00/00/65/wKiylWHsB8eABncgABjeCL_K05s052.pdf)
- Decomposes the problem into N scalar subproblems with evenly spread weight vectors λ^j, optimized simultaneously. Neighbourhood B(i) = the T weight vectors closest (Euclidean) to λ^i.
- Decompositions (min): weighted sum Σ λ_i f_i(x); Tchebycheff g^te(x|λ,z*) = max_i λ_i |f_i(x) − z*_i| with z*_i = min f_i (ideal point); PBI = d1 + θ·d2, d1 = distance along λ from z*, d2 = perpendicular distance to that line.
- Loop, for each i: pick two parents from B(i); reproduce to y; optionally repair/improve y; update z; for each j in B(i), if g^te(y|λ^j,z) ≤ g^te(x^j|λ^j,z) set x^j = y; update the external non-dominated archive.
- Lower per-generation complexity than NSGA-II; PBI/boundary-intersection gives more uniform points than Tchebycheff, especially with >2 objectives and few weights, at the price of tuning θ.

**NSGA-III** (Deb & Jain 2014)
- Keeps the NSGA-II framework but emphasizes non-dominated members close to supplied reference points (Das–Dennis lattice on a normalized hyperplane, C(H+M−1, M−1) points); in the last front it associates each solution with the nearest reference line and fills under-represented niches first, replacing crowding distance. Tested on 3–15 objectives. — [NSGA-III paper copy](https://tiezhongyu2005.github.io/resources/popularization/NSGA-III_2014.pdf); [approximation-guarantee paper](https://arxiv.org/pdf/2504.21552) (both via search summary only)

**Indicator-based (SMS-EMOA)**: generate one offspring, then drop the member of the worst front with the smallest exclusive hypervolume contribution. — [Tutorial/notes §7.2](https://arxiv.org/pdf/2407.00359)

### Inferences
- What each contributes: NSGA-II, parameter-free diversity and elitism; SPEA2, finer dominance-based fitness and boundary-preserving archive truncation; MOEA/D, reuse of scalarization plus neighbour information sharing; NSGA-III, user-placed reference directions when crowding stops being informative.
- For a browser animation, NSGA-II on SCH or ZDT1 is the easiest of the four.

### Gaps
- Original SPEA2 report did not load; NSGA-III original was not opened.

## Q4. Mathematical programming methods

### Takeaway
Each solves a sequence of single-objective problems. Weighted sum is simplest but cannot reach non-convex parts of the front and spreads points unevenly; ε-constraint handles non-convexity; NBI/NNC handle non-convexity and give even spread but can return dominated points that need filtering.

### Cited Findings
- **Weighted sum**: min Σ w_i f_i(x), x ∈ X, w_i > 0. Finds only supported (convex-hull) solutions. — [Wikipedia: Multi-objective optimization](https://en.wikipedia.org/wiki/Multi-objective_optimization)
- An even spread of weights does not give an even spread of points; points cluster in parts of the front. — [MIT 16.888/ESD.77 lecture 15](https://ocw.mit.edu/courses/ids-338j-multidisciplinary-system-design-optimization-spring-2010/4f69df56d2573e66f7c0841d062b6a3a_MITESD_77S10_lec15.pdf)
- **ε-constraint**: min f_j(x) s.t. f_i(x) ≤ ε_i for all i ≠ j, x ∈ X. — [Wikipedia: MOO](https://en.wikipedia.org/wiki/Multi-objective_optimization)
  - Needs no convexity; sensitive to the choice of ε (infeasible or repeated solutions); cost grows strongly with number of objectives; augmented variant by Mavrotas 2009. — [Lee et al. 2024](https://arxiv.org/pdf/2410.17190)
  - Can return weakly (not strictly) Pareto points; for m objectives needs an (m−1)-dimensional ε grid, exponential in m. — [Tutorial/notes §5.8.1](https://arxiv.org/pdf/2407.00359)
  - Historically cited to Haimes, Lasdon, Wismer 1971, IEEE Trans. SMC-1:296–297 ("On a bicriterion formulation of the problems of integrated system identification and system optimization"). — [Springer reference list](https://link.springer.com/article/10.1007/BF00933233) (search result; paper not read)
- **NBI** (Das & Dennis 1998): reference points on the convex hull of individual minima (CHIM); from each, search along the normal toward the boundary; evenly spaced points; adds equality constraints; may return dominated boundary points and may fail to converge. — [Lee et al. 2024](https://arxiv.org/pdf/2410.17190)
  - Modified-NBI subproblem: max t s.t. Φβ + t·n̄ ≥ f(x) − f^id, x ∈ X, where column i of Φ is f(x*_i) − f^id (x*_i = minimizer of objective i), β ≥ 0, Σβ = 1, n̄ = normal to CHIM (pointing toward improvement, i.e. toward the ideal point). — [Lee et al. 2024](https://arxiv.org/pdf/2410.17190)
  - Disconnected fronts and isolated Pareto points can cause severe problems for NBI; weighted sum and normal constraint are reported as less affected. — [Lee et al. 2024](https://arxiv.org/pdf/2410.17190)
- **Normal constraint / NNC** (Messac, Ismail-Yahaya, Mattson 2003, SMO 25:86–98): replaces NBI's equality constraints with inequality constraints that cut the feasible region, plus a Pareto filter; shares CHIM-related limitations. — [Lee et al. 2024](https://arxiv.org/pdf/2410.17190)
- **Adaptive weighted sum** (Kim & de Weck 2005): run a coarse weighted sum, then refine large gaps by solving further weighted sums with added bounds on objectives; reaches non-convex regions and improves uniformity. — [Lee et al. 2024](https://arxiv.org/pdf/2410.17190)
  - "NBI erroneously determines dominated solutions as Pareto optimal, so a Pareto filter is needed. AWS neglects dominated solutions." Slide example with 17 points: WS 1.71 s, NBI 2.43 s, AWS 3.83 s; segment-length variance (×1e−4) 266, 0.23, 2.3. — [MIT lecture 15](https://ocw.mit.edu/courses/ids-338j-multidisciplinary-system-design-optimization-spring-2010/4f69df56d2573e66f7c0841d062b6a3a_MITESD_77S10_lec15.pdf)
- **Chebyshev** min max_i w_i |f_i(x) − z_i| can reach non-convex regions but may give weakly non-dominated points; add a small augmentation term to avoid this. — [Tutorial/notes ch.5](https://arxiv.org/pdf/2407.00359)

### Inferences
| Method | Non-convex front | Even spread | Returns dominated points |
|---|---|---|---|
| Weighted sum (w>0) | No | No | No (global solve) |
| ε-constraint | Yes | Roughly, along the constrained axis only | Weakly, possible |
| Chebyshev | Yes | No guarantee | Weakly, unless augmented |
| NBI | Yes | Yes | Yes, filter needed |
| NNC | Yes | Yes | Possible, filter |
| AWS | Yes | Better than WS | Little |

Hand check of non-convexity (min): points (0,1), (1,0), (0.6,0.6) are all non-dominated, but the weighted sum of (0.6,0.6) is 0.6 while min(w·0 + (1−w)·1, w·1) ≤ 0.5 for every w ∈ [0,1], so (0.6,0.6) is never chosen. ε-constraint "min f2 s.t. f1 ≤ 0.6" returns it.

### Gaps
- Das & Dennis 1998 and the NNC original were not read.

## Q5. Multi-objective Bayesian optimization

### Takeaway
For expensive evaluations, fit surrogate models and pick the next point either by random scalarization (ParEGO) or by expected hypervolume improvement (EHVI).

### Cited Findings
- ParEGO (Knowles 2006, IEEE TEVC 10(1):50–66): draw a weight vector each iteration, scalarize with augmented Tchebycheff, fit a Gaussian process, maximize expected improvement. Default ρ = 0.05 in mlr3mbo (other packages use 0.1). — [mlr3mbo docs](https://search.r-project.org/CRAN/refmans/mlr3mbo/html/mlr_loop_functions_parego.html)
- EHVI picks evaluations maximizing expected hypervolume improvement; suited to expensive problems such as drug discovery, aerodynamic design and ML hyperparameter tuning. — [Tutorial/notes ch.8](https://arxiv.org/pdf/2407.00359)
- EHVI is computationally costly; parallel/noisy variants qEHVI and qNEHVI exist; used for multi-component alloy design. — [Alloy design study](https://arxiv.org/html/2401.06106v2)
- Molecular design: a 2025 study compares EHVI with fixed-weight scalarized EI and argues for Pareto-aware acquisition. — [arXiv 2507.13704](https://arxiv.org/html/2507.13704v2)
- BoTorch provides qLogEHVI and qLogNParEGO. — [BoTorch multi-objective docs](https://botorch.org/docs/multi_objective)

### Inferences
- Augmented Tchebycheff (min, objectives normalized to [0,1]): s(x) = max_i λ_i f_i(x) + ρ Σ_i λ_i f_i(x).
- EHVI(x) = E[ HV(A ∪ {Y(x)}) − HV(A) ], Y(x) the surrogate's predictive distribution, A the current front.

### Gaps
- The two formulas above are from background knowledge, not verified against a fetched source. Knowles's paper was not read.

## Q6. Quality indicators

### Takeaway
Hypervolume (S-metric) is the area/volume dominated by the set and bounded by a reference point; larger is better, needs no known front, and respects dominance. GD/IGD/spread/ε need a reference front or set.

### Cited Findings
- HV(A) = Vol({ y : y ⪯ r and ∃a ∈ A with a ⪯ y }) (min; r = reference point). Vol = Lebesgue measure. — [Tutorial/notes Eq. 7.7](https://arxiv.org/pdf/2407.00359)
- HV is "complete": if A is better than B then HV(A) > HV(B); and HV(A) > HV(B) implies B is not better than A (called weakly compatible). No unary indicator is both complete and compatible. This assumes points dominate r. — [Tutorial/notes §7.4](https://arxiv.org/pdf/2407.00359)
- "A better than B" = every b ∈ B is weakly dominated by some a ∈ A, and A ≠ B. — [same](https://arxiv.org/pdf/2407.00359)
- Exact HV computation time grows super-polynomially with the number of objectives (assuming P ≠ NP); HypE estimates it by Monte Carlo. — [same](https://arxiv.org/pdf/2407.00359)
- HV originates with Zitzler & Thiele ("S-metric"); SMS-EMOA selects by it. — [Wikipedia: MOO](https://en.wikipedia.org/wiki/Multi-objective_optimization)
- Binary additive ε: I_ε(A,B) = inf δ such that every b ∈ B has a ∈ A with a_i ≤ b_i + δ for all i. Smaller is better; with B = true front it becomes a unary indicator. — [Tutorial/notes Def. 89](https://arxiv.org/pdf/2407.00359)
- GD(A) = (1/|A|)(Σ_i d_i^p)^(1/p), d_i = distance from a_i to nearest point of reference front Z; IGD(A) = (1/|Z|)(Σ_i d̂_i^p)^(1/p), d̂_i = distance from z_i to nearest point of A (pymoo uses p = 2). GD+/IGD+ replace distance with ||max(a − z, 0)||; IGD+ is weakly Pareto compliant, IGD is not. — [pymoo indicators](https://pymoo.org/misc/indicators.html)
- Deb's spread: Δ = (d_f + d_l + Σ_{i=1}^{N−1} |d_i − d̄|) / (d_f + d_l + (N−1) d̄), d_i = consecutive distances along the obtained front, d_f, d_l = gaps to the true extreme points; 0 is ideal; can exceed 1. Convergence metric Υ = mean distance to 500 points on the true front. — [NSGA-II paper §IV-B](https://www.cse.unr.edu/~sushil/class/gas/papers/nsga2.pdf)

### Inferences
2D hypervolume (min, min):
```
S = non-dominated points of A with f1 < r1 and f2 < r2, sorted by f1 ascending
hv = 0; prev_f2 = r2
for p in S:                      # f2 strictly decreasing
    hv += (r1 - p.f1) * (prev_f2 - p.f2)
    prev_f2 = p.f2
```
Example, r = (10,10), front A(1,9), B(2,7), D(4,4), G(7,2): 9·1 + 8·2 + 6·3 + 3·2 = 9+16+18+6 = **49** (duplicate I adds 0).
- Why Pareto-compliant: if A weakly dominates all of B, B's dominated region is a subset of A's, so HV cannot be smaller; a strictly new non-dominated point inside the reference box adds positive volume.
- HV depends on r; use one fixed r (slightly worse than the nadir) when comparing.
- GD formula as printed by pymoo is (1/n)(Σd^p)^(1/p), not the power mean ((1/n)Σd^p)^(1/p); state which is used.

### Gaps
- Zitzler & Thiele originals not read.

## Q7. Curse of dimensionality

### Takeaway
For n random points with independent coordinates, the expected front size is about (ln n)^(d−1)/(d−1)!; as d grows, almost every point becomes non-dominated.

### Cited Findings
- Average number of maxima among n random d-vectors is O((ln n)^(d−1)) for fixed d (Bentley, Kung, Schkolnick, Thompson 1978). — [CMU KiltHub record](https://kilthub.cmu.edu/articles/journal_contribution/On_the_Average_Number_of_Maxima_in_a_set_of_Vectors_and_Applications/6607934)
- Under independent coordinates with distinct values, expected skyline size = H_{d−1,n}, where H_{0,n} = 1 and H_{j,n} = Σ_{i=1}^n H_{j−1,i}/i; asymptotically ≈ (ln n)^(d−1)/(d−1)! (Godfrey; Buchta). — [Godfrey et al., VLDB 2005](https://www.vldb.org/conf/2005/papers/p229-godfrey.pdf); [skyline survey](https://arxiv.org/pdf/1704.01788) (read via search summary)
- The proportion of non-dominated points rises rapidly toward 1 with the number of objectives; "many-objective" means more than 3; fronts can no longer be plotted directly. — [Tutorial/notes §7.5](https://arxiv.org/pdf/2407.00359)

### Inferences
Computed here from the recurrence (expected number of non-dominated points):

| n \ d | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 15 | 20 |
|---|---|---|---|---|---|---|---|---|---|
| 100 | 5.2 | 14.3 | 27.9 | 43.9 | 59.4 | 82.5 | 93.8 | 99.7 | 100.0 |
| 1000 | 7.5 | 28.8 | 76.5 | 157.5 | 269.6 | 537.0 | 765.2 | 980.2 | 999.1 |
| 10000 | 9.8 | 48.7 | 164.7 | 426.3 | 902.7 | 2603 | 4947 | 9116 | 9937 |

- The asymptotic (ln n)^(d−1)/(d−1)! is poor when d is comparable to ln n; animate with the exact recurrence. d = 2 gives the harmonic number H_n (a point in f1 order survives iff it is a new f2 record, probability 1/i).
- Consequences: rank-based selection loses pressure (nearly everything is rank 1), so diversity or reference/indicator mechanisms dominate (NSGA-III, MOEA/D, HV); HV becomes expensive; visualization needs parallel coordinates or projections.

### Gaps
- Godfrey and Bentley et al. papers not read in full.

## Q8. Standard test problems

### Takeaway
SCH and ZDT1–3 give closed-form fronts ideal for explainers; all are minimization.

### Cited Findings
From [NSGA-II paper Table I](https://www.cse.unr.edu/~sushil/class/gas/papers/nsga2.pdf):
- **SCH**: f1 = x², f2 = (x−2)², x ∈ [−10³, 10³]; optimal x ∈ [0,2]; convex.
- **FON** (n = 3 in paper): f1 = 1 − exp(−Σ(x_i − 1/√n)²), f2 = 1 − exp(−Σ(x_i + 1/√n)²), x_i ∈ [−4,4]; optimal x1 = x2 = x3 ∈ [−1/√3, 1/√3]; non-convex.
- **ZDT1/2/3**: n = 30, x_i ∈ [0,1], f1 = x1, g = 1 + 9(Σ_{i=2}^n x_i)/(n−1), optimal x1 ∈ [0,1], x_i = 0 (i ≥ 2).
  - ZDT1: f2 = g[1 − √(x1/g)] (convex)
  - ZDT2: f2 = g[1 − (x1/g)²] (non-convex)
  - ZDT3: f2 = g[1 − √(x1/g) − (x1/g) sin(10πx1)] (disconnected)
  - (These originate in Zitzler, Deb, Thiele 2000.)

Fronts — [pymoo ZDT](https://pymoo.org/problems/multi/zdt.html): ZDT1 f2 = 1 − √f1; ZDT2 f2 = 1 − f1²; ZDT3 f2 = 1 − √f1 − f1 sin(10πf1), only for f1 in [0, 0.0830] ∪ [0.1822, 0.2577] ∪ [0.4093, 0.4538] ∪ [0.6183, 0.6525] ∪ [0.8233, 0.8518].
- **DTLZ2** (M objectives, k = n−M+1, x_i ∈ [0,1]): g = Σ_{x_i ∈ x_M} (x_i − 0.5)²; f1 = (1+g) cos(x1π/2)···cos(x_{M−1}π/2); f2 = (1+g) cos(x1π/2)···cos(x_{M−2}π/2) sin(x_{M−1}π/2); …; fM = (1+g) sin(x1π/2). Front: x_M all 0.5, Σ f_m² = 1, f_m ≥ 0. — [pymoo DTLZ](https://pymoo.org/problems/many/dtlz.html)
- **Binh–Korn**: f1 = 4x² + 4y², f2 = (x−5)² + (y−5)², g1: (x−5)² + y² ≤ 25, g2: (x−8)² + (y+3)² ≥ 7.7, 0 ≤ x ≤ 5, 0 ≤ y ≤ 3. — [Wikipedia: Test functions](https://en.wikipedia.org/wiki/Test_functions_for_optimization). Pareto set: x = y for x ∈ [0,3]; y = 3 for x ∈ [3,5]. — [pymoo BNH](https://pymoo.org/problems/multi/bnh.html)

### Inferences
Front equations derived here:
- SCH: x = √f1, so f2 = (√f1 − 2)², f1 ∈ [0,4].
- FON: set all x_i = s/√n, s ∈ [−1,1]: f1 = 1 − e^{−(s−1)²}, f2 = 1 − e^{−(s+1)²}; equivalently f2 = 1 − exp(−(2 − √(−ln(1−f1)))²), f1 ∈ [0, 1−e^{−4}].
- Binh–Korn: segment 1 (t ∈ [0,3]): (8t², 2(t−5)²); segment 2 (x ∈ [3,5]): (4x² + 36, (x−5)² + 4). Endpoints (0,50), (72,8), (136,4).
- DTLZ2's front is a sphere octant, i.e. non-convex for minimization, so weighted sum returns only extreme points.

### Gaps
- ZDT 2000 and DTLZ originals not read.

## Q9. Libraries

### Takeaway
pymoo is the most complete Python option for MOEAs and indicators; paretoset is the smallest for filtering a finite set.

### Cited Findings
- **pymoo**: Python multi-objective optimization framework with algorithms, test problems, indicators, visualization. — [pymoo paper](https://arxiv.org/pdf/2002.04504); its MOEA/D takes `ref_dirs`, `n_neighbors=20`, `prob_neighbor_mating=0.9` — [docs](https://pymoo.org/algorithms/moo/moead.html)
- **DEAP**: general evolutionary framework with `selNSGA2`, `selNSGA3`, `selSPEA2`, `sortNondominated`. — [DEAP tools](https://deap.readthedocs.io/en/master/api/tools.html)
- **Platypus**: Python framework focused on multi-objective EAs, with analysis tools; GPL-3.0. — [GitHub](https://github.com/Project-Platypus/Platypus)
- **jMetal / jMetalPy**: Java framework and its Python counterpart for multi-objective metaheuristics. — [jMetalPy paper](https://arxiv.org/pdf/1903.02915)
- **BoTorch**: PyTorch Bayesian optimization with multi-objective acquisition (qLogEHVI, qLogNParEGO). — [docs](https://botorch.org/docs/multi_objective)
- **Optuna**: `create_study(directions=[...])`, Pareto set in `study.best_trials`. — [tutorial](https://optuna.readthedocs.io/en/stable/tutorial/20_recipes/002_multi_objective.html)
- **paretoset**: `paretoset(data, sense=["min","max","diff"])` returns a boolean mask of the non-dominated rows. — [PyPI](https://pypi.org/project/paretoset/)

### Inferences
- A JavaScript explainer needs none of these; the finite-set, sorting, crowding and 2D-HV routines above are each a few lines.

### Gaps
- Current versions and maintenance status were not checked.

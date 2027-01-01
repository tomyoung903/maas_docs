# How many states can three timings distinguish?

These files test the repeated execution of one target kernel on one B300. They address a narrow part of the realization problem. They do not estimate chip parameters. The same test applies regardless of the cache size or instruction-level model.

## Reproduce

Use Python 3.11 or later with assertions enabled. For the optional proof pass install Lean 4.37.1 and leanchecker. No GPU, third-party Python package or network connection is required.

```sh
python3 -BSu verify.py
python3 -BSu verify.py --fresh
```

The first command checks digests, derives the timing triples, solves the feasibility and matching problems and regenerates the numerical proof sources. The second also compiles 38 Lean modules and replays the conclusions. Use `--lean` to skip the separate replay. The evidence starts at the exported profiler readings. The hardware, extraction from private raw logs, compiler and activity profiler lie outside the proofs.

## Experiment

The two earlier archives cover 44 operators at 18 grid sizes. They contain one two-kernel attention case, reported separately. No compiled path is required for a test of equality. For each single-kernel descriptor, take the last call after a disjoint memory sweep and the two primers of the following observation on the same tensors. See `build/Orders.md` for the retrospective analysis plan. Primary sweeps are the largest in each archive, 320 or 384 MiB. Rounds are randomized and the stream is synchronized after each graph. Drop the initial round and any incomplete transition. Additional qualifying sweeps use 128 to 256 MiB each. These are distinct logical footprints, with no claim that each byte reached HBM.

The exported case specifications in `inputs/cases.json` use opaque hashes for compiled symbols. The source durations in `inputs/archive.json` are integer ns. Each row records the intervention index, two primer durations, intervening duration and final target duration. Intervention codes and the selection procedure are shared with the [five-operator replay](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/transfer/replicas/feedback/starts/). The files include the 90 inputs used there. Do not count them twice.

## Minimum state

Fix an input and allow any deterministic transition on repeated identical calls with a state-dependent cost in cycles. In this test, clock variation changes the time conversion only. Actual temperature, clock feedback, host gaps, randomized scheduling and residual traffic can violate this model. A cache bit plus a separate changing queue has more than two states in total.

At each of the three positions, allow the model to land anywhere inside the observed interval with an additional margin of 32 ns on either side. This is an optimistic check. Positions may choose different trials. For clock f between L and H MHz, the possible cost for an interval [a,b] is [max(0,a−32)L, (b+32)H] in thousandths of a cycle. We allow fractional costs in this test. An endpoint gives the same feasibility answer as arbitrary real cost when the endpoints are integral in these units. The hardware frequencies are assumptions.

- One state suffices when all three intervals of cost intersect.
- Two suffice if the third overlaps either the first or the second. If the first two states are identical, determinism forces the third to be identical too.
- Three always suffice on a single three-position comparison. The construction is a logical existence witness using the observations. It is never used for prediction.

At fixed 2,032 MHz, 30 inputs require one state, 660 require two and 101 require three. When each launch can use an independent frequency in 1,800 to 2,400 MHz, these counts become 580, 210 and one. A per-input constant nonnegative duration cannot rescue the last case. At the smaller qualifying sweeps there are four more three-state cases under that wider clock assumption.

## The exceptional input

The vLLM MoE sum (`v_combine`) sums four BF16 expert outputs at 2,256 rows of width 4,096. The 4,512 thread blocks each have 256 threads. After a 320 MiB sweep, its 13 triples have measured ranges 16,800–17,984 ns, 14,912–15,968 ns and 9,888–10,400 ns. For equal costs on launches two and three, a uniform allowance E and common duration A must satisfy

```text
1.8 × (14912 − E − A) ≤ 2.4 × (10400 + E − A)
```

With A nonnegative, this requires at least 448 ns. Integral cycles require at least 32,257/72 ns. At E of 32 ns launches two and three need a difference of at least 1,748 whole cycles. The corresponding contradiction between launches one and three gives a genuine three-state lower bound. `MoE.lean` verifies the data, derives the impossibility for a Boolean state and checks a separate three-state feasibility witness for all recorded triples with independent clock choices. This witness does not identify actual frequencies or which microarchitectural states changed.

## Verification boundaries

`States.lean`, `MoEBounds.lean` and `MoE.lean` handle the witness. `Lasso.lean` and `Intervals.lean` prove a finite search for any sequence length using a prefix followed by a cycle. `MinimumThree.lean`, `Census.lean` and `Table.lean` prove the classification and count the supplied timing intervals for all 2,636 sweep and input combinations. The Python scripts turn the full export into that table and cross-check the counts by independent enumeration.

`Sweep.lean` and `Edges.lean` derive sharp relative and additive feasibility tests for comparing different sweeps. In `summary/report.json`, the four per-position entries refer to the durations of each position in complete triples, then the first position with all 13 trials. The fifth entry takes the worst of the first three. Each pair of lists compares a common clock against independent clocks. Matching results allow any permitted reassignment of third calls to second calls of the same input. Python verifies assignments, vertex covers and sorted interval scans. Counts from the larger matching study are executable checks. They are separate from the Lean census.

`summary/limits.json` also contains the longer uninterrupted runs available when a selected sweep was followed by one or two no-intervention observations. The planned analysis uses just the first five calls in these cases. The longer sequences of six or nine calls are exploratory. Their enumeration is exact for the chosen intervals. Inferring a required number of hardware states from a single run would require stronger assumptions about observation noise and external inputs.

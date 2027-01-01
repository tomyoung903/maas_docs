# What can six short kernel timings reveal?

Suppose we observe the difference between two readings from a 32 ns counter. The kernel can start at any phase of the counter on every launch. In the small-grid Virtual B300 model, eight proposed instruction rules collapse to **three groups** under this measurement. Six adaptively chosen probes are necessary and sufficient to identify the group in the worst case. A fixed list needs 18. For just the slow and scalar packing rules the corresponding budgets are five and 17.

These are conditional theorems about a model. We have not established that the chip obeys these timing rules or that the profiler is a physical 32 ns counter. A separate study found near-32 ns spacing in reported timestamps, with no single exact period of at least 17 ns fitting every trace on either board within 1 ns per endpoint. No measured performance enters the experiment here.

## Run the experiment

Use an empty directory, Python 3.10 or newer, Node.js 22 and Lean 4.37.1. The experiment runs entirely on CPU. Once the tools are available it needs no network, driver or additional libraries. Verify the downloaded ZIP against the published SHA-256 before extracting it.

    python3 -BSu run.py
    python3 -BSu run.py --node
    python3 -BSu run.py --fresh --resume

The first command checks the internal digests, reads the strategy from the Lean sources, checks its transition inequalities and regenerates both summaries. It checks the fixed lists for every residue of the shared cost. The second also runs the instruction model, tries adversarial five-test histories and enumerates all relevant outcomes of the two adaptive strategies. The last builds all 200 Lean modules and rechecks the declarations with leanchecker --fresh. This can take a substantial amount of CPU time. Use --lean for compilation alone. The --resume option checks source, dependency, compiler and compiled-object digests before reuse. Omit it for a full rebuild. No timing data are required.

## Which measurements count?

A probe is a compiled instruction path and a grid of 1 to 148 four-warp blocks under dispatcher D. The prospective pool contains 74 projected paths representing 81 operations. Adding the earlier 30 paths for 35 BF16 operations gives 104 paths and 15,392 probe choices. Both pools have the same sharp budgets. The upper strategies use only five paths, all in the prospective pool. The lower bounds allow any probe from the larger pool, including repeated tests.

One model world has one instruction rule, one extra read delay p in 0 to 140 whole ticks and one nonnegative integer offset o in quarter ticks shared by all tests. The read response floor is 294+p. The nominal clock is 2,032 MHz. Use 1/1,016 ns as the unit for the following integers. One SM tick is 500 units, one quarter tick is 125 units and the counter period W is 32,512 units. For a path with local clock s, grid term g and read knee k the duration is

    x = 500 × (s + g + p + max(0, p − k)) + 125 × o.

The catalog in inputs/probes.json gives the local clocks. The grid and knee rules are in web/counter.mjs. build/Counter.lean connects this formula to the abstract instruction executions. The unknown offset is a nuisance in an identification problem. No fitted value is substituted into the predictor.

A launch has its own unknown phase in [0,W). Its only answer is the integer difference K of two counter readings, each rounded down. Then

    K is possible exactly when |W × K − x| < W.

This open interval matters at exact multiples. With integer x and W every feasible real phase interval contains an integer phase. Different possible worlds can have different shared costs. Within a world the same p and o must work for the whole transcript. Repetitions need not yield different phases. There is no assumption of independence, random sampling or averaging.

## Which differences are lost?

| Group | Rules | Example offset for a common transcript |
| --- | --- | --- |
| Early | Legacy, Rate | 0 for both |
| Packed | Pipe, Wait, Own, Merge, Slow pack | 160 for the first four, 0 for Slow pack |
| Scalar | Scalar pack | 0 |

For these examples take p = 0. At any probe the forecasts within a group lie less than one counter period apart. Rounding the smallest one up to the next mark, keeping an exact multiple unchanged, gives a common answer. This construction works against every adaptive test sequence. The examples demonstrate an obstruction to **guaranteed** identification. Individual histories can still rule out some members of a group. Pipe, Wait and Own already have the same local clock in the underlying model.

## The adaptive upper bound

Ask for f16-mish with one block. Follow it with f16-neg on 29 blocks. Together these separate the early group from both others. In the worst case continue with the binary search below. For only Slow pack versus Scalar pack, skip the first query. The remaining five tests are unchanged.

The following eight low-contrast probes are ordered around the counter period by their clock residues. The clock a equals s+g for the packed and scalar rules. Use the count minus floor(500a/W) as the score.

| Position | Operator | Blocks | Clock a |
| ---: | --- | ---: | ---: |
| 0 | f16-neg | 29 | 392 |
| 1 | f16-neg | 52 | 400 |
| 2 | f16-neg | 67 | 408 |
| 3 | f16-neg | 82 | 416 |
| 4 | f16-cosh | 87 | 750 |
| 5 | bf16-copysign | 51 | 433 |
| 6 | bf16-copysign | 65 | 441 |
| 7 | bf16-copysign | 80 | 449 |

Reuse position 0 as position 8 with a score increased by one. Choose the midpoint. If its score exceeds the left endpoint's score, retain the left half. Otherwise retain the right. This preserves a strictly larger score at the right endpoint, even if intermediate scores are not monotone. Three midpoint probes leave one adjacent pair. The last test uses f16-tanh_backward with grid [86,100,115,130,special,37,56,71] indexed by the left position. At position 4 take t = W × K_left − 500 × 750. Use 146 blocks if 125 × floor((t − 4013)/125) > t − 4060, otherwise use one block. The special choice respects the quarter-tick offset lattice.

In the example in the browser, counts 21, 8, 14, 8, 9 leave Slow pack and Scalar pack possible even with the same offset of 417 quarter ticks. The last test is f16-tanh_backward on 115 blocks. Allowing every compatible shared cost gives counts 9 through 12 for the packed group and 13 or 14 for the scalar group. The early group was eliminated after two tests.

## Why any five can fail

The plan can be an arbitrary function of every previous response. We give an adversary three real candidates from the model, with p = 0 and an interval of feasible integer offsets for each. They represent Legacy, Slow pack and Scalar pack. The proof permits a different pair of surviving candidates for each transcript. At the end two fixed worlds must explain **all** replies from the beginning.

Write z_i = 4 × (s_slow − s_i), t = W × K − 500 × (s_slow + g). The possible offset intervals for a new query are [L + z_i, U + z_i] where

    L = floor((t − W)/125) + 1
    U = floor((t + W − 1)/125).

Intersect each interval with the corresponding history. Always U − L ≥ 519. For every integer h there is a count with L ≤ h and U ≥ h + 260. At the first step a sufficiently large count divisible by 125 gives width 520 and nonnegative lower bounds. The browser chooses the first count that gives both properties.

The proof uses 18 matrices B. An entry bounds lo_i − hi_j for the three history intervals. At each step C bounds the query differences z_i − z_j. A certificate supplies two possible successor matrices X and Y. Entry by entry each must be at least B and C − 519. In addition for every i,j,k,m it must satisfy

    B_ij + C_km ≤ X_im + Y_kj + 260
    B_ij + C_km ≤ Y_im + X_kj + 519.

Choose h as the minimum of hi_j + Y_kj − z_k over k,j. Choose a count as above. The new intervals obey Y, or an inequality that prevents Y forces X. At the leaves two different diagonal entries are at most zero. Both intervals are therefore nonempty. The certificate has 37 transitions and a cover for the first question. Lean checks the cover for every allowed path. The inequalities do not assume any particular grid term. They hold even for grid choices conditioned on the whole history.

The separate four-test obstruction for the packing pair uses extrema of two sets of centers. See Envelope.lean and NoFour.lean. With each new test a common answer can preserve enough room for two fixed costs. After four answers both worlds have a compatible nonnegative integer offset.

## Why a fixed list needs 18

For Slow pack and Scalar pack there are 65 rival pairs that only high-contrast tests can distinguish. Each such test separates at most eight. Eight more rival pairs need low-contrast tests, each of which separates at most one. Hence at least nine high and eight low probes are needed. The 17 tests listed above, including all nine possible final grids, attain this bound.

With only those two contrast ranges available, another 18 pairs, this time Legacy versus Slow pack, need at least nine low probes. Including any middle-contrast test already takes the list to 18. Adding the one-block f16-mish test to the list of 17 suffices. The exhaustive check tests all 32,512 residues of the first shared cost for every cross-group comparison. It bounds the second cost by intersecting integer intervals, so neither cost has an arbitrary upper cap.

## Proof entry points

- Counter.lean and Signatures.lean link the instruction model, counter semantics, nonnegative durations, query pools and within-group obstruction.
- Eighteen.lean proves pairSharp and menuSharp for fixed choices.
- Five.lean proves pairBudget. Six.lean proves sixSplit.
- Windows.lean and Moves.lean prove the interval and two-successor rules.
- Certify.lean, Zones.lean, KeepOne.lean through KeepFour.lean and NoFive.lean prove noFive and completeBudget.
- web/counter.mjs implements the strategies. web/audit.mjs checks them independently of the Lean evaluator. To check all first answers, subtract a multiple of 125 counts from every reading and the corresponding multiple of 32,512 quarter ticks from the offset. All score comparisons and the special last choice are invariant. Allowing signed offsets in this check covers every nonnegative case.

The worst-case cost is a number of observations. No result here ranks two real kernels or proves an instruction issue policy for silicon. Changing the counter period, bounding the offset, adding variation of the true duration or exposing more observations changes the problem.

# How many kernel timings identify the instruction rule?

A CPU experiment on the small-grid Virtual B300 model. There are two separate results. The first is a decision problem using only instruction paths. The second checks the assumptions against existing B300 measurements. The predictor has no fitted offsets, no per-kernel timing multipliers and no access to measured performance.

## Run

Unpack the ZIP into an empty directory. Use Python 3.10 or newer, Node.js 22 for the independent simulation and Lean 4.37.1 for the proofs. No third-party Python packages or GPU are needed.

    python3 -BSu run.py
    python3 -BSu run.py --node
    python3 -BSu run.py --fresh --resume

The first command checks digests, regenerates three Lean data modules and compares all four summaries byte for byte. The second also runs the instruction model, the query decisions and the archived tests. The last compiles 189 Lean modules and rechecks the declarations with leanchecker --fresh. This is a substantial CPU job. To compile only, use --lean. The --resume option checks the source, dependency, compiler and binary digests before reusing a module in checked/. Remove that option for a complete rebuild. Use the top-level SHA-256 from the publication to verify the downloaded ZIP before unpacking. Its internal digests check consistency.

## What is observed?

Each active SM has one four-warp block. The grid has 1 to 148 blocks and uses dispatcher D. The compiled instruction sequence, operands, issue choice, resource rules and service rates are those of the previous small-grid experiment. The 74 new paths correspond to 81 operations. The other 30 paths correspond to 35 earlier BF16 operations. Paths with identical projected instructions share records. Both pools are available for study. There are eight instruction rules. Pipe, Wait and Own have identical clocks under the observation contract, leaving six distinguishable classes.

Within a single experiment a world has one rule, a common integer read response floor 294+p with p in 0 to 140 ticks, and an unknown nonnegative common offset o in quarter ticks. A read may take either allowed route. Each reported time has its own integer error between −e and +e, with no cancellation assumptions. A tick is 125/254 ns at the nominal 2,032 MHz. The machine does not need to expose a quarter-tick timer for us to compare decision rules on that mathematical scale.

Subtract the known grid cost in quarter ticks (four times shortClock). The ideal remaining signal is

    4 × (s + p + max(0, p − k)) + o.

Here s is the first local store tick at the lower endpoint. The knee k is 140 on 100 paths, 0 on three and 0 or 9 on the remaining path depending on the rule. The extra term appears when there is a dependent second read. On any set of single-wave paths p and o are confounded. All tests in a transcript must have the same rule, p and o. Two rival worlds may use different values. Each answer is allowed its own error.

## Minimum experiments and sharp error limits

These numbers are the largest tolerable integer e per probe, in quarter ticks, before conversion to nanoseconds. A dash means impossible even with exact readings.

| Pool | Selection | 1 | 2 | 3 | 4 | 5 or more |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| New | Fixed | — | 3 | 3 | 16 | 17 |
| New | Adaptive | — | 3 | 16 | 17 | 17 |
| Combined | Fixed | — | 7 | 7 | 17 | 20 |
| Combined | Adaptive | — | 7 | 17 | 20 | 20 |

Two fixed tests identify the class at low error. Use FP16 Mish and FP16 tanh backward in the new pool, or FP16 atan and earlier BF16 log-sigmoid in the combined pool. Adding BF16 approximate GELU backward as a third exact observation recovers the common delay and offset as well. Even an adaptive pair cannot always recover all three unknowns. This is an identifiability result. The recovered values never change a kernel forecast.

For the new pool, first query BF16 angle and BF16 GELU backward. If the second normalized answer exceeds the first by less than 4,000 quarter ticks, ask BF16 approximate GELU backward. Otherwise ask FP16 tanh. For an optional fourth observation use FP16 ceil in the latter branch. The former branch already suffices and the formal tree merely repeats the third observation. For the combined pool, use BF16 heaviside and FP16 GELU backward first. Keep the approximate GELU question and use earlier BF16 asinh and ceil in the other branch. A fixed design needs both possible third questions and, at the largest tolerable error, the ceil question.

At e = 18 on the new pool or e = 21 on the combined pool, a Pipe world with p = 75 and a Merge world with p = 83 have a common reply to every query. Repeating any question or choosing it after previous answers does not help. The two worlds and offsets are counterexamples in the decision model.

## Integer nanoseconds

A total time q in quarter ticks encodes as ceil(125q/1016) ns. An integer code v gives the complete interval

    [floor(1016(v−1)/125)+1, floor(1016v/125)].

Its midpoint rounded down costs at most four quarter ticks. Code 8 can come from both 57 and 65, so no point decoder has a smaller worst-case loss. The adaptive tree uses this midpoint to choose its next query. Adding four to e gives a sufficient budget test. The table is sharp only for the original quarter-tick observation model. The browser retains the full integer interval for inference. For a fixed class and p, shift each interval by the grid term and predicted signal, widen it by e, and intersect with all other intervals and the nonnegative integers. Retain every nonempty offset interval. A blank candidate set rejects the contract.

## What the boards already rule out

The 140 recorded inputs per board are all single-wave paths. Their common read delay and offset give one shared term C = 4p + o. Every nonnegative integer C is possible by choosing p = 0. This creates a deliberately favorable test for a shared delay. For each rule subtract its predicted quarter ticks at p = 0 from the decoded interval to obtain [L_i,U_i]. All intervals are positive here. The smallest extra symmetric allowance is

    max(0, ceil((max_i L_i − min_i U_i)/2)).

The interval endpoints come from the median of 21 samples, their full range, or that range extended by 32 ns on both sides. The optional 3% test multiplies the lower endpoint by 0.97 and the upper by 1.03, rounding inward to integral nanoseconds before decoding. This asks whether any integer in that comparison window can be explained after adding a per-reading perturbation in quarter ticks. It is a sensitivity calculation. The bounds do not measure noise or diagnose its cause.

| Comparison window | A | B | A with 3% | B with 3% |
| --- | ---: | ---: | ---: | ---: |
| Median | 419 | 533 | 86 | 208 |
| Full range | 189 | 419 | 0 | 90 |
| Range ±32 ns | 0 | 159 | 0 | 0 |

These are minima over all six classes in quarter ticks. For the medians they are about 51.55 ns and 65.58 ns. A zero means that at least one common-offset explanation survives that window. It cannot validate a specific mechanism. The comparison with the probe limits is a reason to investigate the observation contract before interpreting real device timings as clock-rule identifiers.

Exactly one seven-input subset retains every entry of this table. Its zero-based indices in summary/past.json are 3, 8, 56, 75, 104, 88, 107 in the order used by the proof. Seven disjoint groups each have to contribute one input. Five groups are singletons. There are two and five choices in the last groups. Nine of the ten combinations have explicit counterexamples. The minimum applies to the retrospective best-class error bounds. New inputs and the bounds for each individual rule are separate questions.

## Evidence map

* build/Study.md gives the scope. build/Bridge.lean and UniqueDelay.lean connect the observation formula to the accepted grid executions. Catalogue.lean verifies the tables for all eight settings. Policy.lean and FixedOptimal.lean give both directions of the budget theorems. PerfectClocks.lean handles exact recovery. Quantization.lean handles integer observations.
* build/SmallPanel.lean contains 5,880 sample values. FromSamples.lean and SampleLink.lean recheck the medians, extremes, observation construction and rule correspondence. TimingTest.lean and PastClocks.lean prove 72 sharp per-class results. UniqueSeven.lean proves the unique minimum subset. ChoiceResults.lean imports the complete argument.
* web/sim.mjs schedules the warps. web/choices.mjs provides the forward simulation, compatible-world filter and diagnostics. web/audit.mjs compares them to the source instructions, tries cross-class pairs and tests the archived certificates. Run it using --node.
* The previous small-grid archive has SHA-256 b3c62025ba17a1db5669545c705ec33fe64fc4aab958e18732850357e89b6924. All required proof sources and data are included here.

Lean checks the model and the numerical statements supplied to it. It does not verify the physical correspondence of the chip, the instruction extraction, the measurement procedure, or the browser implementation. The independent software checks address transcription and execution differences. The 81-operation blind test is unchanged.

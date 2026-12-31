# FlashInfer top-k · measurements and checks

Each board is evaluated separately. These are tests of two schedules for the same compiled kernel. The two schedules are simulated. The real device is never forced to use either one. See README.md for the original assumptions and the complete input generator.

## Reproduce

Use an empty directory and extract rank-results.zip. Leave the optional original rank-predictions.zip outside that directory. Run commands from the extracted directory.

- `python3 -BSu results.py` verifies the manifests, rechecks every dispatch and output record, reconstructs the medians and scores from individual activities, regenerates the Lean instances and checks the store-width summaries.
- `python3 -BSu results.py --forecast ../rank-predictions.zip --lean` also compares each file in the earlier archive and runs the Lean checks with Lean 4.37.1.
- `python3 -Bu results.py --width 2560` regenerates every input and instruction path for this width. It recomputes all four wave variants, refill, the instruction differences, and the four store-width intervals. See README.md for environment requirements. Use `--all` for all twelve widths. This can take many CPU hours and needs scratch space for the tapes.
- The B300 observations are files in A or B. Use the included results rather than a machine-specific runner for this reproduction. Hardware identity, scheduler access and deployment details are excluded. The launch, driver, library versions, clock samples and activity intervals are retained. Raw tensors are regenerated from seeds. The archived hashes record output checks. They cannot prove how the observations were collected.

## Accuracy

Each shape uses 24 isolated CUDA Graph replays with identical input. The score discards the first three activities. The forecast is the ceiling in nanoseconds of ticks divided by 2.032. For 21 durations of a shape take the median y. Average |prediction / y − 1| over shapes with equal weight. Familiar shapes use new inputs. The 48 new shapes also give 24 comparisons of y(t+1) / y(t−1). The ratio error is the absolute relative error of that quotient. A common multiplicative error cancels in the quotient. A common additive delay does not. The paired statistic answers a different question from the main score.

ClockGap and ClockKink bound the difference of absolute relative errors for rational targets in a positive interval. RankA or RankB contains both directions for all shapes, familiar shapes, new shapes, both boundaries and each boundary separately. For a pair with numerator in [u,v] and denominator in [a,b], the allowed ratio is [u/b,v/a]. Each direction rounds a lower bound down to a millionth. Divide the summed bound by the number of terms and by 10,000 for percentage points. Each endpoint loses less than 0.0001 percentage points. These are worst-case comparisons over the recorded ranges. Future timings can lie outside them.

## Extra time in nanoseconds

This additional analysis was chosen after examining the first board. Each target is the difference between the two medians, with admissible interval [min(after) − max(before), max(after) − min(before)]. Compare this with the corresponding difference of forecasts. A delay common to the two launches cancels. A zero or negative difference is valid.

ClockDelta and RankDelta bound the sum of absolute errors of waves minus those of refill, in nanoseconds. For a single pair, |a − z| − |b − z| is monotone in z. Either endpoint can give the minimum, according to the order of a and b. The bounds use each pair’s own interval and divide by the number of pairs to report the mean. A positive interval favors independent refill.

## Store widths

CreditBand.lean proves a conditional result for policies that observe feedback through the specified completion events. The final time includes the drain. In the simulator, an off-chip operation with a producer or async-copy effect can influence future grants. The checker stops certifying a wave when feedback diverges. It also requires that the earliest and latest drains agree. This permits unobserved store completions to differ. Shared inputs and identical prefixes allow us to reuse a wave across launches.

Profiles 0 and 1 vary the one-tick stores that differ under the alternate traversal. Profiles 2 and 3 vary all one-tick global stores. Even profiles use [32,64] bytes and odd profiles [32,128]. Each occurrence varies independently. All other instructions, their order constraints and local footprints remain fixed. The conclusion applies to the stream clock with whole waves and the given tapes. It says nothing about cache timing, dependent loads on the device or a different scheduler.

The Lean proof covers the interval argument. The C++ checker supplies the finite schedules and feedback tests. Python verifies the mapping to each prediction and to the stored observations. Compilation, the trace decoder, captured data and the faithfulness of this abstract machine to the hardware remain separate assumptions.

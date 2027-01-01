# Three consecutive device durations after a disjoint sweep

This is a retrospective transfer test on an earlier B300. The logs have been used in prior research. The 1,134-case primary test and the separate new repeated-launch registration remain unchanged. The test here does not depend on either of those measurements.

## Operators and sizes

Use the known dispatch signatures for the complete full-width vector paths. Take every operator in the 410-launch static catalog with 128 threads, a single warp path, one to three reads of 512 bytes and one final 512-byte store to disjoint tensors. Require 4 CTAs per row of 4,096 elements, a matching signature and matching compiled resources. The selected functions are ATen add, multiply, SiLU, GELU and tanh GELU. Use all 6 row counts in history4 and all 12 in historyblind for all five. Verify the call graph descriptors by equality before attaching measurements. The transfer depends on the same compiled path, aligned pointers and access pattern. A signature alone does not imply this.

## Forecast

Convert the same instruction costs, register lifetimes and waits from the original catalog into the exact numeric format used by the 116-program repeated-launch simulator. No input contains a duration, fitted constant or result code. Use identical unmodified WebAssembly with two layouts and both whole and split HBM service. Start with every observable input tag absent, reset all queues between calls and carry only LRU state. Execute three launches even after exact state recurrence. Record all timing fields and per-read counts. Replay with independent election order and per-tag validation. Freeze this plan, inputs and initial forecasts before reading the matching time triples for this comparison.

## Timing extraction

These are single-kernel target graphs. Each observation has two primers, then one or two intervening graphs or no intervention, then the target. Take the final target after the selected intervention as launch 1. The first and second primers of the immediately following observation are launches 2 and 3. The code synchronizes the stream after each graph. These are consecutive target calls with the same buffers and no explicit additional GPU work between them. Never cross a descriptor. Exclude round zero and incomplete transitions, retain transitions across subsequent round boundaries. Check randomized order against the original seed. Retain every available trial. Do not trim outliers.

Primary interventions are the largest disjoint sweeps in each archive, 384 and 320 MiB including input and output. Each is larger than twice the modeled L2. Sensitivity cases are all other interventions with at least 126.5 MiB of distinct disjoint read plus write bytes. Include the two disjoint 64 MiB sweeps. In the stated two-partition model, a distinct home allocation of at least the half capacity per partition is sufficient. Scratch allocation on real hardware, concurrent traffic, clock changes, actual LRU behavior and the lack of stray accesses are unresolved conditions.

## Evaluation

Report the number of cases distinguishing the service rules and layouts. No conclusion between indistinguishable rules. The main score is the mean absolute error of the predicted drop from launch 1 to launch 2, using the median of the paired differences at every size. Score the change from 2 to 3 and the sum from 1 to 3 similarly. Compare with a zero change control. Equal weight per input in the primary panel. Report medians of the absolute durations separately, signed error, mean absolute error, MAPE, within 10%, sign of observed change, number of cases outside the observed range, per-kernel breakdown, timing variability and worst witnesses. Use 2,032 MHz with no overhead or correction. Check two additional questions separately.

* What is the least additive tolerance needed by each model for one constant nonnegative overhead per input across the three positions? Use fixed 2,032 MHz and independent 1,800–2,400 MHz choices. Use both the position medians and their full measured ranges.
* At each position how many changes are inconsistent with a single value across the two positions even if a prediction can live anywhere within each full trial range? Repeat at 32 ns expansion on both ends. These are finite data claims only.

If observations are missing or the engine cannot handle a case, preserve and disclose the failure. Keep every kernel and every existing result. The five kernels and two archives share a device and do not constitute independent samples of other B300s.

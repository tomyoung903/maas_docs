# Can three instruction delays explain which kernel finishes first?

This is a falsification test of one uncalibrated timing model for short GPU kernels. It leaves every published prediction unchanged. The observed BF16 data are retrospective. No timings for the prospective FP16 examples are inputs to this analysis.

## Reproduce

Unzip the archive into an empty directory. Run from that directory. No network access, GPU or extra Python modules are needed once your tools are installed. Tested with Python 3.12, Node 22 and Lean 4.37.1 on Linux.

```sh
python3 -BSu run.py
python3 -BSu run.py --node
python3 -BSu run.py --lean
python3 -BSu run.py --fresh --resume --node
```

* The default checks digests and regenerates 115 Lean data modules and all three summaries from the inputs in a temporary directory. This includes rebuilding the symbolic clock functions before opening the measurements.
* Node independently decodes the retained times and instruction records. It checks the order constraints for all 37,200 triples in the proven box, with zero allowed. It also checks 5,181 producer links, 5,400 block simulations, 799,200 grid computations, 9,600 full runs, 714,840 ordered contrasts and 10,360 possible shared readings.
* Lean builds 527 modules under `checked/`. This is a substantial CPU job. Allow hours on a busy machine. The toolchain file selects the required version. No mathlib is needed. Use `--resume` to reuse your own digest-checked outputs from a previous run. Use `--fresh` for a build followed by `leanchecker --fresh` on the final import closure. To start over, omit `--resume`.

The archive contains no compiled proofs. Hashes in `digests.json` check consistency within this copy. Compare the whole ZIP digest with the one on the experiment page to check provenance.

## The question

Take the Pipe rule and change only the three global delays from issue to result availability for EX2, RCP and RSQ. Call them E, R and S. The baseline is (38, 42, 40) model ticks. Service intervals remain (4, 8, 8). All programs, other instructions, block placement, memory rules and shared delay conventions stay fixed. We ask which triples can preserve the observed order when the conversion from model time to elapsed time is allowed to be very generous.

There are 35 BF16 operator names, 30 distinct instruction paths, four block counts (37, 64, 147 and 148) and two boards. The 64-block case has shape 16 × 4096. This gives 280 rows with 21 retained launches per row after three warmups. Each comparison uses the same board and block count.

The observable is the archived integer code K obtained by rounding the duration in ns divided by 32. For this experiment only, suppose it equals floor(X + phase) where X is the actual duration in counter periods and 0 ≤ phase < 1. An independent phase and duration are allowed for each launch. The timestamps do not establish such a physical counter. In particular their recorded endpoints do not all sit on one exact 32 ns lattice. See the [timestamp audit](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/transfer/stamps/) and [CUPTI activity API](https://docs.nvidia.com/cupti/api/group__CUPTI__ACTIVITY__API.html).

For a row with median code k the possible nonnegative median durations v are exactly those satisfying |v − k| < 1 in periods. The proof uses scaled natural numbers with arbitrary positive common denominators. A different nondecreasing conversion from tick count to median duration is allowed for every board and grid. Such conversions exist if and only if every pair of rows whose median codes differ by two or more has strictly ordered tick counts in the same direction. For sufficiency, a running maximum of the lower half-period witnesses works, even for equal tick counts. A single shared time shift per group cancels. This test discards gap sizes, comparisons across groups and statistical generalization.

## What the evidence eliminates

The panel yields 3,191 directed comparisons. Six of eight frozen rules break 19 on A and 13 on B. Legacy and Rate pass the order test. For example BF16 log10 took 64 to 95 ns longer than tanh in all eight groups by raw median. Pipe puts it 4 ticks earlier.

For any nonnegative integer E, R and S, testing the eight pairs in `summary/order.json` under `chosen` is equivalent to testing the full panel. These pairs involve 13 recorded rows. No subset with fewer comparisons or fewer rows can preserve every answer, even if only strictly positive delays are considered. Each entry of `tests` contains two program indices, the necessary tick gap before the grid term, and a positive triple exposing the loss of that type of comparison. The minimum concerns subsets of this evidence, not the number of physical laws or of arbitrary new experiments.

Lean derives E ≤ 39, R ≤ 30, S ≤ 29, E + R ≤ 63 and 4E + R ≤ 174 before counting. The caps alone are insufficient. In the threshold table `sheet`, use the first upper endpoint ≥ E, then the first upper endpoint ≥ R. Its value is the minimum S, with 30 meaning no solution. Also enforce all three caps. Exactly 29,742 positive triples survive, or 32,600 including zeros. Every survivor differs from the baseline by at least 28 ticks in total absolute change and at least 12 ticks in one coordinate. (33, 30, 29) attains both bounds. It is a mathematical witness, not a chosen device setting.

A separate check restores time units. At a hypothetical 2,032 MHz and 32 ns per count, with one free offset per group, even the best of these triples must leave a range of residuals wider than 10548/1016 ns on A and 7024/1016 ns on B. The pairs giving these bounds do not depend on the three delays. On B, even an arbitrary nondecreasing conversion shared across grids fails for two programs assigned 646 ticks. An extra cost per grid would have to grow by at least 12 ticks from 37 to each of 147 and 148 blocks. This is a necessary condition only.

## Predictions to test on fresh inputs

The modeled domain is 1 to 148 blocks, one four-warp block per occupied SM. For each run the read lag is uniform at 294 + p ticks with integer p from 0 through 140. The captured programs include 30 archive paths and 70 prospective paths. Four further GELU backward paths with a deferred read are outside this reduction. Each curve is a maximum of affine functions of E, R and S. Add the grid term and p to obtain the final clock.

* FP16 log10 minus tanh is −21 ticks under Pipe. Every positive survivor gives +25 to +95 ticks. No other ordered contrast in the 70-path set guarantees more than 18 ticks on both sides of an order reversal at the same grid size.
* FP16 asinh minus log10 is 381 ticks under Pipe and at most 266 for every survivor. Suppose times have an unknown fixed nonnegative additive offset, with arbitrary errors on each reading bounded in quarter ticks. Two readings distinguish the families exactly when the bound is less than 115 quarter ticks per reading. One reading can always be mimicked. At or above 115, one pair of settings with fixed offsets admits common answers for all queries, even adaptive ones.
* If only 32 ns codes are returned at the nominal clock, the original rule with lag 294 and the witness with lag 352 can give the same answers to all 70 × 148 queries, even with the same extra offset and separate phases. This is a worst-case obstruction. A measured duration with enough independent precision would be more informative.

These are conditional predictions. Real differences in frequency, phase, cache state, launch behavior, scheduling or unmodeled work can contradict both models.

## Proof map

* `Planes`, `SymbolicWarp`, `Response`, `ShiftGrid` and `UniformClock` establish the clock formula. `Compiled*`, `Corpus` and `Prospective` connect the curves to the instruction streams.
* `Grants`, `GapOrGate`, `ReadyByIssue`, `Producers*` and `OperandAudit.certifiedClock` check the supplied operand edges. 4,751 are covered by accumulated issue gaps, 424 by a direct wait and six by a wait on a later writer with equal delay. The input dependency extraction and disassembly are outside Lean.
* `TraceLink` and `Trials` link the panel to the retained records. `MedianPhase.attainable` and `RankOrder.equivalence` prove the phase and monotone conversion tests. These labels name files and declarations, not Lean namespaces.
* `ForcedPairs`, `Necessary`, `Sufficient`, `Reduction` and `Smallest` prove the equivalence and lower bounds. `SliceCheck`, `Thresholds`, `Population` and `Frontier` certify the count and limits.
* `Falsifiers`, `Reversal`, `Discriminate`, `TimingTrap` and `OrderAudit` cover gap size, prospective tests, precision limits and the unchanged eight settings.

Raw inputs and inherited model definitions are taken from [choices.zip](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/transfer/choices/choices.zip) and [stamps.zip](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/transfer/stamps/stamps.zip). The trust boundary includes the archived records, code extraction, association of paths with records and the modeled transition rules. Neither hardware completeness nor kernel optimality follows.

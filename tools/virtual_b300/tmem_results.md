# Tensor Memory results on B300

Run `python3 -BSu results.py --synthetic --lean` on Linux with Python 3.11 or later and Lean 4.37.1. For a quick check omit the flags. All stages use archived inputs on the CPU. The timing windows are in SM ticks. Anonymized observations retain warp start and end offsets, SM labels, warp labels and repetitions. See TMEM.md for the experiment registered before the first device run. The original forecasts and the board records remain separate.

## What changed after the first device run?

The shared 512, pooled 1,024, local 128 and local 256 tests and the 28-pair comparisons were registered. The examination of all possible partitions, the smaller evidence sets and the adaptive tree were developed after seeing board B. They do not change any forecast.

A group of warp positions is represented by an eight-bit mask c. For an active mask m and inclusive interval T the constraint is

    4,161,536 × population_count(c & m) ≤ R × T

R is a nonnegative integer in logical bytes per tick. A grouping passes exactly when all of its groups pass all measured inequalities. It can still be physically wrong. Passing only says that the necessary volume inequalities leave it possible. Rates over 256 here are alternative ceilings under test. No per-kernel calibration is applied.

For each mask the shortest window implies every longer one. The Lean file GroupCard for each board contains these 255 shortest windows and 17 observations from the first pass at width 32. The reader checks each literal against the trial records. Lean proves these two collections admit exactly the same integer bounds for all nonempty group masks. Removing an entire required activation mask strictly lowers a bound even if every other measurement is retained. Thus any subset of these measurements with the same power needs at least 17 observations. The Python check also repeats the analysis with each of the other six passes.

CapacityCard uses the first proof to classify layouts with at most four fixed groups and to find the minimum common integer rate in every perfect pairing. tmem_groups.py independently enumerates all 4,140 set partitions of the eight labelled positions. It counts the smallest number of recorded masks that isolate the suggested layout in two restricted classes. For this check it compares the strictest permissible rate of 255 for the lower bound with the least restrictive rate of 508 for the witness. It replaces any weaker question with one whose surviving set is contained in the original. It then enumerates all smaller sets of the remaining questions.

There is a separate identification problem in CollisionTree.lean, RareColumn.lean and FixedCollision.lean. An ideal binary answer tells whether a selected set contains any complete pair. Lean verifies a tree of depth seven for any one of 105 perfect pairings, and proves six adaptive questions or seven fixed questions cannot suffice. This does not imply a timing oracle. On the real traces, the audit compares elapsed ticks to 32,512, the necessary time for two readers behind one 256-byte-per-tick resource. Finishing sooner rules out sharing under the measurement assumptions. A longer time alone cannot prove sharing. The reduction using only exclusions requires no such converse.

The raw register writes for every inner iteration are not directly observed. Final-value checks, disassembly and stable counter readings support the assumptions. They do not establish a physical layout, a hardware throughput guarantee or timing accuracy on other kernels.

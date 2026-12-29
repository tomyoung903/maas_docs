# Building a virtual B300

Unzip to a fresh directory. Use Python 3.12 and Lean 4.37.1. Elan can select the version using the included toolchain file. Run `python verify.py` from the extracted directory to check the file digests and type-check the proofs in dependency order. The script uses a temporary directory for compiled modules. Only Lean's standard library is required.

## What is proved

* VirtualB300, MinimalState, Cyclic and Closed define the five queues and the issue and slot rules. Minimality concerns all legal continuations and the final completion time. Optimality concerns a fixed order of slot-independent demands with nondecreasing delay.
* KernelTests gives a conditional testing policy for independent candidate intervals. No uniform bound on actual hardware error is assumed by the evaluation.
* ServiceLimits, MeasuredService and SharpService give exact lower bounds and example fits for a family of fixed-cost models.
* RankBoundary proves the prefix-count rule given an ordered rank cut and early termination. BitBands and BitEvidence treat the observed bit sweep. They check three labels at 3% for the selected cases.
* Menus and MeasuredMenus check 352 predictions and 14,432 supplied samples for five finite implementation menus. The predictions and observations are inputs to Lean.
* HistoryBound and HistoryPairs address how many memory histories can share a forecast under a 3% relative error target. HistoryPairs checks the sufficient codes and necessary separations for a finite 528 × 23 table.

No statement proves the firmware scheduler, cache replacement, compilation, collection of samples or an unrestricted optimum on a physical GPU. The data here are numerical evidence and selected summaries. This archive excludes raw platform logs.

## How to read the tables

The first dimension `t` counts rows, or KV positions for the MLA decode experiment. `d` denotes the width. Durations carrying a `_us` suffix are in microseconds. The suffix `_ns` indicates nanoseconds. Each filename below is in `tables/`.

* `blockstudy.csv` and `cpu-blockstudy.csv` are the matched warm observations and forecasts. Exclude `fi_softmax` for the 30 primary operators. Replacing `at_sdpa` with `fi_softmax` produces the strictly single-launch panel. Average 100 times the absolute difference between the forecast and measured median divided by that median, giving each case equal weight.
* `blind2.csv` and `anchors.csv` describe a separate transfer exercise. Keep previously unseen implementations separate from known implementations evaluated at new widths. The anchor columns simulate access to a growing number of reference timings on each new implementation.
* `contests.csv` and `contest-candidates.csv` compare equal inputs at 32 shapes per family. Unit-scale FP8 GEMM uses integer E4M3 values from −7 to 7, with exact agreement with the FP64 reference rounded to BF16. For the other problems, accept absolute deviation at most 0.02 times the absolute FP64 reference plus 0.014 for RMSNorm or 0.017 for the remaining three. The RoPE path assumes the lookup table is ready. The time of setup and output checks is excluded.
* `bits4.csv` summarizes the one-bit sweep. Position 1 denotes the sign bit. `bucket4.csv` reports nanoseconds. The names p1 through p4 specify the first differing byte in the input generator. The corresponding counts of eleven-bit passes are 1, 2, 2 and 3. Each cell has 19 retained measurements.
* `historyblind.csv` contains 13-sample target medians in microseconds under 23 histories. The column `y` is the target. A positive first code below 500 is a same-range sweep in combined read and write MiB. Negative codes indicate a disjoint range. Codes of 500 plus the size denote half overlap. Zero means no sweep. Second codes 1001 and 1002 are delays. `history-contrast.csv` compares pairs of equal sweeps in microseconds. `paired-codebook.json` gives the finite encoder and the separating witnesses.

The companion CPU download evaluates the models with no timing table from the warm test as input. The memory extension was developed using the earlier history panel. Its in-panel predictions are fitted estimates. See the article for split definitions and limitations.

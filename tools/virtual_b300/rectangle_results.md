# Two ways to spread an FP8 product over a B300

Each kernel computes 128 output rows. K is reduction depth. N is output width. The primary panel predictor and a separate instruction predictor were fixed before timing. They received no observation of the new running times. The archive retains the correction to the profiler-name check made before the experiment.

## Run from this folder

Use Python 3.10 or newer. The default uses only the standard library. The optional proof check needs Lean 4.37.1. The optional event comparison also needs leanc and a C toolchain.

```sh
python3 -BSu check.py
python3 -BSu check.py --lean
python3 -BSu check.py --events 107 stream all
```

The last command regenerates the full grant lists for the first and last CTA of one grid. Use `all all all` for all 1,290 native executions. This is a substantial CPU job. The first command verifies the stored summaries and digests only. The separate JavaScript implementation runs with Node 22 or later. For example, use `node instruction/run.mjs 12288 4480 stream`. No calibration file or GPU is required. See the original two prediction records in `panel` and `instruction` for the simulators, their scope, predeclared comparisons and optional full rebuilds.

## Scores

* In each of two independently shuffled passes, each shape has 24 sequences. The first three sequences are discarded. Take the median of each arm's 21 kernel durations. Keep the first call after a 256 MiB buffer update separate from the immediate repeat. In the absence of cache measurements neither arm establishes the contents of any cache.
* The main score is mean absolute percentage error over the 126 new shapes, both passes and both arms with equal weights. The five previously known shapes remain in the logs. Three are block-scaled inputs, and two use different kernels. The instruction panel covers 129 block-scaled cases only. The per-axis changes use all 129 as originally specified. Only the new 126 enter the headline score.
* The primary panel uses one simulated service per tile. The instruction comparison pairs `cold` with the first call and `repeat` with the second. The other policies, including `stream`, are diagnostic. Their clocks were fixed in advance. No winner selected from these scores replaces the original forecast.
* Measurements include the launch graph descriptors, independent output checksums, related marker clock records, and relative kernel events from which every sample is recovered. All GPU addresses, machine and account identifiers are omitted. The 256 MiB update, markers and host activity are outside the reported kernel duration.

## What is proved

The post-measurement diagnosis compares shapes with the same aggregate work. The two examples at indices 107 and 2 have K × N equal to 55,050,240. Trace 107 has 70 blocks, trace 2 has 96. The resource vector contains total FLOPs, block count, five traffic counts and five warp instruction counts. The five byte classes in the stream model are data loads, scales, outputs, stack stores and stack reads. The warp grant totals follow the resident, cold, stream, private and repeat scenarios. The totals extrapolate from representative workers. They are simulated values.

A rule monotone in this vector predicts no greater duration for 107. If the measured durations instead satisfy a > b, then even the best such rule incurs a fractional error at least (a − b)/(a + b) on one of them. `RectanglePair.lean` checks the order and four numerical implications. Using favorable repeat medians gives an error floor of 9/77 on A and 169/1461 on B. Allowing any of the individual repeat samples in each case gives 155/1467 on A and 17/163 on B. `TotalOrderBound.lean` proves that pair inequalities are jointly necessary and sufficient given any fixed preorder, with a common integer time denominator. These results cover all monotone functions of those totals, including arbitrary bottleneck maxima with nonnegative costs. They allow a separate rule per arm. They do not constrain predictors with per-block depth, occupancy effects, extra state or an order that is not monotone in those totals.

The pair was selected on board A after reviewing its records. It illustrates the limitation of the model. The observation archive recomputes the pair and all ordered comparisons. The same pair was published before the board B measurement and checked there without reselection. The proof checker reads all four sets of endpoints back from the Lean source and compares them to the reconstructed observations.

The saved event digests compare 645 first-block traces with the independent Node implementation. For the first and last block comparison, the normalized hash keeps the first 11 scalar fields of each grant, converting the enabled mask to an activity flag and removing address words. The full hashes still distinguish address and lane patterns. Agreement of the endpoints does not prove uniformity of the intermediate blocks, simulator equivalence for every possible input, or physical latency.

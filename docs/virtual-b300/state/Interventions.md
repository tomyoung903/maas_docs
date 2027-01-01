# What must the virtual GPU retain between kernels?

## Scope

This is a retrospective transfer study. Other analyses have already seen measurements on this board. We transfer instruction and memory hypotheses to 528 synthetic calls of 44 operators at 12 sizes with width 4,096. None of the 528 operator and size tuples occurs among the 6,052 training-free archive examples. We do not reuse the earlier timing predictor. Freeze this plan, both issue engines and the per-scenario predictions before joining any times to these runs.

Each observation replays the target twice, runs zero to two intervening kernels and replays the same target once. The duration of the last replay alone is the response. All programs have one GPU activity. The first shuffled round is discarded by design. We use all 13 remaining rounds without outlier trimming. Retain the shuffle, priming times and sweep durations as diagnostics. The predictor receives none of these timings.

## Forecast

The primary experiment covers all 456 dispatches for which we found a complete static path rule. It spans 38 operators. Each path comes from a matching dispatch with the same block dimensions, signature, occupancy and resource metadata. Reconstruct complete tile multiplicities or grid-stride iterations at the new size. The inputs are conditional reconstructions. A signature does not certify a binary or dynamic path on its own.

The primary cache rule considers the disjoint read and write footprints of the operation, each rounded up to 128-byte tags. The scratch reads and writes touch separate arrays. Count their distinct tags, including overlap between sweeps. Model capacity as 1,036,288 fully associative tags. The target visits its tags in an identical cyclic permutation, once per pass. The read phase is hot if the union of target and scratch tags fits. Otherwise it is cold. We apply that decision to all read instructions in the path. This deliberately coarse hypothesis separates set retention from the hit latency. It cannot express partial eviction, within-call reuses or admission jitter.

For both endpoints, use the same control fields, instruction lifetimes, scoreboard, oldest-ready choice, cohorts and wave drains. Charge each store to the shared service queue in both. Charge loads and copies only when cold. Minimum waits for returning data are 294 and 434 cycles for hot and cold. The HBM link has 7,672.32 bytes/ns and the nominal clock is 2,032 MHz. Do not use a measured launch fee or a kernel-specific coefficient.

Fixed controls:
* Static local issue and all traffic on the link with no latency floors. Also score constant hot and constant cold with floors.
* Replace the distinct scratch footprint by the final sweep, the sum of both sweeps, or only the read sides of target and scratch. Keep issue unchanged.
* Use two equal partitions with a balanced half of touched tags replicated. Charge 3 tag slots per pair of tags. This arithmetic approximation tests a replication hypothesis. No B200 or B300 measured capacity ratio is used.
* Add a concurrent L2 queue charged on all reads and writes with a separate measured throughput of 23 TB/s. Run once with all stores charged to HBM and once with HBM store work deferred. This is an external sensitivity analysis, separate from the primary physics assumptions.
* Do not select a model per operator. Print all results. For all 528 dispatches, separately analyze the sufficient-state question without a schedule model.

Independent inputs come from [Table 3 of Dissecting NVIDIA Blackwell](https://arxiv.org/pdf/2612.19167#page=9), a sequential read walk and a 32-bit bandwidth probe. Neither establishes a bound on a concurrent kernel. [Fan et al.](https://arxiv.org/pdf/2609.24270#page=7) observed cross-partition replication on B200. We test whether a simple geometric version helps on B300. [PTX cache operators](https://docs.nvidia.com/cuda/parallel-thread-execution/#cache-operators) motivate separate hypotheses for stores. PTX gives no fixed LRU eviction or service-time promise.

## Evaluation fixed before this comparison

Use the median nanoseconds of each target under each scenario. Equal weight per program and scenario. Primary score is mean absolute error in the *change*, in nanoseconds, from no sweep, excluding that reference. Report the zero-change control and the average paired error gain. Also compare predicted and observed medians directly, reporting mean absolute percentage error, fraction within 10% and signed bias. Keep delay controls, single sweeps and pairs separate. Include individual operator results. Report effects with opposite signs and shape-level coverage. Store every endpoint, including failures.

For 32, 48 and 64 MiB compare two sweeps on identical regions against two sweeps on disjoint regions, with the same final sweep and the same traffic. The half-overlap variant is the third condition. The controlled change is the region of the first sweep. We cannot observe a physical hit, a unique causal path or every source of interference from GPU durations.

Group scenarios with identical target and a given candidate summary. Check the sharp common relative error needed across the median targets. Repeat allowing a target anywhere in its full sample range and expanding that range by 32 ns on either side. This last check is a sensitivity assumption. At 3% and 10%, record how many groups and programs admit no shared prediction, including real-valued predictions. Include a witness and separate results for the three equal-work comparisons. No assumption that the fastest or slowest trials represent all future executions.

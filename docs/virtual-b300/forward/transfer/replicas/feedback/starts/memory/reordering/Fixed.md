# What flips the sign of a cache flush?

This retrospective test follows the transfer study. The earlier R1A forecasts and timing changes are known. Among the 444 transfer inputs the measured median after a single 320 MiB scratch pass exceeds the no-pass median in all 444. The 240-lane LRU replay predicts a negative change in 90. We will test whether the dynamic instruction order can account for those negative changes inside the virtual model.

## Fixed population

Start with all 444 transfer inputs outside LayerNorm. Admit every disjoint case whose target footprint fits in the R1A tag capacity. Check disjointness at 32-byte sector granularity and fit at 128-byte tag granularity. There are 396 such inputs and all 90 inversions are in this group. Report the 24 too-large and 24 read/write overlap exclusions. Keep the 12 original LayerNorm cases separate as controls. Retain the three operators with unobserved access patterns as a separate sensitivity group wherever eligible.

## Executions

Use the same 2,032 MHz service machine and scoreboards. Reproduce a cold reference and then two warm calls. The second warm call represents no sweep. Cold equals full eviction. The reference durations, sector requests, masks and activity counts must match the locked R1A results. A clean warm launch has no load misses in this population. The cold launch has one compulsory miss per distinct read sector. It may include subsequent hits and pending fills.

While replaying the reference, also compute hypothetical times for all-warm loading under its order. The main variant preserves each SM's instruction order and the order of stores arriving at each of the 240 queues. Keep wave boundaries. Retain issue ports, execution resources, warp gaps and wait masks, barriers, asynchronous drains, and completion of every store. Each warm load waits 294 ticks and uses no off-chip service. The comparison also includes a stricter variant preserving the arrival order of all memory instructions. No timing observation selects any order. Break simultaneous ties according to the reference order. This defines an alternative legal issue discipline inside the model, without the original greedy choice requirement.

For each wave, show that no warm operation needs a later issue or completion time than the corresponding original operation. Use a warm reference as a negative control. Replaying a warm order with the warm rules must reproduce the warm times. Verify monotonicity and total counts per launch. For the negative controls, include at least one deliberate order or time violation in the verification tests.

## Outcomes

For the primary fixed order let C be the cold reference, W the ordinary warm reference and P the warm replay using the cold order. Report C − W as (C − P) − (W − P) in exact ticks. The first term isolates service under a fixed order. The second includes the changed scheduler decisions. A negative change requires the order effect to exceed the service effect. Report the size of both terms and both replay variants. A changed order can be better or worse. Neither one is proposed as the true hardware scheduler.

Report simulated endpoint errors in nanoseconds using the original rounded times. Compare the primary service effect with the original dynamic difference and zero change against both median differences and within-round differences. Keep every eligible case. Report how often the three predictions land in the sample ranges, and show the impact on absolute timing. This single-endpoint test cannot replace the original 22-change score. No fitting or new board data.

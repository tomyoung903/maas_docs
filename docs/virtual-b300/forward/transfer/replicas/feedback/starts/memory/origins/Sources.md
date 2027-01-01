# Where is the line served?

This is a retrospective test on the existing 126 inputs. All times have been seen in earlier work. Run the same untimed task file with 126 length-three series plus the two already registered length-twelve series. The latter are additional predictions only. Their original frozen values stay unchanged. No device durations or profiler labels are inputs to the engine. Use the same policy and the four fixed address seeds throughout each run. Take equal-weight cycle averages with no correction, no operator-dependent selector, no fitted parameters.

## Read source

Start with the 16-way set experiment, LRU, alternating SM numbers, two homes per side, 128-byte partial charging, disjoint target lines absent at time zero. The partition geometry is a hypothesis. The SM numbers are abstract. After an initial hit on a local copy of a distant home, use only the requesting cache. Otherwise touch the home and also install a local copy for a remote read. Update tags in order of increasing 128-byte part. A store touches its home and charges 128 bytes per part without a read for allocation. There is no writer to the read-only inputs. The transient queues reset between calls. Cache tags and ranks persist. This hypothesis omits invalidations, inter-launch interference and prefetching.

At 2,032 MHz convert a delay in ns to cycles by rounding up once. Use the following independent observations as chip hypotheses. The [B300 locality-domain study, Table 4](https://arxiv.org/pdf/2611.07535#page=10) reports dependent-load medians for one direction. The cache-resident pair is 135.8 ns local and 138.8 ns with a distant allocation, the latter consistent with local copy reuse. The corresponding DRAM pair is 295.3 ns and 488.8 ns. Test floors of 276, 283, 601 and 994 ticks. A remote home hit without a local copy was not isolated there. For one explicit hypothesis add the difference 488.8 − 295.3 to 135.8, giving 329.3 ns or 670 ticks. Test the optimistic alternative of 283 separately. For a placement-blind control use the interleaved measurements of 137.3 and 466.1 ns (279 and 948 ticks). The 0.1 ns rounding difference from the paper's reported subtraction is intentional. Pointer chasing, streaming, clocks, address layout and integration into the rest of this model differ from the source experiments.

A vector read pays the maximum of its four parts. Each launch keeps the same nominal service clocks and 23 TB/s cache probe as the set experiment. For a 994-tick hold, the smallest uniform 512-byte credit count per SM that permits the nominal 7.67232 TB/s at full utilization in a steady-state aggregate work bound is 50. This is a necessary occupancy calculation. It does not assert that the hardware supplies these slots. Keep the original 21 as a diagnostic. Check the separate 6.9751 TB/s read observation in [section 5.3](https://arxiv.org/pdf/2611.07535#page=12). Keep both measurements independent of our target programs.

## Timing rules

0. Control. The earlier partial LRU engine. Always touch the home. Another copy cannot turn a home miss into a hit. Floors are 294 and 434 cycles, the credit count is 21.
1. Permit local copy reuse. Keep the older response and credit rules.
2. Also change the floors to use the source of every part.
3. Also allow 50 outstanding reads per SM.
4. Principal. Also add queue waiting to the path delay. Subtract the request's own cache and DRAM transfer times from the unrounded queue finish before adding the floor. This counts serial waiting once and preserves the isolated read delay. Keep stores unchanged.
5. Same as 4 with the low remote home hit choice.
6. Same as 4 with the interleaved floors for hits and misses.
7. Same as 4. Add a second cache transfer per 128-byte remote store or read that must go to its distant home. This charges for fabric traffic in shared L2 service units. No separate interconnect server.

## Checks

Require exact timing and mask agreement between rule 0 and the previous LRU partial engine. Use the original exhaustive comparator on all packets, independently reconstruct selection of the source, masks, queue timings, credits and response counters. Require chronological replay on the original eight smallest cases across all 32 choices and on every supplementary forecast. Compare with the same recorded triples as before. Primary endpoints are uncorrected MAPE and mean absolute error of the paired drop from 2 to 3. Separate the 90 ATen inputs and the 36 further inputs. Report losses as well as gains and sensitivity to every single change. Do not replace the registered forecast.

# Experiment design

Can independent memory round trips make the predicted MLA decoder run faster on a repeated call? All 202 archive medians and the 90 two-device comparisons were seen before this experiment. All scores on them are retrospective. The 60 single-graph length interventions have no device observations at the time of this plan. The new simulations are sealed before loading the device samples. The earlier public routing forecasts remain unchanged.

## Fixed chip inputs

The core clock is 2,032 MHz. There are 240 queues at the nominal whole-chip bandwidth, using the earlier XOR-folded sector mapping. Keep the 128-byte cache tags and full associativity of the earlier rule. The launch starts with empty tags. For the second run use the tags left when the first call drains. Reset the scheduling state, including per-warp stack storage.

The separate sensitivity test for return latency uses the B300 column in [Dissecting NVIDIA Blackwell, Table 3 and Appendix C](https://arxiv.org/pdf/2612.19167#page=9). Round the published means to the next whole cycle. The resulting hypotheses are 29 ticks for shared reads, 47 for L1, 294 for L2 and 434 for sequential DRAM. The last two are total round trips. Summing them would count the common path twice. These are single-probe measurements by other researchers. They are neither kernel timings from this data set nor guarantees or fitted correction factors. Pointer-chase measurements need not transfer to asynchronous block copies or to a congested GPU. The random-access probe in that paper can be much slower. Keep the service-only schedule as the original prediction. Keep nominal throughput unchanged in every model here.

## Four switches

A rule consists of four digits. The first selects the five input buffers, the second selects stack traffic, the third controls shared-memory reads, and the fourth controls output stores.

1. Input digit 0 retains the original rule. Digit 1 applies the longer floor to a read miss and the shorter floor to a read that finds a tag with a valid sector. For a pending fill, wait for the later of the fill and the hit response. For a new miss, take the later of the queue completion and issue plus the appropriate floor. No additional service touches the queue. A returned sector of a line becomes accessible independently of the others.
2. Stack digit 0 retains the original read-allocate and write-through model. Digit 1 applies the L2 and DRAM floors as above. Digit 2 tests a private stack in L1. A store initializes a sector and a read waits at least 47 ticks. No stack request enters the external queues. All local instructions still issue at the normal service cost. The wire audit verifies every sector is fully written by a single warp before any read by the same warp. The largest identified footprint is 9,728 bytes per SM at 128-byte granularity. This does not prove L1 residency.
3. Shared digit 1 imposes the shared floor on path-1 reads with a destination scoreboard. The port occupancy stays unchanged. Digit 0 leaves the original release unchanged.
4. Output digit 1 groups exactly eight partial sectors into one, using the eighth issue for service. The wire audit checks disjoint masks within each sector, one warp per group, no reader, and coverage of all eight 32-bit words. The model assumes an ordinary unobserved output and enough holding space. It keeps the log-sum-exp stores, all issue work and all instructions unchanged. Digit 0 submits every partial write.

## Locked comparisons

The reference in this experiment is 1210, which uses the three read horizons with a private stack and leaves writes unchanged. Rule 0000 is the earlier routing forecast. Evaluate the full 2 × 3 × 2 × 2 set. Add six controls for 1210 and 1211. Input digit 2 forces both input floors to 294 ticks, digit 3 forces both to 434, and digit 4 adds the queue wait before starting the usual miss round trip. In the last case the miss response is the maximum of service completion and the ceiling of the queue's service start plus 434 ticks. Report every result. Do not pick constants or a rule by minimizing a timing error.

Each rule replays first and repeat independently with their own order of issues. Compare to the archive on first-run time only. For the 90-shape transfer set, score both first and repeat on both boards. Report mean absolute percentage errors and the direction of each pair, median speedup and absolute error in the repeat-to-first ratio. Compare to the range of measured ratios from the individual trial extrema. No per-board or per-shape adjustment is permitted.

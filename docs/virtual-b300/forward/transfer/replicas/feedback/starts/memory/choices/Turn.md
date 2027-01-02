# Does splitting memory service by direction explain the timing error?

This is a retrospective test on the same 126 historical inputs, plus secondary predictions on two prospective programs. The historical observations are known. We predeclare the following variants before running them. No target operator time is used to set an input, select a rule, rescale a forecast or correct a residual. The existing prediction archives keep their original priority.

## Fixed rules

Keep the write study's main hypothesis, rule 4. This includes 16-way LRU sets, a read and store sweep with dirty output, read replicas, demand read floors for each source, the 50-credit SM limit and asynchronous dirty victim service. The full SM issue schedule, times, set states and traffic can change when the service rule changes. Use four address seeds with equal weights. Use the identical rule across all inputs and operators.

An issue tick is 1/2032 µs. The recorded device configuration gives 7,680 interface bits and a reported memory clock of 3,996 MHz, yielding 7.67232 TB/s nominal at two transfers per reported clock. Represent those bits as 240 effective 32-bit data paths, 120 per die. This is a model of capacity. It does not identify the physical routing, number of active stacks or ECC layout. One 32-byte burst per path takes two memory command clocks under this hypothesis. A contiguous 128-byte line takes eight. One command clock is 1/1998 µs. All service accounting uses the integer time unit of 1/1,077,046,875 issue tick. A command clock lasts 1,095,375,000 such units.

The [Ramulator 2 HBM3 rule](https://github.com/CMU-SAFARI/ramulator2/blob/7bead6cb7c4b03e095c6d4769ae3181a8e0bf6da/python/ramulator/dram/hbm3.py) separates direction changes per pseudochannel. The 6,400 Mb/s timing preset in that file explicitly estimates several values. Applying its formulas at that preset gives start spacings of 17 command clocks for a read followed by a write and 19 in the other direction across different bank groups. Subtract the two command clocks already occupied by the last burst. Use 15 and 17 extra clocks as a hypothesis, extrapolated to the device's reported rate. The [Ayna HBM3E configuration](https://github.com/CMU-SAFARI/HBM-Power/blob/main/config/HBM3E_6400MTs/timing.json) provides related timings and illustrates why the distinction between beats and command clocks matters. The quoted constants are not confirmed B300 timings. This experiment does not model refresh, activation, bank conflicts, row buffers, ECC retries or command bus arbitration.

## Ordering and service

Within a request, submit dirty victims first and then demand reads in increasing 128-byte position. A victim goes to the same set and partition in which it was dirty. A read miss goes to the home partition. For the 240-path alternatives, set number i in a partition uses path floor(120 i / 32384) in that partition. There is one FIFO per path. The next service begins at the later of its arrival and the previous service end plus the direction-change cost. Idle time can hide part or all of a turn. No charge at the initial direction. A full write group is offered to the path on arrival of its final member. Fewer than a group of buffered writes do not delay reads. Drain partial groups at kernel completion and allow the queues to empty before the next kernel. Buffering is safe under the assumed disjoint immutable inputs and write-only outputs. There is no read-after-write hazard in the simulated launches. These are explicit rules, with no claim about the GPU's actual drain policy.

Keep the original L2 service. Hit time floors start after L2 queue waiting. For a demand read in rules 1–7, apply the floor for its own source after the waiting time on its own path. The completion time must also cover actual L2 and demand service. A store can be acknowledged at L2. Track the largest HBM completion time including delayed writes, separately from the launch completion time.

## Variants

0. Recover the previous write study's rule 4 with one aggregate queue, original packet completion and no direction cost. Require exact agreement.
1. Two queues, one per die, half the total capacity each. Keep the line completion rule, no direction cost.
2. 240 data paths, no direction cost.
3. 240 paths, direction costs 15 and 17 clocks, each write issued separately.
4. Primary rule. Same with groups of four writes. A group of four lines occupies as many clocks as a full pair of turns, 32 in either case.
5. As 4, with eight writes per group.
6. As 4, with sixteen writes per group.
7. As 4, holding the assumed turnaround durations in nanoseconds instead of command clocks. At 7,992 Mb/s, round up 15 and 17 times 7,992/6,400 to 19 and 22.

## Checks and scoring

Run independent timestamp-based cache and queue replays on every packet. Check the achieved clocks, turn charges, directional traffic and conservation on each path. Re-run the smallest example per instruction path chronologically under every rule and seed. Verify the two 12-call programs under both schedulers. Report the change from call 2 to 3 using mean absolute error against the within-trial paired median. Also report mean absolute percentage error against each position's median time. Compare the full panel, the earlier five ATen operators and the two library diagnostics. Never infer a different policy per operator. Keep favorable diagnostic intervals separate from forecasts.

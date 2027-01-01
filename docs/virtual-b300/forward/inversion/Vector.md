# Independent SMs executing vector kernels

## Why a second timing test

The original 35 PyTorch BF16 operators across 16 shapes were a blind test of the old stream model. That trial stays unchanged. We know the outcome. This experiment returns to those same calls and is retrospective. The new question is whether mechanisms studied separately for vLLM MLA transfer to other kernels. Hold every time and rate fixed before the replay. Keep names, timings and the previous predictions out of all scheduling decisions. Never replace an estimate with a measurement or a fitted correction.

Use only full-tile paths from the frozen program file with SHA-256 e3f1d7d546736c4ecbd76e98df5b239b3fb1b050df61649cd04cb85fe09a68bf. The shape, compiled unit, service, memory kind, bytes and 17 control bits are inputs. The grid counts CTAs of 1,024 values each. There are 128 threads and four warps per CTA. A thread accesses eight BF16 values at a time. Distinct input tensors and the output are disjoint. Each instruction accesses four consecutive fresh 128-byte lines per warp, with all sectors active. This assumes base alignment of at least 128 bytes. The measurement explicitly checked the 16-byte input alignment. Suballocations, the output base and sector counts were not traced on device. L2 line and sector sizes follow the [Nsight Compute guide](https://docs.nvidia.com/nsight-compute/ProfilingGuide/index.html#l2-cache).

## A single deterministic transition

Use 148 SMs, 2,032 MHz and the unchanged residency limit per program. Each block's four warps use ports 0 through 3 on its SM. Initially put successive CTAs on consecutive SMs in round-robin order up to residency. The first free slot gets the next block, with no dispatch delay. Release a block only after all its instructions including its stores finish. A slot never migrates. No time is added for launching or measuring the kernel.

Each SM has the Fabric port, unit, gap and six scoreboard rules. Grant the lowest ready time, then lowest age (initially zero or the replacement tick, thereafter previous grant plus one), then SM index and local warp index. Retire blocks before grants on the same tick, by SM then slot. Memory holds its separate local port for four ticks. Local work, latch and write releases retain the earlier distinction. Warp reads use the later of the local result, any specified read floor, and final link completion. A read occupies 16 sectors in its SM from issue up to but excluding that completion. If the read cannot fit, other warps remain eligible. Wait for the earliest retirement that makes space. No reservation is made by an unissued instruction.

Only memory grants use the two global service queues. Preserve order of grant. Feed a complete 512-byte request to the first queue as one unit and start the second no sooner than completion of the first. Carry fractional cycles in both queues. The first server, when enabled, sees every global demand and runs at 23.0 TB/s, the 32-bit B300 probe in [Table 3 of Dissecting NVIDIA Blackwell](https://arxiv.org/pdf/2612.19167#page=9). The second sees load misses and every store. It runs at the nominal 7,680 bits × 3,996 MHz × 2 = 7.67232 TB/s. Model an allocated write-through cache and complete overwrites. No read on a store miss. There is no charge for an eviction. The probe-informed read floors are 294 ticks for hits and 434 for misses, rounded up from 293.1 and 433.6 in that table. These numbers came from independent experiments. They are hypotheses here. In particular, the paper did not establish lower bounds or bandwidth guarantees for these kernels.

## Repeated calls

Assume a single fully associative LRU list for 132,644,864 bytes, with 128-byte lines. Update it in issue order. Replay identical disjoint-within-call footprints, with no intervening traffic or time carried between invocations. If all tags fit, every read hits from call two. Otherwise every read misses from call two. The second statement relies on determinism. A first divergence in issue order would need an earlier different service. The first repeated reference before any divergence has exactly the other distinct tags in between and is a miss. Full writes have identical cost for hits and misses. Test the alternative of half the available capacity to reflect possible cross-partition duplication without asserting the real mapping. Keep an all-cold comparison too. The actual timed graph has four replays before profiling and three discarded replays under profiling.

## Locked comparisons

The principal transfer uses the two servers, full LRU capacity, the independent read floors and the earlier 347-sector window. The window was derived by rounding up the average number in flight per SM needed for peak HBM service at 434 ticks. Its value is not a measured capacity. With 16-sector indivisible requests this model admits 21 outstanding reads per SM. The sensitivity comparison at 1,736 sectors comes from four sectors per tick for 434 ticks. Compare with no window. Separately retain a reference with no external measurements, one peak HBM server for all global traffic, no floors and no window. The hardware clock, occupancy, instruction control and pipe assumptions remain fixed.

Report all combinations in this list, irrespective of error.

- S uses a single HBM server, all misses, no floors and unlimited reads.
- L keeps that sole server but sends only misses and stores to it. Use the full cache and no floors or window.
- Q adds the L2 service to L. Keep both floors zero and the window unlimited.
- H adds the external read floors to Q.
- W adds the 347-sector window to H. This is the principal transfer.
- P uses 1,736 sectors in place of 347.
- C keeps W but every load misses.
- D keeps W but halves cache capacity.
- F keeps W but every load hits, including oversized footprints.
- T keeps W and places the read floor after both services, instead of overlapping it. Use the ceiling of final service plus the applicable read floor, and still require local completion.

Use the original blind stream model as an unchanged reference. For each model check the exact counts of instructions, reads, stores, bytes, blocks, finite peaks, positive progress, service bounds and queue accounting. Record predictions separately before joining the archival timings. Compare against each call's median of 21 activities. Board A is primary and B is a separate replication. Report mean absolute percentage error, fraction within 10%, below and above the full observed range, and equal weight per distinct instruction path. Break out shape, footprint and arity. Compare disjoint observed ranges across shapes within one operator and across operators at fixed shape. Also check the necessary intervals for any common additive delay to bring predictions within 10% of medians. Give disjoint witnesses when impossible. An offset never enters the forecast.

The clock omits dispatch throughput, varying clocks, hit location, private caches, request merging across different instructions, instruction fetch, ECC and driver or profiler timing effects. Do not infer physical completeness from agreement.

# When do output writes cost time?

## Question and test material

Keep the locality experiment's principal instruction, credit, read source and queue rules. Change when a write is acknowledged, which writes reach memory, and whether a prior sweep leaves dirty lines. Test the historical 126 inputs, with no fitting. The primary endpoints are mean absolute error of the paired change from call two to three and mean absolute percentage error for the three position medians. Report the 90 ATen cases separately from the 36 additional cases. For each mechanism, average the unrounded cycle counts equally across seeds 0–3. Compare all eight with the immediate control. Report gains as well as losses. Keep raw cycles, traffic, queue tails and hit counts.

The separate pair of 12-launch tests has a read-only preparation. Except for the explicit stress case, give it an initially clean cache with no target lines under the same absence assumption as the registered tests. Keep these conditional forecasts separate. They cannot replace any earlier forecast. No operator name, measured time, counter sample or predicted residual enters the simulator.

## Model

Use two LRU partitions, 32,384 sets and 16 ways each, with 128-byte lines and 512-byte packets. Every store overwrites a complete home line. Only immutable inputs can have remote copies. Use the 50-credit rule, at most 64 warps per SM, two home lines per half, 148 SMs, 2,032 MHz, the previous 23 TB/s fabric and nominal 7.67232 TB/s HBM service clocks. Read floors are 276, 283, 670, 601 and 994 cycles as in the source protocol. Keep its per-read queue waiting rule. Frame each kernel with fresh transient state. Record how long the last HBM transfer would continue past kernel completion. Treat the idle gap as sufficient for that queue to empty before the next launch. Cache contents persist, including pending dirty lines that have not been sent to HBM.

Rule 0 reproduces rule 4 of the read source study. A store costs a full packet in HBM and waits for that transfer. Rule 1 enqueues the same traffic and acknowledges the store at L2. All other variants use write allocation and defer the traffic until a dirty line is displaced. A dirty hit overwrites a value. A read miss can still evict a dirty victim in either partition. Enqueue the dirty writebacks of one instruction together immediately before its demand read. A hit or store can complete after L2 service without waiting for that queue. A miss waits for earlier HBM traffic, including its own evictions, and pays the same time floor as the source experiment.

- Rule 2 starts with unrelated clean lines.
- Rule 3 starts with unrelated dirty lines in all ways, an extreme sensitivity test.
- Rule 4 is the main hypothesis. Start from the simulated sweep below.
- Rule 5 uses that sweep and also cleans the least recently stored dirty line in a set before a store if the set has eight dirty lines. Use the same limit during preparation.
- Rule 6 uses the same sweep as 4, enqueuing a demand read before the writebacks of its instruction.
- Rule 7 uses the same sweep as 4, with synchronous victim service. A request waits for all writebacks that it triggered, even on a read hit or store.

The two 12-launch tests have no dirty background in rules 2, 4, 5, 6 or 7. Rule 3 retains its artificial all-dirty stress case.

## Preparation

For a historical target assume that the 320 or 384 MiB disjoint sweep has removed all target tags. Represent it as a stream of packet pairs in index order. Each pair reads 512 bytes and writes 512 distinct bytes. The issuing side alternates. Place labels above the largest permitted target label. Begin with clean unused lines and apply both the home and local touches to the reads and home touches to the writes. Each label appears just once at each receiving partition. Preserve dirtiness and LRU rank. The address mapping is the same fixed permutation for every target. The exact timing, placement and ordering in the real sweep are unknown. No attempt is made to fit those from the later calls.

## Checks

Replay the packet sequence with a separate C++ implementation using last-access timestamps. Check every fill mask, source choice, number of dirty evictions, proactive cleans, response time and credit. Check write conservation for every launch and its cumulative prefix. Check the exact initial dirty pattern using a separate preparation implementation. Recompute all 256 small controls under chronological scheduling. Require the unchanged control to match the earlier model exactly across all workloads and seeds. For paired changes report how much can be explained by these mechanisms using the same optimistic per-input mixture test. Keep the timings of the first study intact.

## Motivation and limits

The [PTX cache operators](https://docs.nvidia.com/cuda/parallel-thread-execution/#cache-operators) describe write-back behavior at coherent levels. They do not specify when a B300 will clean a line or acknowledge a packet. The eight-dirty experiment is motivated by a [study of stores on an RTX 4090](https://blog.doubleword.ai/what-happens-when-a-gpu-writes-memory). This is a different GPU. Only the threshold is borrowed. The rest of the replacement mechanism here is deliberately simpler. Read service assumptions and independent source studies are listed in Sources.md. These alternatives specify virtual hardware and make no measurement of a B300 cache's internal state.

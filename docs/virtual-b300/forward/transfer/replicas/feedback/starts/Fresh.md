# Starting a repeat experiment with fresh input tags

This test is separate from the primary panel of 1,134 sealed cases. Preserve those cases and results. Run the repeated-launch protocol on a given board only after that board's primary measurements have been written and scored. The simulator receives compiled instructions and launch geometry. It receives no measured durations.

## Inputs

Use two full-width, unaliased ATen kernels with 128 threads and 1,024 elements per block. BF16 fmax has 16,192 blocks and FP16 addcmul has 11,777 with value 0.5. Each call uses the same inputs and output addresses throughout. Check every recorded launch against the expected signature, resource footprint and grid in its graph. Use the sealed deterministic dyadic generators. Compare output values with an FP64 reference made from exactly represented inputs. Check every output element against the repeated raw 1,024-element result. Disclose every rounding difference.

## Procedure

Each same-stream CUDA graph contains 12 launches of the selected ATen kernel with one fixed output buffer per kernel. The only optional preceding launch reads a disjoint region. All input and output bases including this region are aligned to 512 bytes. No explicit reads, diagnostic sampling, events, synchronization or other kernels go between the 12 launches. Synchronize only after a full graph. Profiling can perturb the experiment. Record every device duration and every inter-kernel gap.

Use disjoint preparation lengths of 0, 172714, 172715, 172716, 259071, 259072 and 518144 warp packets of 512 bytes. Before recording each of the 14 graphs, replay it four times outside the profiler and three times inside it. Keep all profiler readings. Score the following 21 repetitions. Preserve the ordered sequence within every graph. Block order is fixed by the manifest. A separate diagnostic kernel runs outside every timed graph. Its SM samples can falsify the placement premise for that diagnostic run. They cannot certify the placement of another launch.

The primary comparison on each board uses 518144 packets, or 2× the reported L2 capacity in bytes. The result still depends on replacement and routing assumptions. Other lengths are sensitivity checks. Zero packets is an unprepared control and has no cold-start guarantee. Do not choose the best preparation after seeing results.

## Scoring

Publish durations per launch and per repetition. Report the median across repetitions at each position, the full range and the median absolute deviation. Primary signed and absolute timing errors use the raw alternating-layout predictions at 2032 MHz, with zero overhead. Report both policies and both kernels separately, retaining each of the 12 positions and all sensitivity cases. Also report the contiguous layout. No clock or launch correction enters the predictions.

As a separate consistency check, examine positions 1, 2 and 5 for fmax and positions 2, 3 and 12 for addcmul. Also evaluate all 12. Report the least uniform error compatible with each policy under a nonnegative constant overhead within each fixed graph and independently varying clock, first at a fixed 2032 MHz and then from 1800 to 2400 MHz. Use exact rational arithmetic. Evaluate each repetition, the vector of position medians and all repetitions jointly, with layouts fixed within a test. Each rule may choose its own layout. A descriptive advantage cannot certify a GPU rule. Both rules can fail. No physical error bound, per-launch frequency interval, constant overhead or initial state is certified by these measurements.

The preparation theorems apply to LRU and the stated tag mapping. They do not give a physical CUDA flush guarantee. The 172715 count is a minimum for ensuring every allowed home observation behaves as on an empty stack under the replica model using these 512-byte packets. It does not claim a minimum for one particular duration or an arbitrary GPU. At least 259072 disjoint packets suffice when each supplies two distinct 128-byte home tags per side, independently of replicas and placement. Increasing this to 518144 provides a conservative comparison. Extra traffic, different routing, hidden prefetch, set associativity, persistency hints, compression and non-LRU eviction can invalidate the inference on silicon.

# Crossover with a fixed second call

The earlier two-device experiment used vLLM MLA on 20 shapes. Each has eight preceding launches followed by exactly the same target graph. The hardware results were already available before the latency investigation. We know the broad direction of the earlier effects. No result in this study is prospective. No observed time may set a latency, capacity, cost or clock.

## Preparation

Use all combinations of batch 6, 30, 54, 70 with uniform lengths 192, 640, 1536, 3072, 4096. Use exactly the thirty prior rules. 0000 is the original routing model. 1210 is the fixed comparison. Do not select rules by score. All keys must be absent from the first latency sweep. Reconstruct inputs from the 64 untimed templates. First simulate 16 masks of prior allocations. Produce both first and second launches under every rule and mask. Lock this table before computing any hardware comparison.

## Shared addresses

Use four bits, with weights 1, 2, 4 and 8. The first bit covers both query buffers. The second covers KV. The third covers the lengths and page table. The fourth covers output and log-sum-exp. A set bit shares both addresses and values between calls. A cleared bit has the same values in a disjoint allocation on the first call. Distinct allocations have distinct cache tags and the same simulated queue mapping. This isolates the effect of cache identity. The real addresses need not have identical mappings. Keep local frame addressing unchanged between calls for the ordinary stack policy. Private stack state is cleared on each launch. An initial full memory sweep on the device is represented by starting the first launch with an empty cache.

A GPU control, label 31, is a repeated launch of the target graph. Label 15 has identical pointers in two separate graph instances. Both map to the full mask. Compare these as a check on the omitted graph identity. The device experiment used only masks 0, 1, 2, 3, 4, 8, 15 and the extra control 31. The other model predictions have no hardware comparisons.

## Score

Measure both absolute call errors and contrasts on the duration of the fixed target. Use medians of the 24 retained rounds of each condition on each device. Primary contrasts are mask 0 against 2 (KV alone) and 0 against 15 (all addresses). Also compare 0 against 1, 3, 4, 8 and 31, 15 against 31, and KV with query held in common (1 against 3). Report sign, absolute ratio error and range coverage for all rules. Include the target's dependence on query and KV jointly through the difference of differences and the direction of that interaction. A larger saving for shared KV can arise from address translation, cache, routing or another stateful effect. Varying identity does not isolate a specific cache level.

Over all sixteen virtual masks record which of the four bits ever change time or the issue path when toggled alone, for every shape and every rule. The test for timing influence uses integral ticks. This gives the least sufficient subset of the four identities for the exact timing table under each fixed key and rule. A bit with a distinguishing pair must remain. Bits whose every edge preserves time may be dropped one by one. This argument concerns the virtual table only.

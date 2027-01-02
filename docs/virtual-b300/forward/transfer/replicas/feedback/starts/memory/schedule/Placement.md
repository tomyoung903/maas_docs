# Counterfactual block placements for the cold single-kernel schedule

Freeze this policy test before launching either counterfactual. Workload 85db39dac4b5b1e1, first call only, arithmetic rule 5, immediate writes, seed 0, no cache hits. The comparison is a scheduling experiment **in the model**. None of these policies is an available CUDA block-placement contract.

- Reference. The first SM to release a block gets another while work remains. Measured in replay at 51,998 model ticks. Its busiest SM by count ran 168 blocks. The grid has 24,576 blocks on 148 SMs. 24,576 = 148 × 166 + 8.
- Primary alternative. The first SM to release a block gets another if it has run fewer than ceil(grid/SMs) blocks. This permits up to 167 blocks on an SM.
- Secondary alternative. Limit SM s to floor(grid/SMs) + 1 if s < grid mod SMs, floor(grid/SMs) otherwise. It guarantees counts that differ by at most one. Initial assignments are unchanged.

Keep release order, resource rules, memory clocks, instruction stream and tie breaks the same. Recompute the complete trajectory from the beginning. Keep all results, including regressions. A strict improvement requires a lower final completion tick with a new checked witness. No workload timing data enters either placement rule. The two alternatives are consequences of the grid arithmetic, selected after seeing the reference allocation. The experiment does not identify a faster GPU binary or prove a speedup on silicon.

# Does a store delay a later read on one B300?

## Prediction fixed before measurement

For the primary test, take the previously published 128 MiB write, 96 MiB read case. The 17 hypotheses retain between zero and sixteen dirty lines per set. Each hypothesis has four candidate mappings. The table in inputs/contiguous.json counts lines displaced by the subsequent read under each mapping. One writeback of 128 bytes adds 50/2997 ns at the nominal service rate of 7.67232 TB/s if fully exposed. The model assumes the sweep leaves the read region absent and no dirty lines, the control's prior read leaves no outstanding work, the store populates home lines, and the exposure is additive. It allows a separate baseline and a linear time trend within each four-arm graph, with ±32 ns independent absolute error per read. Actual scheduling, overlap, clock changes and background work can violate these assumptions. No timing is used to correct this prediction.

Use one approved physical GPU at a time. Keep individual device results separate. The global hypothesis is one limit and one mapping across all sizes and orders on one device. A favorable result identifies a candidate only among these models. A failure does not establish a different hardware mechanism.

## Four arms

R reads the write buffer without modifying it. A and B overwrite the same buffer with two different deterministic high-variation patterns. For each group use either R A B R or A R R B. Reverse the sign of the inferred difference in the latter. Each arm starts with a 512 MiB disjoint read. Then issue R, A or B, read the separate probe buffer, and immediately read that buffer again. Use the first probe duration as the measurement. Keep the second as a carryover diagnostic. All kernels are serialized in one captured stream. There are no host operations inside the graph.

The three buffers share a single allocation. The probe begins at a 2 MiB aligned address, the reset starts 256 MiB later and the write region starts 1 GiB after the probe. This fixes the virtual offsets but cannot ensure physical page colors or request order. Each memory kernel runs 2,368 blocks of 128 threads, each warp processing at most four 512-byte packets per loop iteration. Check generated code, the captured contract and the profile order. The control is another read of equal length to the store. Its additional reads or replicas may change the cache. In particular the test cannot assume that a disjoint sweep on real hardware is a reset.

The PTX uses ld.global.cg and st.global.wb. These [cache operators](https://docs.nvidia.com/cuda/parallel-thread-execution/#cache-operators) do not specify a timing law. Two diagnostic variants request a delay of 8 or 32 µs. A [nanosleep request](https://docs.nvidia.com/cuda/parallel-thread-execution/#miscellaneous-instructions-nanosleep) need not produce the requested elapsed time. Retain the actual inter-kernel gaps.

## Test order and validity

Run two null graphs, all reads and alternating writes, at the primary size. The nominal treatment contrast for each is zero. Then use both orders at nine sizes, including one smaller than the theoretical discrimination threshold and the minimum contiguous experiment. Finally repeat both orders with the two requested pauses. Use four initial replays, record 24 more, discard the first three recorded graphs, and score the remaining 21. Write down every recorded duration and relative start. Do not discard any further trials on timing grounds.

Check the full data pattern using a separately implemented tensor computation. Verify each reader detects a flipped bit at four boundary lengths. Validate geometry, grid coverage, register counts, non-overlap, function order, sample counts, and final data. Reject an incomplete capture. A null graph fails its timing control if fewer than 11 of 21 quartets admit a zero effect at ±32 ns. Report the failed control alongside all timing results and withhold an identification. The two primary orders must support the same cap and mapping. Report an empty intersection as rejection of this collection of hypotheses. Score all other sizes with the same frozen predictions. The delayed and second reads are diagnostics and cannot override the primary score.

## Exact criterion

Let the four durations in launch order be u,v,w,z and D the predicted extra time on the two inner arms relative to the two outer arms. D is positive for inner writes, negative for outer writes, zero for a null. Use an independent intercept and slope for every quartet. For per-reading error E, four inequalities are necessary and sufficient.

    abs(2v - u - w - D)      ≤ 4E
    abs(2w - v - z - D)      ≤ 4E
    abs(3v - 2u - z - 3D)    ≤ 6E
    abs(3w - u - 2z - 3D)    ≤ 6E

All four must hold for a quartet to count. A hypothesis passes a graph if at least 11 quartets count. For a fixed effect, record the eleventh-smallest required E exactly. Also report the median signed difference between the two means. That statistic alone cannot establish compatibility.

The Lean development uses exact integer units of 1/2997 ns and a factor of six for the affine coefficients. Every pairwise spacing divides six. The smallest gap between two caps on the primary table is 35,428 lines. For E of at most 147 whole ns, at most one cap can pass even when different candidate mappings are allowed. At 148 ns there is an explicit record passing both 15 and 16. This is conditional on that table and the specified noise model. The calculation is a stress test of identifiability. The primary tolerance stays fixed at 32 ns.

# Does every partial store reach HBM twice?

## Question and scope

A vLLM MLA output instruction touches one 4-byte word of each of 32 distinct sectors. Eight such updates from one warp cover a sector. In the archived timings, other work consumes enough time to hide even two 32-byte transfers per update at 8 TB/s. This experiment isolates the write stream. It tests traffic *requirements*. It predicts a lower time limit for each requirement and reports whether that limit survives. It supplies no fitted kernel duration.

[NVIDIA's Nsight Compute guide](https://docs.nvidia.com/nsight-compute/ProfilingGuide/#l2-cache) associates partial updates at L2 with additional sector loads from DRAM when ECC is enabled. A single partial instruction in a warp need not generate an individual partial request at that interface. The [PTX ISA](https://docs.nvidia.com/cuda/parallel-thread-execution/#cache-operators) describes write-back as the default store policy and treats cache operators as performance hints. Neither source specifies that every partial update has to reach HBM as one read and one write within these event boundaries. We will record the current ECC mode when the management query is available. No elapsed-time result establishes ECC mode.

## Preregistered decision

Use 256 MiB, stride 8 and the first launch following pressure. Each warp writes 8 KiB. For 256 MiB there are 32,768 warps and 67,108,864 partial sector updates. If the device must finish two 32-byte transfers for every update in that interval, it owes 4,294,967,296 bytes. At an aggregate ceiling of 8,000 bytes/ns and allowing an extra 1,024 ns, any integer observation **below 535,847 ns** is too short. Equality passes. The corresponding one-transfer boundary is 267,412 ns.

For each order and board, count the trials below the cut. Use all 24 first-launch observations of that order. For the headline rejection on a board, require all 24 in *both* orders below the cut. Keep separate verdicts by board. A single short trial breaks a literal universal claim if all premises hold. The all-trial criterion is the deliberately stronger repeatability check. A long trial alone cannot establish the claim. No trial trimming or selection by measured speed.

The cut tests three conditions jointly. Transfers must be compulsory, all their service must fit in the interval with the stated allowance, and the aggregate payload rate must hold at that time scale. Hardware may combine updates, keep data in cache, compress traffic or discharge it later. A bandwidth or clock assumption may fail. Even rejection on both boards would leave these explanations open. At a stated rate and allowance the minimum bytes outside the budget equal max(0, bytes − rate × (observed + allowance)). They may have been deferred or avoided. The paired test applies a single allowance to two launches and uses their enclosing interval.

## Address program

One sm_103a binary uses eight pairs of runtime offset arrays and two input seeds that are bitwise complements. Every warp issues the same 407 instructions through EXIT, including 64 scalar stores. Each block contains 256 threads. Each warp writes a disjoint tile of 2,048 32-bit words. For tile group i in 0…7, update j in 0…7, lane l in 0…31 and s in 1, 2, 4, 8, use this word within the warp.

    x = 256 i + 32 s floor(j/s) + s l + (j mod s)

The two store orders are 8 i + j and 8 j + i. One instruction touches 4 s sectors of 32 bytes each and changes 8/s words per sector. For s above one, the distance to the next update of the same sector is one or eight *store positions*. Raw instruction distance, elapsed cycles and memory request order can differ. The output word equals the low 32 bits of its global word index times 0x9E3779B1, XOR the seed. Every arm produces the same result for that seed. Distinct byte addresses and payloads change with position. Queue depth, bank conflicts and the distribution across memory partitions can also change.

Lean checks the index inverse, coverage, injectivity, lane partition, stride and gap arithmetic, plus the timing cuts with explicit antecedents. The Python checker follows the register definitions in nvdisasm output through every store, matches the payload and address expressions and checks the order. The private seal checks that the full instruction bytes occur once at their expected location inside the cubin. Disassembly, instruction semantics and the hardware remain trusted inputs. No proof here establishes that any allocation reproduces the cache state of vLLM.

## Timing and output checks

Use 8, 32, 96, 160, 256 and 512 MiB. For each board and size use three independently permuted Latin squares of order eight. Each row uses all arms once. Each arm occupies each slot three times. The order of sizes is also predetermined. Each arm gets 24 pairs. Two single-node captured graphs contain the two seed variants of each arm. Each trial initializes the destination with the second seed's expected result, adds 0.125 to an independent 384 MiB array, then records three events bracketing the first and second launches on one stream. The pressure operation offers no guarantee of a fully cold cache. Both timed launches change every word under the program semantics. The order of seeds alternates by repetition and arm.

Use all 1,152 pairs or reject the incomplete board. CUDA event durations include any stalls and stream gaps between endpoints. Round each positive duration up to integer nanoseconds as returned in milliseconds times one million. Require the two intervals to add to the outside pair within 2,048 ns. The [CUDA event API](https://docs.nvidia.com/cuda/cuda-runtime-api/group__CUDART__EVENT.html) gives a resolution of roughly 0.5 µs. This does not certify a 1,024 ns error bound.

Check both seed graphs individually against a CPU reference before and after sampling. Compare every final output of each timed pair and both padded regions at the size boundaries. No intervening read is inserted between the timed calls. We cannot check each intermediate timed result independently. The run requires 62,478,352,384 output-word comparisons per board, excluding padding. A separate C++ recurrence reproduces the twelve payload digests using addition in place of multiplication.

## Controls

Preserve all forecasts in forecast.json. For an output of D bytes count sD for one sector transfer per update, twice that for two transfers if s > 1, and D for a single old-value read of each distinct sector if s > 1. For full-sector writes the two-transfer scenario counts just one write and the old-value scenario counts zero reads. Also test sD at 23,000 bytes/ns, the rate in a 32-bit L2 experiment in [Table 3](https://arxiv.org/pdf/2612.19167#page=9). Its transfer to this workload is a hypothesis. The primary 8 TB/s ceiling is above the 7.7 TB/s HGX B300 figure in the [Blackwell Ultra data sheet](https://resources.nvidia.com/en-us-blackwell-architecture/blackwell-ultra-datasheet?lx=AJq6FY). Include 10 TB/s as a sensitivity check and allowances of 0, 1,024, 2,048 and 4,096 ns at every rate. No read service, launch or compute overhead is added to these floors.

Report first, second and enclosing intervals separately, including minima, both middle order statistics and maxima. Compare the orders within the same row, each stride against stride one in that order, and the second launch against the first. Retain both central ratios, direction counts and counts where opposite timing errors of the chosen allowance cannot reverse that direction. The ratio summaries use exact fractions. These paired observations can be dependent. There is no independence assumption or claim of statistical significance.

## Replay on a CPU

Use Python 3.12 with its standard library. The extra checks require C++17 and Lean 4.37.1 respectively.

    python3 -BSu scatter_verify.py
    python3 -BSu scatter_verify.py --words --lean

The first command replays the frozen forecasts and synthetic tests, with zero device records by default. If board directories are supplied later, append the directories containing observed.json and scores.json to check the records. Each trial contains repetition, position, arm, first seed index and three times in ns. The GPU measurement code is included for inspection. The cluster guard, device mapping and machine image are private. Their digests remain in the seal. No GPU, cluster access, downloaded data or model weights are required for the CPU checks.

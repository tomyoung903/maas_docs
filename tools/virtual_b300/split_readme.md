# Split causal attention on one virtual B300

Extract into a writable directory. On Linux use Python 3.10+ with no external packages. For the Lean runs also install Lean 4.37.1 and leanc. No CUDA tools, backend or GPU are required. From shortest to longest the alternatives are

    python3 -BSu split_replay.py --python
    python3 -BSu split_replay.py
    python3 -BSu split_replay.py --detail
    python3 -BSu split_replay.py --all

All choices verify the checksums and reconstruct the eight launch descriptions. They check 32 scalar traces per mask, address slice coverage, static resources, lane predicates, and grid ordering. They replay all 16 timed schedules with an independent Python tick simulator. The default also compiles the Lean scheduler and compares its complete result table. The Python pass may take a minute or two.

The detailed option recompiles the arithmetic, control, mask and address interpreters. It checks the generic proofs in Subtract.lean and SplitLaw.lean, rejects all four negative tests and reruns the primary lane and memory projections. It may take 20 minutes or more. The last option repeats those checks with all four combinations of layout and reciprocal assumption, running up to two programs concurrently.

## How to read this archive

* File names in controls identify a layout, then a reciprocal variant. The two stages of each graph appear consecutively. Each stage has a compact scalar control program. The masks, address programs and resource assignments are independent projections of the same compiled instructions. The static slicing step is trusted. We do not distribute a compiler or an emulator of every numerical opcode.
* The default run starts from paths.out and the memory audits. The detailed runs also reconstruct these from the lowered projections. Each per-case directory includes the mask inputs, masks, address operations, abstract buffer bases, static prices and the complete compressed packet stream. The wrong-* inputs preserve a previously defective path. Its first block must fail with exactly the recorded count of missing requests.
* launch.txt contains the machine inputs alone. Its schedules are recreated before checking fabric.csv. graphs.json records the separate stages and the total. We add integer ticks before rounding the total up once. No time is assigned to the transition between kernels.
* Only the final comparison uses observations.json. Each trial is [first duration, gap, second duration, total], in nanoseconds, measured by GPU activities in the same graph replay. Compare medians of the totals. Summing the three component medians can produce a different result.
* As a diagnostic we give the model the exact measured gap of each trial after scoring. SplitGap.lean proves the minimum absolute relative error for each group of 21 trials with this extra information. For any rational delays that are nondecreasing from 144 to 528 tokens, at least one of those two inputs has at least 7212 / 40736 relative error for every pair of recorded trials. This is a bound for these predictions and records. The checks link the proof's numbers to the scored data.
* These tests are retrospective. No single run establishes NVIDIA's scheduling policy or the absolute optimality of a kernel. The machine uses no fitted durations, efficiencies or operator lookups.

# FlashInfer top-k · a forecast from the input bits

The kernel selects eight entries per row. The inputs contain 318,937,600 distinct positions across 12 arrays of synthetic FP32 keys. Each job uses the first t rows of its width. Sharing prefixes makes the 249 jobs dependent. The 48 new shapes compare 147 against 149 rows and 295 against 297 rows. Each block has 512 threads. The expected launch permits one block per SM on a 148-SM board.

## CPU verification

Extract into a new directory, change into it, and use a little-endian Linux system. The reference environment uses Python 3.12, NumPy 1.26.4, Node.js 22, g++ with C++20, and Lean 4.37.1. The SHA-256 checks reject mismatched generated inputs. Use the following commands as needed.

- `python3 -BSu rank_replay.py` checks the manifests, all 2,490 predictions, threshold and output tables, counters, and grader. The grader tests use artificial durations and verify that corrupted inputs and incomplete runs are detected.
- `python3 -BSu rank_replay.py --lean` also runs the Lean checks.
- `python3 -Bu radix_all.py .` regenerates every key, sorts all rows and verifies all 253 possible selection digests. The one tied row occurs in four input prefixes.
- `python3 -Bu rank_replay.py --width 2560 --primary` regenerates one small width, simulates every warp and verifies the shared and local clocks including independent slot refill. Allow several minutes. Remove `--primary` to check both pointer layouts and both warp orders.
- `python3 -Bu rank_replay.py --all` verifies all widths. This replay can take hours and use several GB of temporary storage. Add `--jobs 2` for two CPU workers, each with its own build and scratch directory. The `--width` flag can also be repeated to limit the work.

## Interpretation

The program description, synthetic example and chip model come from the [one-bit experiment](https://tomyoung903.github.io/maas_docs/virtual-b300/#radix). This archive extends the accepted exact integer conversion range from 4,096 to 8,192 for the larger grids. That is the only change to the value interpreter. The publisher verifies the difference.

The project simulates a fixed program with generated row values. It tests membership of the selected index set, not its output ordering. In one row the eighth and ninth keys are equal. Either corresponding index is allowed if the other seven selections are correct. Rows with different numbers of selection passes can have different instruction paths, even within the same launch.

`slots.json` contains 42,624 virtual block visits. The four schedules for each new shape are the shared and local clocks with either admission rule. `rank_visits.py` retains true global row indices in the instructions and resets the simulated device between waves in the bulk schedule. It compares all 192 final times against the corresponding forecasts. These are simulated starts and completions.

The primary model is `stream0`. A wave contains at most 148 blocks. A new wave starts after the previous one finishes. `streamR` instead admits each waiting block after its first available SM drains, keeping the shared link state. The `local` alternatives retain the local execution constraints with no external queue. Labels 0 and 1 use forward traversal for value evaluation, 2 and 3 use reverse traversal. Odd labels shift the virtual pointers. The instruction scheduler uses the same priority order in all four. The shared slot and bandwidth rules are hypotheses. None of the ten times per input uses a timing measurement.

`seal.json` fixes the tested inputs, program digests, predictions and grading criteria before hardware observations. `radix_trial.py` records the benchmark method. It assumes an authorized, isolated measurement environment. Machine access, scheduling and private deployment tools are excluded. The CPU verifier skips the private guard and seal builder and checks all published source hashes. `rank_audit.py` includes the original data intake procedure for inspection. Its local disk audit expects the original storage environment. The public tests use its isolated packet parser.

The Lean proofs apply to the model. They cover the launch guard arithmetic, order and tie criteria, scheduling invariants and examples, and accounting for unoccupied slots. The complete trace replay uses JavaScript and C++. A check of the model gives no guarantee of physical timing equivalence or a complete description of GPU execution.

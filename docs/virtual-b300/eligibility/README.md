# Barrier timing on a virtual B300

This experiment changes one issue condition. The rest of the scheduler, memory service, paths and repetition counts stay fixed. Each of fifteen arithmetic families has one permission bit shared across all programs. After a warp arrives at a full-block barrier, the bit can allow its next instruction to issue while the last arrival is still pending. It cannot skip an older instruction, ignore compiler dependencies or take a busy port. A successful candidate consumes resources normally.

The archive covers 2,153 modeled calls from 20 operators and 52,703 recorded device durations. The measurements were collected earlier. This is a retrospective study. It does not identify the B300 scheduler. The 15 labels are the ones found inside contiguous eligible prefixes. The study assumes that no additional compiler marks change those prefixes.

## Start offline

Use Linux or WSL with Python 3.11 or later. Run from the unpacked directory.

- `python3 -BS verify.py` checks the manifest, all projection counts, all wave sums, the measured error bounds and both endpoint forecasts. It uses the Python standard library.
- `python3 -BS verify.py --cpp --case 42 --flags 3684` compiles the C++20 simulator with g++ and checks every grant digest of this example. Change the flags to 3812 to flip LEA. The streaming times are 14,092 and 14,076 ns.
- `python3 -BS verify.py --distances` independently checks all pairs of distinct timing vectors in C++. Python verifies the lower-bound witness pairs, including cases that require branching.
- `python3 -BS verify.py --lean --progress` checks the mathematical proofs. Use Lean 4.37.1. All Lean dependencies are included or part of the standard distribution. The numerical certificates use kernel reduction. No SAT solver, external package or device is needed.
- `python3 -BS verify.py --expanded` also executes the Lean readout tables on all policy vectors. This checks 141,099,008 numerical entries plus all canonical equality tables. It takes longer. These execution checks are distinct from the mathematical proofs.
- `python3 -BS verify.py --lean-engine --case 42` compiles the event-level Lean and C++ models, then compares their complete grant streams on one call. The Lean distribution must include leanc.
- `python3 -BS verify.py --all` checks all 8,398 distinct wave projections against the stored C++ reference hashes. Add `--lean-engine` to compare all 932,087,132 grants byte for byte. This is a long CPU job. Intermediate logs are processed one wave at a time.

With Node.js 22 or newer, `node check-traces.mjs pilot` verifies the browser evaluator on a subset. `node check-traces.mjs full` executes both memory clocks for every wave projection and checks the exact SHA-256 digest of every eight-word grant stream. This totals 466,043,566 grants. The C++ runner also executes a redundant hard wait for each projection, which doubles its count. A full check may be partitioned as `node check-traces.mjs full 2 0` and `node check-traces.mjs full 2 1`.

## Data and scope

- `steps.bin` is a gzip-compressed JSON object. Each program uses groups of six integers for issue port, instruction kind, base work, request size, 17-bit scheduling control and permission label. A label of 0 always waits. A label of 255 leaves the original arithmetic behavior unchanged outside the affected prefixes. Labels 1 through 15 read the corresponding chip bits, starting at the low bit. Each wave stores warps per CTA, CTA count, program indices, repeated SM assignments and the support mask. Launches reference waves in execution order.
- `policies.bin` holds precomputed model readouts for the sensitivity analysis. Each row has the archive ID, operator, two shape coordinates, mask, issue count, barrier visits, prefix length sum, streaming readouts and local readouts. Each readout has three vectors for cycles, ns and early issues in increasing submask order. `reference.json` includes wave summaries and digests. The uncompressed scripts and proof sources are readable directly.
- `device.bin` contains device samples in integer ns and the comparison statistics. Neither timing engine accepts it as an input. The sample interval is the minimum through maximum of all repeats, without trimming. MAPE is the mean over calls of absolute error divided by that call's median. The extrema over fixed bit assignments are bounds on a family. The procedure never installs a best assignment as a prediction rule.
- `proof/Panel.lean` and the six Table modules prove the minimum fixed panel for each equality table. The certificates compress repeated tests with identical partitions. `proof/Resolution.lean` and the Sharp modules prove the precise threshold at which no assignment has guaranteed unique identification. R divided by D is twice the error radius in ns. `proof/FreeChoice.lean` and the Trial modules certify a lower error bound for any per-call selections, with rounding in the model's favor. The trials treat recorded values and the finite menu as data.
- `clock/` contains the transition implementations. The 148 SM model uses a nominal 2,032 MHz core clock. Local memory service occupies warp issue resources. The streaming alternative also serializes aggregate global traffic on the nominal 7.67232 TB/s bus. A launch uses identical representatives for SMs with the same block assignment. Waves run sequentially. The timing hypotheses neglect physical cache effects, address-dependent memory timing, extra launch overhead and incompletely captured compiler controls.

No part of the package requires a cluster account, NVIDIA drivers or a GPU.

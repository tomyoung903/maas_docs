# Which calls separate two timing rules?

This CPU package tests the information available from two planned 12-launch traces. It contains no observed timing from those experiments. Every rule is applied to both workloads. All forecasts use the original machine inputs and deterministic placement seeds.

## Reproduce

Extract this directory on little-endian Linux. Keep assertions enabled. No GPU, network service, pip package or mathlib is required.

- Run `python3 verify.py` with Python 3.11 or later. It verifies the manifest, checks 192 simulation records against the other execution order, rederives all six receipts and checks the embedded forecast table.
- Add `--search` to rerun both exact searches, compare all maximal failing subsets and minimal successful subsets, and regenerate the Lean case trees. This uses g++ with C++17. Allow several minutes.
- Add `--lean` to check all 18 modules with Lean 4.37.1 in a clean temporary directory. This uses the Lean kernel for the decision procedures. Proof dependencies are printed.
- Run `python3 replay.py --run both --workers 4` to repeat every virtual launch in both execution orders from two empty result folders, hash each result and check all receipts. It uses g++ and Node.js 22 with the included WebAssembly. Run one family with `--models W`, `--models T` or `--models A`. A full replay can take over half an hour.
- Optional `python3 replay.py --compile` rebuilds the WebAssembly binaries and requires exact bytes. It was tested with clang and LLD 23.1.3. Another compiler revision can produce different bytes.
- Run `node audit.mjs` from the `explorer` directory for an independent numerical check of the interactive calculator. Its CSV includes 2,880 entries. It reports ticks and uncorrected times.

## Inputs

The two opaque keys are `5c15092cac1861a9` for FP16 addcmul with 11,777 blocks and `69df9f834739c46b` for BF16 fmax with 16,192 blocks. Workloads and address assumptions are fixed. Each applies a read-only preparation followed by twelve launches. Dropping a timestamp never omits an earlier launch. Detailed policies are in `models/W/build/Writeback.md`, `models/T/build/Turn.md` and `models/A/build/Lanes.md`. Only jobs with count 12 are replayed here. Other jobs in the original shared manifest belong to historical studies.

All calculations preserve the published primary tests. These are additional comparisons. The model constants are hypotheses. They are never optimized against an operator's measured time. The simulated placement seed is fixed across both workloads. No statistical distribution of placements is assumed. The mixture of four seeds uses equal weights before the conversion to time.

In `summary/ticks.json` each of the 24 labels has five rows. Row 0 is the mean and rows 1–4 select the individual seeds. Each row has 24 entries, in the workload order above. The first launch is index zero. Each entry is four times the simulated tick count. Multiply it by 250 and divide by MHz to get ns. Forecasts use 2,032 MHz.

## Interpretation

Two labels overlap if they can explain the same selected readings. Allow each label one clock in [1,800, 2,400] MHz and one unknown additive offset for each workload. Each reading can move up to 32 ns per label. These variables test ambiguity. They are excluded from the forecast calculation.

At fixed clocks, the range of the differences between predictions within each workload must be at most 128 ns. Center the differences, use their midpoint and split the remaining error to construct common readings. If clocks work, scaling both clock frequencies up to place the faster at 2,400 MHz can only reduce the range. The resulting interval constraints have rational endpoints. Testing rational clocks and readings is sufficient in this continuous model.

- `Relation.lean` and `Separation.lean` prove the criterion, witnesses and two-cut contradictions.
- `Rules.lean` through `Minimum.lean` check all 276 comparisons and prove that 3, 4 and 5 readings suffice and are necessary in the stated settings.
- `Fork.lean` through `Complete.lean` verify the criterion for any subset of calls. Every failure is covered by a maximal failing set. Every selection intersecting the complement of each such set preserves the full distinctions.
- `Mass.lean`, `Total.lean`, `Size.lean` and `Counts.lean` count the successful sets. `Prefixes.lean` gives all prefix conditions.
- `summary/frontiers.json` gives each minimal success and maximal failure as a 24-bit mask. Bit 12 denotes the first fmax call. Failures also carry two labels and a common record certificate. `summary/lattice.txt` contains the independent C++ counts by size.

In the mean setting fmax 1, 2 and 10 are necessary and sufficient. With a single unknown seed or with a seed or the mean, eight four-reading choices work. Preserving the mean and the single-seed tests gives 16 minimum choices of size five. Preserving all three gives 14. In particular, fmax 1, 2, 5, 8 and 10 work. The minimum is about the number of timestamps. These calls still require executing the first ten launches.

The proof begins with embedded tables. It does not assert that the GPU implements the simulator or that an eventual physical reading lies within the error bounds. Recompilation, record extraction and byte comparisons are independent executable checks outside the proof. A change to clocks within a program, time-dependent offsets, launch omissions, or the error model requires a new analysis.

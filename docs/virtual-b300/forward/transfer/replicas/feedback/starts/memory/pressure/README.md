# Virtual B300 · Can one timestamp change the answer?

This is the test and analysis package for a proposed hardware experiment. It contains no result from the new B300 run. The only historical measurements in it are 4,902 public, per-call times used to study how recorded durations are spaced. The test fixes one policy and one address mapping per device. The predictor uses no target timing to set its rate.

## Quick check

From a fresh extraction with Python 3.11+ and Node.js 22+, run the following on the CPU.

    python3 -BSu verify.py
    python3 -BSu local.py --mock

The second command scores a synthetic transcript. Limit 8 and mapping 2 should survive. No GPU, Python packages, remote service or credentials are needed for these commands.

The verifier checks the manifest, regenerates PTX, interprets sampled threads, checks launch arguments, replays synthetic transcripts, compares exact slope tests with a second implementation, and runs both Python and JavaScript checks of the ambiguity thresholds. Further options can be combined.

- `--fresh` builds eleven Lean 4.37.1 modules and invokes `leanchecker --fresh`. The build uses a temporary directory.
- `--search` reruns both stream searches with exact integer arithmetic. Install g++ with C++17 support. The independent Python scan counts arrivals at every relevant rank in each set. The C++ search walks successive diagonals of constant total traffic.
- `--compile` uses ptxas 13.2.51 and cuobjdump on PATH. It requires a byte-identical SM103a binary and disassembly.
- `--tensor` exercises the complete output check on CPU tensors with NumPy and PyTorch. Run `python3 -Bu verify.py --tensor` in that environment so Python can load packages. The tensor check can use several GB.

## Optional local hardware test

Use only an isolated, exclusively assigned B300. The archive includes the original timing body for inspection and a separate local adapter. This local adapter has not yet been validated on the device. None of the checks above invokes it on a GPU.

The hardware path requires Linux with one visible B300, the NVIDIA driver, PyTorch 2.14.0+cu132 at revision 08187d9e0fba026dc8217405802ab5381dc88d90 and working CUDA profiler support. Allocation, isolation, thermal conditions and readiness are the operator's responsibility. Choose new output filenames.

    python3 -Bu local.py --isolated-b300 run.jsonl --out score.json
    python3 -BSu local.py --read run.jsonl --out replay.json

The runner rejects multiple visible devices. The local copy of `src/dirty_trial.py` changes the module path and omits cluster telemetry. The wrapper checks these two changes and writes one JSON object per record. The probe executes 24 graphs with 9,600 recorded kernel activities in total. Treat any failure as incomplete data. The reader checks the record format and consistency. It cannot certify device identity or prove that a supplied transcript is genuine.

## What to read

See [the experiment plan](build/Measurement.md) for the assumptions and primary score. `inputs/dirty-plan.json` contains the precise capture order and hashes. `inputs/contiguous.json` contains the nine predicted tables. The full-exposure calculation uses 50/2997 ns per dirty 128-byte line. A positive identification would still depend on cache preparation, mapping, overlap and the adopted noise model.

`build/Drift.lean` eliminates a separate intercept and linear trend per quartet. `Ambiguity.lean` and `Experiment.lean` prove the majority and primary separation claims. `Grid.lean` and `Parity.lean` reduce rounding on a timing grid to two integer choices per offset pattern. `Tiny.lean` and `Exception.lean` show exactly how the first size changes verdict when a single duration breaks the pattern. `Spacing.lean` gives necessary line counts. `Compact.lean` checks the extra design. `Coverage.lean` establishes packet ownership in the abstract indexing formula.

The grid analysis is a sensitivity check. It never filters a hardware reading or changes the primary rule. `summary/grid.json` uses units of 1/71,928 ns. Case 9 joins all nine sizes and keeps the same pair of candidate mappings throughout. `summary/shortest.json` records a separate design outside the benchmark. It saves only 4,121 packets relative to the continuous search while relying on the observed spacing.

The Lean proofs apply to the stated formulas and concrete line tables. The exhaustive search, hash routing, assembly, timestamp source and relation to silicon require independent checks. None establishes a universal cache policy.

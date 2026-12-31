# Forward test · Virtual B300

This is the registration edition. It contains the full timing rule, labels, the measured-data-free execution plan, seven simulator smoke tests and the reference arithmetic. It contains no B300 timing results from these cases. The rules were chosen before any target run of this test. No target time is used to fit the model. Its hardware hypotheses include previously observed chip-level quantities. It can be wrong.

## Reproduce

Extract this archive and open its directory. Use Python 3.12 or later on Linux with assertions enabled. The default check has no external Python dependencies. All commands run on CPU. The check script uses a temporary directory, removes it at the end and does not use a GPU.

    python3 -BSu check.py
    python3 -BSu check.py --strict --cpp --node --lean
    python3 -Bu check.py --precision
    python3 -BSu check.py --torch /absolute/path/to/python
    python3 -BSu check.py --replay --jobs 2

- Default checks every file against the manifest, the registration against the published digest, the 426-way screen ledger, full dispatch header inputs, masks, inventory, sample order, anonymous workload bytes, compiled program identities, arithmetic and rounding. It validates included results for the seven short simulation checks. The projection from the PyTorch executable to resource words remains a trusted step. The proprietary binary and the lab's allocation guard are excluded.
- `--strict` asks for identical local FP64 scalar results. Different math libraries may disagree on low bits. The default reports all differences and requires the same 16-bit rounding. Scoring uses the archived binary64 values.
- `--cpp` recompiles with GCC 13.3 or equivalent and regenerates all seven short test outputs including trace fingerprints. `--node` uses the JavaScript simulator (tested with Node 22.21) and checks every counter, including the two 64-bit signatures, against these records. This covers 7,381,580 warp issues across the five different rules per job. Two rule labels coincide on every job.
- `--lean` requires Lean 4.37.1 on PATH. It compiles the seven modules from source and checks for admissions and axioms. Standard Lean foundations are used. Equality of simulated counters does not by itself verify a hardware assumption.
- `--precision` needs mpmath 1.2.1 and recomputes the complete 75-digit comparison. `--torch` needs a PyTorch build at revision 08187d9e0fba026dc8217405802ab5381dc88d90. CPU sanity checks used the cu130 build. The target wheel for GPU observations is 2.14.0+cu132. The two CPU scripts verify the equations, API calls and rejection of 162 damaged outputs. They do not run the GPU benchmark.
- `--replay` runs all 1,036 jobs and then 87 full chronological checks. Budget several hours. Adding `--node` repeats those jobs in JavaScript. For resumable runs use the direct commands below in an extracted copy. Outputs are cached by job. Keep them for the result edition.

    mkdir -p work results checks
    python3 -BSu build/unseen_predict.py 2 all
    python3 -BSu build/unseen_predict.py 2 ordered
    node build/replay.mjs all
    node build/replay.mjs ordered

## Interpretation

Read build/Transfer.md and build/ObservePanel.md for the locked test and scores. build/Vector.md describes the earlier vector machine and build/BlockDispatch.md describes admission including alternatives from that study. This test has only six reported labels. The primary is D. W reverts to immediate admission. DS and S replace the memory model with a single peak queue. DC and DF force misses or hits without changing the program. The selected constants, counterfactuals and score were fixed in advance.

The frozen anonymous jobs in inputs/workloads.json have four inputs each. They are the block count, maximum resident blocks per SM, number of input arrays and resource path. Each path entry is [unit, operation, duration, control]. See build/vector_run.py for codes and build/block_dispatch.cpp for the transition. No operator name, board ID, answer, profiler sample, trained vector or error-based correction enters the transition.

build/VectorHeader.lean establishes a branch precondition for the projected headers. It does not verify binary decoding or a GPU's opcode implementation. build/VectorCycle.lean and build/VectorEdge.lean analyze a fully associative LRU hypothesis. 128-byte tags are distinct on the cold traversal. Every invocation resets other simulated state, starts with the retained cache and follows deterministic choices. The hot path introduces no new tags. Each tensor touches 16 distinct tags per block. A separate store is always charged to HBM. These are assumptions about the test model. The edge theorem concerns traffic, and the pair test says that a single incompatible case or a pair suffices to exclude every capacity under those assumptions.

The benchmark driver is preserved for inspection. Its entry point expects lab-managed device identity, exclusivity and logging callbacks. It is not used by any CPU verification command. Graph inspection tests which program actually ran. Neither symbol hashes nor a public digest attest unobserved hardware behavior.

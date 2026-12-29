# Scheduling FlashInfer SwiGLU under a streaming memory rule

The default run verifies a 736-row schedule. It also checks the lower bound, the 95 resource comparisons, the history experiment and the memory counterexample in Lean. Run these commands from the extracted directory on Linux or WSL with Python 3.11 or newer, C++17 and the Lean version in `lean-toolchain`. Only the Python standard library is used.

```sh
python3 -BS replay.py
python3 -BS replay.py 304 2832 --generate
python3 -BS replay.py --all --generate --jobs 4
python3 -BS replay.py --proofs-only
python3 -BS replay.py 304 --native
python3 -BS replay.py --all --native --jobs 4
```

Each run verifies the SHA-256 file and builds a temporary directory inside the extracted folder. The `--native` option constructs additional proof terms for the concrete schedules via `native_decide`. It is slower and trusts Lean's evaluator. Its axiom list is printed. With `--all --native`, `SwSuite.lean` connects the 31 witnesses, the streaming bound and the competing program constraints in one theorem. Allow extra time for this step. The full check took about 21 minutes on four CPU workers here. The general lower bound, the arithmetic on the 95 pairs and the evidence checks use ordinary kernel proofs. The full executable checks do not require the optional flag.

## Which files matter

* `launch.txt` and `cases.json` record anonymous compiler paths, placement data and logical instruction counts. `swiglu_plan.py` uses these and the machine dimensions only. It schedules work on the CPU. Its lead of 18 groups and its priority rule are choices for constructing a witness. The lower bound and independent checker never use them.
* `SwProgram.lean` encodes the common 213-instruction path. `SwLaw.lean` proves a lower bound on completion for each projection of a streaming execution. The first 32 instructions force at least 103 ticks, even ignoring competition with other warps. Every block contributes 24,576 bytes. The engine allows four issue ports per SM and one shared memory port per SM. The global link can serve 7,672.32 bytes per ns, with fractional service across adjacent requests.
* `witness/T.txt` has one line per logical warp and one grant tick per instruction. With n = ceil(T/148), distribute T blocks as evenly as possible over n rows. Row zero receives the first extra block if there is a remainder. Each row occupies a prefix of physical SMs and uses slot index row modulo eight. Index the warps within a block from zero to seven. Idle ticks and a change of eligible warp priority are permitted.
* `SwWitness.lean` runs the existing Flow grant and retirement transitions. `swiglu_cross.cpp` expands the same table on every SM separately. The three expected outputs are `full.csv` (C++), `lean.csv` and `group.csv` (compressed Lean). Each space-separated row gives block count, first request, completion tick, bytes, individual grants, slot replacements. The last number counts groups in the compressed run.
* `Budget.lean` proves the vLLM resource bounds and checks all 95 comparisons. The RoPE and RMSNorm FlashInfer ceilings are supplied by `flow.csv` from the separate library replay. Use the library comparison package on the website to reproduce those ceilings. This proof concerns the given programs and model only.
* `repeats.json` is separate validation data, excluded from the simulator. A is vLLM and B is FlashInfer. Each list of six is one burst of synchronized replays in ns. `order` contains 1 when A went first. `initialA` is the order bit in the preceding warm-up round. The original CUDA activity data came from a single B300 with BF16 inputs and width 4,096. `Sense.lean` verifies an impossibility result for a history-free estimate and a counterexample to the all-streaming rule.

An attained optimum under the virtual rules is a scheduling result. It does not give a way to program the physical warp scheduler or certify the actual B300. Timed kernel activity can exclude some link traffic, including delayed writeback, and data can be reused on-chip. The measurements do not isolate those mechanisms.

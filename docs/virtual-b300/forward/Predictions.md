# Frozen kernel predictions and minimum test counts

This package contains simulated predictions for 1,134 case labels from 81 PyTorch program variants on two 16-bit formats. It contains no measurements of these cases. The simulation uses previously observed chip-level quantities and explicit assumptions. No target kernel duration or operator name enters the timing transition.

## Start here

- Open `summary/forecasts.csv` in a spreadsheet for all six elapsed times in nanoseconds. The unrounded simulation counters and 64-bit signatures are in `results/`. Use an integer-preserving JSON reader for these files.
- See `build/Transfer.md` and `build/ObservePanel.md` for the registered rules and `README.md` for the original registration guide. The primary prediction is D on board A. Board B is a separate replication. Keep failures in the planned denominator. The diagnostic below changes neither the planned 1,134 cases nor their scoring.
- Run the checks from the extracted directory. They use CPU only. Python 3.12 is sufficient for the first command. Allow additional time for the commands with Node 22, g++ 13.3 and Lean 4.37.1 on PATH. Full replay can take several hours.

```sh
python3 -BSu recheck.py
python3 -BSu recheck.py --cpp --node --lean --strict
python3 -BSu recheck.py --full --jobs 3
```

The default command checks file hashes, rebuilds the registration inputs, checks arithmetic and counters, reconstructs the exact C++ response bytes and all 6,804 published durations, and exercises the scorer on two artificial boards. The artificial times come from the fixture code alone. It also regenerates the 1,134-row Lean input and computes the number of tests by interval search. The fixture checker rejects 17 invalid logs, retains two missing cases and challenges the cache calculation with 3,072 examples.

`--cpp` recompiles and runs seven short workloads. `--node` replays those workloads independently and checks every decision branch of the JavaScript selector at all integer allowances from 0 to 67 ns. `--lean` builds 13 modules. `--fresh` additionally invokes leanchecker on the four entry points, using the same Lean kernel in fresh environments. `--strict` requires binary64 agreement with the archived library. See the registration guide for portability. `--full` runs all jobs without using precomputed output files as a cache, then the 87 chronological reference jobs. Adding `--node` to `--full` also repeats the complete suite in JavaScript.

## What was fixed and when

The registration at 03:45 on 1 January 2027 Singapore time fixed the model, the binary identity checks, inputs and reporting rules. After simulation, `seal.json` fixed the outputs and local scoring code at 05:58 on the same day. The SHA-256 of `summary/forecasts.json` is `b9dc0258a695e65a8363ced200b61bea1610690f8cbae04b76f8ffa1cdeed0f7`. The SHA-256 of `seal.json` is `2f586f52c62edb7098dd6f5bfc4192536d83d11abe8fa7578249dce934a09177`. The archive includes all files in `seal.files`. The device allocation guard named in `seal.source` belongs to the original lab. Its hash is included, its implementation is omitted. The local logger plug-in is only needed to ingest an actual device run. `local/unseen_fixtures.py` provides synthetic input for the portable scoring functions. The timestamp and digests identify a version. They do not establish what the chip does.

The previous registration archive remains available separately. Its original `manifest.json` is unchanged. `release.json` covers every file in this expanded package except itself. The ledgers `all.json` and `ordered.json` index 1,036 distinct programs at a given size and the 87 cross-checks. Each program has six reported labels but only five distinct executions. D coincides with DF when the modeled footprint fits, and with DC otherwise. The main simulator issued 15,238,148,640 warp instructions and a separate chronological run rechecked 138,875,140.

## Using observations to discriminate rules

For a positive integer observation t in nanoseconds and predicted value v, keep the rule if 100 × |v − t| ≤ 3 × t + 100 × e. Here e is an extra nonnegative integer allowance in nanoseconds. This is an identifiability test conditional on one fixed rule fitting every requested observation. No error distribution or independence is assumed. If no rule survives, report that result. A single surviving rule still needs to pass the other cases.

| Extra allowance e | Minimum fixed cases | Minimum adaptive cases |
|---|---|---|
| 0 | 2 | 2 |
| 1–46 | 3 | 2 |
| 47–54 | 3 | 3 |
| 55–66 | 4 | 3 |
| 67 or more | Impossible | Impossible |

A case is a distinct program and block count. A hardware case uses the registered median of 21 retained durations. The following choices already suffice at the top of their intervals.

- **Fixed, 0 ns**. Use FP16 rsqrt at 297 blocks and BF16 copysign at 21,590.
- **Fixed, through 54 ns**. Use FP16 addcmul at 150, FP16 clamp_tensor at 1,185 and BF16 copysign at 21,590.
- **Fixed, through 66 ns**. Use FP16 fmax at 1,775, FP16 abs at 1, BF16 clamp_tensor at 1,185 and BF16 copysign at 21,590.
- **Adaptive, through 46 ns**. Start with FP16 lerp_tensor at 2,369. If t ≤ 2,000 use BF16 copysign at 21,590. Otherwise use FP16 gelu_tanh_backward at 1. At exactly 46 ns the first case is forced.
- **Adaptive, through 66 ns**. Start with FP16 fmax at 1,775. If t ≤ 1,000 use BF16 copysign at 21,590. Otherwise use BF16 clamp_tensor at 1,185. If needed use FP16 abs at 1 to finish.

## Proof boundary

`ForwardChoice.lean` gives the exact integer interval for the acceptance rule. `ForwardLower.lean` proves that properties of individual rows suffice to exclude entire strategies. `ForwardMenu.lean` checks those properties on all 1,134 rows and binds the named examples to the menu. `ForwardSharp.lean` proves each optimum, the unique first case at e = 46 and a common response for DS and S on every query at e ≥ 67. Even repeating a test cannot guarantee identification when both rules admit the same fixed answers. The interval search in `build/forward_choices.py` uses a separate finite computation. The browser uses `build/choices.mjs`. The menu was chosen after inspecting the simulated predictions, before any target observations.

`VectorLayout.lean` counts aligned cache tags and reduces the repeated-scan hypothesis to a threshold in blocks. `VectorMinimax.lean` proves a sharp bound for any positive footprints with arbitrary exact rational errors assigned to hits and misses. The best possible worst error over all capacities is the largest, over ordered pairs of footprints x ≥ y, of the smaller of the miss error of x and the hit error of y. The pair may repeat one row. No monotonicity of runtime is required. This is useful because the simulation itself can sometimes become faster after forcing all misses.

The Lean checks start at the supplied projected headers, fixed predictions and abstract cache rules. They do not verify binary extraction, the C++ implementation, a physical cache model, any timing law or the assertion that a B300 must obey one of these six rules.

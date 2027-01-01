# Can a different warp order finish sooner?

This directory reproduces a scheduling counterexample, an archive study, and a bound that permits different read delays on every access. It includes the normalized inputs for all 1,520 programs with a reusable sector. The raw machine code, GPU allocation tools, compiled executables and credentials are unnecessary. No GPU or Python package installation is needed.

## Reproduce

Run on little-endian Linux from this folder. Use Python 3.11 or newer with assertions enabled. The replay uses a C++20 compiler, Node 22 and Lean 4.37.1. Only the checks that need a tool require it. The basic command checks the summaries using Python alone.

```sh
python3 -BS verify.py
python3 -BS verify.py --quick
python3 -BS verify.py --case 6
python3 -BS verify.py --inputs
python3 -BS verify.py --lean
python3 -BS verify.py --rms
python3 -BS verify.py --events 373
```

- The first command checks the file manifest, all 1,520 source and replay result records, aggregate counts, the exact tick comparison against historical device samples, and the 109 saved event receipts.
- `--quick` builds the original C++ interpreter in a temporary directory, checks a small example for every active SM count from 2 through 148, and runs two archived programs including the independent JavaScript comparison where an improvement is reported.
- `--case 6` reconstructs the FlashInfer RMSNorm example. Use an ID from `orders.csv` to try another. `--witnesses` repeats all 109 improvements in both engines. `--all` replays the full corpus in C++. The full runs can take hours. Large witnesses can use over 1 GB of temporary memory.
- `--inputs` uses Node to check the launch, sector and route bytes for all programs. The packs use 30 independent files. Each frame contains an eight-byte pair of lengths, a word count and a stride marker after the four-byte magic. Reconstruct the 32-bit sector words by two modular prefix sums at the given stride. Verify all three original SHA-256 digests after decoding. This lossless representation has no role in timing. To recover a single case in an empty new directory use `python3 -BS frames.py 6 example6`.
- `--lean` checks the Lean modules. `--rms` also uses Bash and the Lean C compiler driver to build the executable. It regenerates five compact order files from the code and address inputs. They encode the SM and local warp only. It checks their hashes and runs all 20 combinations of order and target. Each wave length, last issue and final duration must match the saved record.
- `--events 6` compares 542,914,560 individual issue and completion records, including the SM and the warp, through an in-memory pipe. This can take several minutes. Additional examples are 373, 431, 458 and 966. The check does not need a large event file.

## What the comparisons mean

`OrderTransfer.md` gives the original search. Each test uses a cold cache with 1,036,288 tags. Propose two complete orders by running the same chooser in a smaller virtual cache and with no retained sectors. Restore the full cache. Carry only the relative order of grants, including ties, and issue as early as the fixed order allows. Enforce the warp path, issue port, functional unit, scoreboard, copy and barrier constraints in every replay. Waves drain before the next wave begins. A policy may deliberately leave an eligible warp waiting.

`orders.csv` uses integer ticks. The columns `shortSource` and `streamSource` give times before restoring the full cache. `short` and `stream` give times after restoring it. `native` is the simulated oldest-first policy. `fast` is the minimum of those three full-cache times. It is an existence witness for a faster policy whenever it is strictly less than `native`. It is not an optimum or a blind forecast. All three full-cache choices have equal miss counts in each of these 1,520 cases.

Among 109 strict improvements, ten disappear when both durations are rounded up to nanoseconds. For comparisons with the original device measurement, use the unrounded ratio of 125/254 ns per tick. The median and range columns `y`, `lo` and `hi` are historical nanoseconds. Each launch has 21, 31 or 41 samples. The device was never commanded to run the alternative order. An improved simulation can move farther from the measured time. The difference between the two absolute errors is monotone in the device target for two fixed predictions. Checking the two range endpoints suffices to bound it throughout the range.

`summary.json` stores counts in the order smaller, equal, larger. The native, short and stream comparisons are separate. Mean absolute percentage errors in that file are fractions. `all.json` binds 1,520 original result hashes. `complete.json` binds the independent witness receipts. The earlier plans identify the original research runs and include hashes of locally built programs. Use `hashes.json` for this distribution. Compiled binaries vary with the toolchain.

## What Lean proves

- `OrderExample.lean` proves that four ticks suffice and are minimal in the two-warp example. It also proves that 118 is the first active SM count where these two proposed policies differ for that family.
- `ServiceBank.lean`, `ServiceClock.lean` and `ServiceFabric.lean` compare fixed-order schedules. A larger cache cannot delay them under the stated service conditions. The proof accounts for reads of pending fills. Splitting a queue while also changing each lane's rate does not satisfy the simple partition comparison in general.
- `ServiceVary.lean` and `ServiceBand.lean` compare a fixed pair of orders when the read floors can change on every access. Hold the capacity and routing fixed within a run. A guarantee against all independent choices is equivalent to comparing the alternative at its highest allowed delays with the reference at its lowest. Each hit floor ranges from 0 through 294 ticks. Each miss floor ranges from 0 through 434. Service and outstanding fills can delay the result beyond either floor.
- `RmsEnvelope.lean` derives the sharp gaps from ten endpoint times under those assumptions. The same routing on both sides gives 920 ticks with one queue and 670 with 240 lanes. If routing may differ between runs the guaranteed gap is 654 ticks. The reference can be any of four fixed recorded orders. A scheduler that chooses a new order at an intermediate delay is outside this comparison.
- `DirectTags.lean` through `DirectRms.lean` prove correctness of the all-resident validity reduction, the array clock updates, the duration calculation for bounded grant lists, and the bound on read addresses generated for the RMS example. `DirectReplay.lean` executes the same step function in a streaming reader. The reader checks program counters, active warps, block synchronization, legal slices and retirement. The kernel proofs are separate from the compiled execution, file decoding and the compiler. No theorem asserts that a B300 follows this model.

The address and thread path assumptions are explicit in the launch input. The engine treats global addresses as relative sector identities. It does not establish the physical cache routing, warp arbitration, clock behavior or progress guarantees of a chip.

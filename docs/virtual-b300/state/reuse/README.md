# Which LayerNorm reads reach memory?

PyTorch LayerNorm has 4,096 features per row. The tests cover twelve row counts. The measurements and previous predictions are the same as in the [cache history study](https://tomyoung903.github.io/maas_docs/virtual-b300/state/). The parent study includes the original samples, round order, controls and software path transfer. Copying its rows.json preserves the published input bytes and lets this package work offline.

This study is retrospective. We selected LayerNorm because it exposed a large timing error. The registered rule is R1A for every size. All eight models use the same anonymous machine program. The instructions, addresses, register dependencies, clock, service rates, delay floors, sector and tag geometry fully determine the simulated times. Neither times nor operator-specific prices enter the scheduler. These are idealized machines. Treat their detailed counters as model outputs.

## Run it

Extract the ZIP. In the directory containing run.py, use Python 3.12 on Linux. The default check needs only the standard library. Every option starts in fresh temporary storage. Checks stop on the first difference. Use one command per line as desired.

```sh
python3 -BSu run.py
python3 -BSu run.py --browser one
python3 -BSu run.py --browser smoke --rebuild
python3 -BSu run.py --browser edge
python3 -BSu run.py --browser all
python3 -BSu run.py --fresh
python3 -BSu run.py --address
python3 -BSu run.py --native 2
```

* The first line checks all package hashes, derives the 24 sector streams from a 32-row symbolic program, validates the stored calls, regenerates the scores, recreates the Lean comparison tables and tests their reference logic on 700 small random panels by exhaustive search.
* Browser checks run the packaged WebAssembly program with Node.js 22. The checks also reconstruct every retained measurement from the 3,864 recorded sequences, reaggregate the scores, and enumerate every integer reference time when checking the sensitivity bounds. The first case uses 560 rows. Smoke runs all eight rules at that size. Edge checks all 12 grid descriptions against the original program, then executes 19 additional shapes including partial waves. All compares every distinct stored call and all 26 counters. The optional rebuild uses clang and ld.lld with wasm32 support. We used the binaries from Lean 4.37.1.
* Use Lean 4.37.1 with only its standard library. The proof option compiles the proofs. Fresh also checks the dependency closures of AllLimits and AllChanges again in a new kernel process. No compiler output from the initial build is included.
* Address recompiles a Lean interpreter and a C++20 interpreter and reruns both on both layouts at every size. The original and relocated layouts use synthetic addresses. Both normalize disjoint buffers in first-access order. They test address calculations and aliasing within the projected traces. They do not recover physical routing. Use bash, g++ and the Lean compiler for this option.
* Native recompiles the C++20 simulation and executes every stored policy in full. The number is the thread limit, 1 through 12. Use g++ 13 or a compatible compiler on a little-endian Linux machine. Allow hours for the longer checks.

## Where to look

- `replay/build/Replay.md` gives the protocol. `replay/protocol.json` commits to the exact input and simulator bytes. The historical export and patch scripts are included for provenance. Their outputs are already present. No parent repository is needed to run the checks.
- `replay/full/TraceNorm.lean` checks the lane addresses and memory operation roles. `replay/build/verify.py` independently expands their symbolic form. `replay/summary/streams.json` identifies the two byte-identical normalized streams for each size.
- `replay/build/replay.cpp` and `replay/wasm/replay.c` implement the event model separately. The latter receives instructions, normalized addresses and a launch plan from JavaScript. The WebAssembly module has no imports. Run `ORDER=1 python3 -BSu run.py --browser one` to synchronize the global scheduler after every instruction. Normally it only needs to synchronize at memory operations.
- `replay/predictions.json` retains the two primes (p, q), the timed calls, pressure counts and warm-state equivalences. During scoring an intervention is referenced by its count of distinct inserted tags. If the target and scratch fit, a zero-eviction call suffices. An extra explicit call checks the largest positive count that fits, whenever available.
- `replay/summary/reuse.csv` includes 276 comparisons. Each reference is excluded when computing change errors. A positive gain means R1A has smaller absolute change error. `replay/desk/gain.py` uses one common no-sweep time per size. The interval bounds let each true integer time range from the observed minimum through the maximum independently. These are deterministic sensitivity tests, without a distributional or confidence interpretation.

## Proof boundary

`LayerTraffic.lean` proves a conditional cold-traffic identity. It uses recency, a separate validity bit per sector, no intervening store to a read sector, a bound on competing tags per wave and the recurrence of each parameter sector in each wave. Individual row sectors need only one wave. It does not establish these premises for arbitrary kernels. Executing the address checks and comparing the model implementations is separate evidence.

`WarmClock.lean` proves a conditional invariance of the entire visible target state, even when the scheduler adapts to misses. Each target load sector must have been primed. The set of tags in the priming pass, scratch sequence and all-hit execution must fit. Previously primed reads have completed. Old state must influence the machine only through hit bits. `EqualTimes.lean` shows how conflicting duration ranges can reject that class at a given error tolerance.

The condition on a fully associative cache forces a common time whenever the target and scratch tags fit. `WarmLimit.lean` gives a necessary pairwise inequality and constructive witnesses for feasibility. Each Limit file proves the exact worst relative error from this equality alone at every capacity. A tag budget leaves other predictions free. Those can match their individual observations by construction. This is an information bound, so the witnesses use the recorded times. They do not feed the simulator. The files use the medians, the full intervals and the intervals widened by 32 ns on each side.

`PanelGain.lean` proves the comparison method. Each generated LayerAgainst file checks the actual integer observations, changes, witnesses and exact extrema in Lean. This is a statement about the supplied finite tables. The timer, address engines, loaders and the physical B300 are outside this proof.

Runtime assumptions include fixed program paths and launch geometry, clear status checks, the observed shapes and alignment, no unobserved work, scratch disjoint from the target, true LRU, fully drained waves, nominal clocks and the chosen memory issue policy. There is no evidence here for an exact hardware replacement law, scheduler or latency guarantee. The conclusions concern a retrospective comparison of predictions with recorded durations. Hardware optimality remains open.

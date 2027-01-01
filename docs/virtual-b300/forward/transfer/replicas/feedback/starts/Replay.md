# How the B300 warms up across three launches

The main question is how much faster the same kernel runs on its second call after an unrelated memory sweep. The time difference is useful because any constant launch overhead cancels. This is a retrospective comparison on one NVIDIA B300 SXM6 AC with 148 SMs, compute capability 10.3 and 132,644,864 reported L2 bytes. The timings were captured earlier with PyTorch 2.14.0+cu132. Earlier analyses used these archives. No new GPU reservation or timing data are required to reproduce this comparison.

## Run locally

Use Python 3.11 or later. The default check needs only the standard library. It verifies the frozen inputs and outputs, reconstructs the five input programs from an earlier 410-case instruction catalog, selects the timings, recomputes the scores, verifies the matching certificates and regenerates all the data-bearing Lean modules.

```sh
python3 -BSu verify.py
python3 -BSu verify.py --run smoke
python3 -BSu verify.py --compile --run both
python3 -BSu verify.py --fresh
```

The smoke test needs Node.js 22 and a C++17 compiler called g++. It simulates the smallest input and checks every 128-byte cache tag against an independent implementation. Use `--run fast` for all 90 inputs or `--run ordered` to visit every local issue through the global queue. All modes start in a new temporary directory containing the frozen simulation inputs alone. Use `--run both` for the two executions. The second must produce byte-identical results. Optional `--compile` uses clang and LLD 23.1.3 from the Lean 4.37.1 toolchain to rebuild the included WebAssembly module and check its hash. Compiler builds can differ across versions.

The last command uses Lean 4.37.1 and leanchecker. It builds 27 general modules and 218 generated modules in dependency order. It then replays both final theorems in a fresh checker environment. Use `--lean` to omit that last replay. The exhaustive checks can take tens of minutes. By default the simulation and proof commands run up to two workers, adjustable with `--workers`.

## Which numbers come from where?

- `build/Recovery.md` is the frozen protocol. `frozen.json` binds the simulator, inputs, per-run outputs and predictions, with a creation timestamp recorded before selecting these time triples. The archive is historical, so that order alone cannot make this an independent blind test.
- `static/plan.json`, `static/catalog.json` and `inputs/dispatch.json` supply the prior instruction streams and dispatch parameters. Only five paths satisfy all the specified filters. The engine uses the numerical instruction stream, warp count, occupancy limit and grid size. One path covers all 18 sizes of each operator. A graph signature and matching resource counts support the transfer. They cannot guarantee identical physical addresses or a particular branch in every execution.
- `inputs/jobs.json` has 90 cases. `inputs/predictions.json` has three cycle counts for each of four possibilities per case. The order is alternating whole, alternating split, contiguous whole, contiguous split. The two placements assign SMs to the two modeled L2 halves. The two service rules charge 512 or 256 bytes of HBM traffic on a half miss. All four produce the same timing triples on this panel. To use a separating workload, see the [repeated-launch simulator](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/transfer/replicas/feedback/).
- `summary/history.json` is the exported profiler evidence. Times are integer ns. Every sequence lists the randomized operation index, two primer durations, the intervening duration and the final target duration. One row in `summary/samples.json` gives the source observation index and three consecutive target durations. After the sweep, launch one is the final target. Launches two and three are the two primers of the next observation on the same tensors. The stream was synchronized after each graph. Host gaps are excluded. Neither extraction nor matching crosses to another target or size.
- The stimuli are pairs of intervention codes. Zero means no action. A positive code below 500 sweeps that many MiB, half read and half write. A negative code shifts the start by a full sweep, and 500 plus a size shifts it by half. The two special codes 1001 and 1002 do not count toward the reset footprint. The two archives have different primary sizes, 384 and 320 MiB. Other distinct logical footprints at least 126.5 MiB are sensitivity checks.
- Exclude the first round and any final observation with no successor. Four of the 1,170 possible primary triples and eight of the 2,730 additional triples are incomplete. The medians use every remaining observation. Each input gets equal weight. A median of paired differences need not equal a difference of position medians.
- `summary/results.json` and `summary/rows.json` contain the aggregate and per-case results. Each position lists minimum, median and maximum. Pair order is 1 to 2, 2 to 3, then 1 to 3. Each signed drop is the earlier time minus the later time. The absolute error and percentage errors use 2,032 MHz without an intercept. The tolerance fields are separate feasibility diagnostics with an arbitrary nonnegative constant overhead per input. The wide clock test permits an independent 1,800 to 2,400 MHz for each position. Neither choice estimates a frequency or adds a fitted correction.

## What the proofs cover

The step rules are conditional. Cache accesses use two LRU stacks, 259,072 pairs of 128-byte lines in each, with a copy of the remote read placed on the issuing side. A 512-byte warp read has two home lines per side. Each service queue, instruction delay, credit rule and scheduling choice is a hypothesis of the simulator. The checks do not certify that NVIDIA implements them.

`ThreeLaunches.lean` proves the selection rule for adjacent events, verifies a sorted permutation for the median and gives the exact condition under which a predicted drop beats zero. `ObservedNN.lean` proves every selected list and the first-to-second score for the exported event data and the committed ticks. `ThreeL2B00.lean` combines the 90 inputs and 210 additional conditions. The two absolute-error totals are in 1/4,064 ns units. The proof includes the 76 improvements, 12 ties and two regressions in the primary comparison. Both operator placement choices and both service policies are checked for tick equality separately in Python.

### Could a different pairing hide the second-to-third difference?

This additional question was posed after scoring. Choose an allowance of 32 ns plus 0%, 3% or 10% of each observation. Any second run may be matched to any third run of the same input and sweep. A match can share a single prediction if their closed intervals intersect. A list of matched pairs supplies a lower bound on how many can agree. A set of selected readings that touches every possible match supplies an upper bound. `Cover.lean` proves that the two together certify the optimum. `MatchL2B00.lean` certifies all six totals from the recorded pairs. `summary/matching.json` gives the assignments and covers, including repeated times with multiplicity.

`Driver.lean` treats the preceding sequence of accesses in each cache set and the next decision tree as the information driving a timing prediction. Every tested home tag must have been touched in that sequence. The tree may branch on home residency. It can also choose new scheduling decisions after a hit or a miss. The proof allows arbitrary older histories and capacities. Under those conditions equal multisets of these inputs imply equal multisets of predicted times. At 32 ns, at most 687 of 1,166 pairs can agree. With an additional 3% allowance this increases to 1,058. At 10% all primary pairs can agree. This last compatibility test says nothing about how accurately the actual simulator predicts their times.

This is a statement about finite multisets. Independent samples from the same distribution can have different counts. The result does not reject a stochastic law, establish the hardware replacement rule or identify a physical cause. The proof starts at the exported numbers and the stated assumptions. The device events, driver, compiler, measured clocks and implementation of the simulator remain outside Lean.

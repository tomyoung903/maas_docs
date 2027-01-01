# When a longer read makes the grid finish sooner

The [interactive page](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/inversion/) and the archive run on a CPU. No GPU, CUDA installation, application durations, API key, fit, model server or network request is required to reproduce the results from the extracted files. The input programs and comparison clocks come from the [second blind test](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/). Its primary D clocks are unchanged. DF and DC are interventions on all reads in a given launch, not a measurement of L2 residency.

## Run it

Unzip `inversion.zip`, enter the `inversion` directory and run the following commands as needed. Python 3.11 or later and Node.js 22 suffice for the default check. Run with assertions enabled. The C++ tests use g++ with C++20. For the proofs install Lean 4.37.1 and ensure both `lean` and `leanchecker` are available. Use the included `lean-toolchain`. No Mathlib or Lake packages are needed. Use Linux or WSL for the reproduction commands.

~~~sh
python3 -BSu run.py
python3 -BSu run.py --native small
python3 -BSu run.py --native all --jobs 2
python3 -BSu run.py --only-proofs
python3 -BSu run.py --full --fresh --jobs 2 --only-proofs
~~~

- The default checks all file hashes, compares the fixed-order and split-delay records with the original 1,134 inputs, independently simulates the two complete grids, regenerates the Lean certificate inputs, checks the browser clocks on the six settings and exercises the full HBM feedback path. It also checks the complete 15,988,995-load period of the separate packet model.
- The small native check discards cached outputs in a temporary copy. It runs two cases through four dynamic schedules and four forced service settings per schedule. It checks three cases through six slot and dependency interventions, along with a 24-run subset of the slot sweep. It compares event-order and accelerated execution on the three credit cases.
- The large native check re-executes all 29 selected programs and the complete 1,024-run sweep. Node.js independently checks the full event clocks. The C++ sweep runs again with a single global order for every grant. The default fast path only submits memory and retirement events to the global queue. Allow hours. An optional additional Node.js check of strict ordering is `node build/sweep_test.mjs ordered`.
- `--only-proofs` skips the simulator. By default it rebuilds the fixed-order, queue, grid operator and packet proofs. `--lean` adds this proof subset after the simulation checks. `--full` builds all 230 Lean modules, including the two-grid equalities. `--fresh` adds an independent `leanchecker --fresh` replay of the selected roots. Full proofs may take several hours. Choose `--jobs` for the available CPU and RAM.
- `--skip-node` runs only the Python portion of the default verification. Use the other options as needed. All compiler outputs go into a temporary directory. See `digests.json` for SHA-256 values of the archive members. The page gives the external checksum of the zip.

## Interpreting the result

A load has a data deadline and a slot deadline. These are earliest possible times. Each deadline can move later if the queue has not completed service. The regular transition uses one wait for both. A diagnostic change can make one wait longer than the other. On the two complete resident grids in this study, a warp issues one memory read of 512 bytes, a sequence of dependent instructions, one 512-byte store and an exit. A slot holds sixteen 32-byte sectors. The earlier rule budgets 347 sectors per SM, enough for 21 reads.

At 2,367 blocks with all reads on L2, the four grid times in ticks are as follows.

| Data delay | Slot hold | Grid time | Change from 294 / 294 |
| ---: | ---: | ---: | ---: |
| 294 | 294 | 3,740 | 0 |
| 294 | 434 | 3,467 | −273 |
| 434 | 294 | 3,781 | +41 |
| 434 | 434 | 3,582 | −158 |

At 2,368 blocks the corresponding values are 3,742, 3,470, 3,784 and 3,585. The results are nonlinear. The same extra data delay costs 115 ticks when the slot is held for 434. The separate test with 64 positions on L2 gives 3,893 → 3,964 and 3,895 → 3,966. This isolates delay while holding the route fixed. If reads also visit HBM, responses can exceed the earlier deadline and must feed back into selection. In particular the 2,368-block, 64-slot all-miss clock at 434 is 3,840, faster than the 3,895-tick L2 clock at 294. A mere change in route is not a controlled experiment on the delay.

The link counters use denominator 1,077,046,875 per cycle. Each request through L2 advances its service clock by 48,719,232 units. The HBM cost is 146,050,000 units. Service starts after both arrival and the end of previous service. Every store goes through both queues. A read hits the first or goes through both. The model ends after local completion and the last memory response. Round the total up to a whole cycle before converting to ns by taking the ceiling of 125 times the cycle count divided by 254. An individual one-tick reversal can disappear on that last rounding step.

## Files and proof boundaries

- `summary/screen.csv` lists every registered input. DF is the simulated all-hit time and DC the all-miss time. Deltas subtract DF from DC. The final nine columns apply to the 29 selected cases. Empty means that intervention was not run. The selection includes every case with DC ≤ DF in cycles, all FP16 cosh sizes and FP16 addcmul at 16,193 blocks. The latter is a positive control for added service. Selection used simulator outputs only.
- `summary/screen.json` has a 4 by 4 table per case. The order of rows and columns is L2 at 294, L2 at 434, HBM at 294, HBM at 434. First choose a scheduler run by row. Then replay its SM orders, global memory order and retirement order with the service in a column. `policy` is the difference between the last and first row in column zero. `cost` changes column zero to column three at the last row. `earlier` makes the same column change on the first row. The four diagonal entries agree with the original dynamic clocks. The six control times keep reads on L2. The first four use 21 slots and both combinations of 294 and 434. The final two remove the admission cap with equal waits. Only for fully resident grids with one read per warp does a 64-slot cap necessarily have the same effect as no cap.
- `summary/sweep-all.json` contains 1,024 ordered records. Fields are block count, positions per SM, data floor, retention floor, miss bit, grid cycles, last instruction grant, last read grant, L2 clock, HBM clock, peak occupied sectors on one SM, summed rounded read-service cycles and occupied sector-cycles. The CSV export on the site has the same field order. Both large grid sizes, four pairs of delays and both memory routes are evaluated at every uniform count from 1 to 64.
- `FixedOrder.lean` proves that the earliest schedule on a fixed list of causal constraints cannot improve when service becomes more expensive. Taking the best of the same family of such orders retains this monotonicity. A greedy scheduler can change the order. `fixed.cpp` checks the concrete extraction by running the original clocks under those fixed orders. The C++ to Lean translation itself is outside the proof.
- `Staged.lean` and `InversionCredit.lean` define the single-SM machine. `InversionInput.lean` defines its 151 instructions. Each segment of each local trace is checked by Lean conversion. `Pulse.lean` packs read and write arrival counts into natural numbers with digits of 16 bits. `InversionFIFO.lean` and `InversionService.lean` prove bounds on both queues and responses, including every legal order within a tick. `InversionGrid.lean` assembles the 148 SMs. `InversionMain.lean` proves the reversal. `DualDeadlines.lean` checks both deadlines for the split positions. The matching records are stored in `source` and `summary`. Equivalence of the instruction abstraction to the actual GPU is not established.
- `dual.mjs` checks the response limits after generating an independent per-SM schedule. It refuses a time when the first pass misses a required deadline. `coupled.mjs` then calls `full.mjs` to include the response events in scheduling. `direct.py` checks the derivation of `full.mjs` from the original blind-test browser clock. The result from a full event run is a numerical check. It does not inherit the Lean proof for the fixed streams.
- `SaturationBound.lean`, `Saturation.lean` and `Throughput.lean` solve a different question. Independent requests are already available. Sustaining a chip-wide nominal HBM slope indefinitely with finite startup lag requires at least 3,201 whole positions. At each integer issue time floor(2,032 × i / 14,985) the constructor assigns ordinal i to position i mod 3,201, with positions striped over the 148 SMs. It obeys a per-SM minimum between issues of 12 ticks and releases a position no earlier than 434 ticks. Both queues process ties in the same order. The construction meets the nominal slope and the two-stage completion time is at most two ticks after issue. This gives a uniform threshold of 352 sectors per SM in that model. Returns, dependencies, and the rate of generating these requests in the actual machine still need validation.

## Timing assumptions

The [vector design](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/inversion/Vector.md) and [distributor design](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/inversion/BlockDispatch.md) describe admission and issue. The read assumptions use the ceilings of two independent measurements at 2,032 MHz from [Dissecting NVIDIA Blackwell, Table 3](https://arxiv.org/pdf/2612.19167#page=9). The table reports 293.1 cycles for L2 and 433.6 for a sequential DRAM walk. The 23 TB/s L2 service is a probe value. The nominal 7.67232 TB/s bus rate comes from the modeled memory clock and width. The paper measured 6.66 TB/s in its B300 HBM probe. None of these is a guaranteed timing bound for arbitrary code.

These proofs concern the transition rules stated here. Neither the scheduler, a sector or slot limit, the timing of credit return, nor an optimal kernel on real silicon follows from them.

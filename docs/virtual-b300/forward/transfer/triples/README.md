# Which three kernels rule out a shared clock?

The large-grid experiment tests six fixed B300 simulators against the same archived measurements. Its strongest result is a complete list of the smallest failing subsets for one stated hypothesis. The proof applies equally to any subset of the 105 grid and operator pairs on a given board. It does not claim to describe every source of execution time on real GPUs.

## Check this archive

Use a new directory on Linux. Python 3.12 without third-party packages suffices for the first command. Optional checks use Node 22, a C++20 compiler and Lean 4.37.1. No hardware access or network is required.

```sh
python3 -BSu run.py
python3 -BSu run.py --node
python3 -BSu run.py --lean
python3 -BSu run.py --fresh --resume
python3 -BSu run.py --replay smoke
```

The default run checks file digests, reconstructs the 1,516 anonymous program and grid inputs, verifies stored simulator responses, regenerates both score ledgers and compares 14 generated Lean modules with their sources. Node independently verifies all 10,164 rounded times, the timing ranges and the complete triple catalogue. Lean compiles 38 modules with the standard library. The fresh option also replays the final environment using leanchecker. Use resume to reuse checked local files with matching inputs. No precompiled code is included.

The C++ smoke run builds the engine and repeats the nine jobs specified in the original plan. Use `--replay all --jobs 2` for the full simulation or `--replay ordered --jobs 2` for that simulation followed by its full chronological counterpart. Expect many hours. These commands keep resumable results in replication. To start over, use a fresh extraction.

## The frozen test

The first archive has 560 BF16 inputs across 35 operators. Each board supplies 21 retained durations after three warmups per input, for 23,520 retained launches. All comparisons against that archive are retrospective. The second archive adds 1,134 inputs across 81 variants. It has no observed times here. A tagged input can share an anonymous program with others. Each tagged input has equal weight.

The D rule uses the original distributor and W memory rules. The earlier vector-only study also used the letter D for a reduced-cache diagnostic. That label has a different meaning. The verifier checks the original distributor clocks and front-end counters for every execution before joining observations.

D permits 347 sectors per SM. A load reserves 16, so D admits 21 whole loads. Whole gives 352 sectors to each SM for 22 loads. First, Last and Even assign a 22nd position to 93 of 148 SMs. Open removes the read-position cap. Every other instruction, cache, queue, admission and completion rule stays fixed. See build/Plan.md for the locked evaluation. The engine issues 27,899,133,720 instructions over 9,096 distinct simulations, then restores the original tags. No operator name or measured duration enters its timing rules.

The packet-supply theorem in proof/Throughput.lean requires 3,201 slots to sustain a specified slope under an idealized stream of independent reads. A uniform allocation requires 22 per SM. That result makes a comparison with Whole useful. It guarantees neither faster kernels nor more accurate hardware predictions.

Every schedule finishes before the shortest retained duration on all 560 cases on both boards. Whole changes 306 forecasts in ticks and 295 after rounding up to nanoseconds. The sum of absolute errors increases by exactly 1,551 ns on either board, or 2.76964 ns per input. This also holds if any one retained observation is substituted for the median separately on each input. A change this small cannot explain a roughly 1.95 µs mean error. Whole changes 672 and 651 predictions respectively on the second archive. No hardware outcome is implied.

## Three grid sizes

The question below was developed after inspecting the earlier results. It does not change any prediction. The three largest grids have 8,192, 16,384 and 32,768 blocks, represented as x = 1, 2 and 4. A block processes 1,024 BF16 elements. Give the model more freedom than a usable predictor would have.

* For every row, independently, choose any tick count in the closed interval between the fastest and slowest of the six simulations, including intermediate values. Choose a reference time anywhere in that board’s full retained range.
* Multiply the chosen tick count by a single positive rational tick duration. Add an arbitrary signed intercept and per-block cost for each operator. Add an arbitrary shared function of grid size. The target is the maximum across rows of absolute error divided by the reference time.
* All these choices serve only to test whether the observations could be explained. None is a new calibration or a parameter of the simulator.

Write C = 2t₁ − 3t₂ + t₄. It is twice the second interval's average time per unit of x minus twice the first interval's average time per unit. Both the intercept and slope disappear. The remaining contribution of the shared function is a single common value G. For the nominal 125/254 ns tick, measured C exceeds simulated C for every unary operator on both boards. Every binary operator gives the opposite sign. This holds across the full independent ranges. Each conclusion is about a contrast in ns, not the time of a particular instruction.

If the reported time is between L and H, the ticks between U and V, the tick duration q and the error fraction e at most one, an allowed correction lies between L(1 − e) − qV and H(1 + e) − qU. For three such intervals [lᵢ,hᵢ], G must lie in

```
[2l₁ − 3h₂ + l₄,  2h₁ − 3l₂ + h₄].
```

That test is sufficient. Starting at the left endpoint, increase the first correction, decrease the second and increase the third until the requested G is reached. The first two corrections determine a line and G gives the last correction. A missing row leaves a line free to meet any two remaining constraints.

## Sharp results

| Allowed clock | Board A | Board B | Smallest rejection of 3% |
| --- | ---: | ---: | ---: |
| 2,032 MHz | 7.81937% | 8.03040% | 6 inputs |
| Any shared positive rate | 4.34942% | 4.43398% | 9 inputs |

These are the minimum possible worst errors for the continuous intervals above. They use model ticks before rounding. Values quoted to five decimal places are rounded. At fixed rate all six-row rejections use one unary and one binary operator. With a free rate, three operators can force conflicting upper and lower limits. The two boards have 80 and 55 minimal failing nine-row subsets. Of those, 54 are common to both boards. One common rejection uses sign, mse and lerp_tensor, each at all three sizes.

To check a subset at 3%, keep only its complete triples of grid sizes. It fails exactly when it contains one of the listed groups. The finite intersection theorem proves why this procedure cannot miss a larger minimal obstruction. Every complete operator supplies an interval with affine endpoints as a function of q. If a pair imposes a positive lower limit on q, choose the largest such limit. Two edges meet there. Compatibility with every third interval forces that interval to include the meeting point. If no such pair exists, a sufficiently small positive rate works whenever every pair is compatible.

A separate test allows an independent rate for each operator between 1,500 and 2,400 MHz. This is a sensitivity range. No device frequency guarantee is assumed. With two shared grid functions and the same freedom to give every operator a line, a Boolean classification reaches 3% exactly when it separates every one-input operator from every two-input operator. The only three-input operator can go on either side. This says which distinctions suffice under generous assumptions. It does not identify cache behavior as the cause.

## Proof and data map

* review/inputs/events.json retains the anonymous launch offsets and durations. Its first three entries per trace are warmups. review/results holds the six predictions and the anonymous program table. review/summary separates timings, differences, scores, triples and exact error floors.
* In review/build, ThreeSizes and Corrections prove the interval reduction. Eight, Six, the two Panel, Sharp and Nominal modules certify minimum sizes, witnesses and lower bounds. Endpoints, TwoColors and Classification prove the two-class statement.
* Rates, Strips, Link, ClassifyTriple, AllSubsets, Catalogue and Census prove the finite intersection result and the failure list. Record, Series, Launches0 through Launches6 and Report check the durations, tick ranges and signed error change. CheckPanel collects the final theorems.
* review/web/check.mjs independently evaluates all 595 pairs and 6,545 triples per board. The larger simulation is a separate executable check.

The trust boundary includes extraction of the GPU program, instrumentation, the association of measurements with each input and generation of the stored simulator traces. The proofs establish consequences of the specified data and rules. They cannot establish complete B300 timing semantics or the optimality of an arbitrary kernel.

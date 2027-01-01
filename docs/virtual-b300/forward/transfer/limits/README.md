# Three observations rule out 3% accuracy

This is a diagnostic of the Pipe transition model. The original predictions remain frozen. The proof deliberately grants the model extra freedom. If a whole family still fails, choosing a point in that family cannot fix it. Example parameters demonstrate that a lower bound is sharp. They have no role in the public predictor.

## Rebuild on a CPU

Extract the archive into an empty directory. On Linux, with Python 3.12, Node 22 and Lean 4.37.1 available, use the following commands from that directory.

```sh
python3 -BSu run.py
python3 -BSu run.py --node
python3 -BSu run.py --lean
python3 -BSu run.py --fresh --resume
```

Only standard libraries are required. The first command checks file digests, regenerates 116 Lean data modules and three summaries, and checks the records associated with the clock snapshots. Node replays the archived programs, checks 78,400 ordered row pairs and independently checks the time, percentage and sensitivity examples. Lean checks all 544 modules. This can take hours. Use `--resume` to reuse your own previously checked files with input and output digests. Use `--fresh` to follow compilation with an independent kernel replay by `leanchecker`. To build everything from scratch omit `--resume`. No compiled artifacts or recorded credentials are included.

This package extends the [order experiment](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/transfer/order/). Its source archive SHA-256 is `8d31a2ddf50d09ad4502154c4be48ad8b676b6473ab318804a7d45b30d8185d1`. See `ordering.md` for that experiment and the inherited sources. Its original commands now also check the new material. The experiment page lists the SHA-256 of this extended package.

## What counts as a miss?

A row is one board, operator and input. There are 35 BF16 operators at 37, 64, 147 and 148 blocks on each of two B300s. They map to 30 instruction paths. Each row retains 21 raw integer nanosecond durations after three warmups, for 5,880 measurements. The target for each row is the median of those 21 durations. The main proof uses no timestamp quantum, distribution assumption or estimate of the variance.

The model is the one-wave Pipe rule with four warps per block and one block per occupied SM. Only three global integer delays may vary. They are the result delays of EX2, RCP and RSQ. All clocks below are positive rational numbers for the examples. Necessary inequalities allow even zero where feasible. Offsets may have either sign. The model's shared read lag can be included in the offset. Programs, occupancy, scheduling rules, instruction costs other than those three delays, and memory service laws are unchanged.

For a modeled duration t and a measured raw median m, define the percentage error as 100 × |predicted − m| / m. Every bound on a maximum refers to the most inaccurate of the 280 rows. A mean can be much smaller.

## Exact limits for relative error

| Tick duration | Time added to each row | Best possible maximum relative error |
| --- | --- | --- |
| Free per board | One offset per board | 10089 / 319223 ≈ 3.16049% |
| 125/254 ns | One board offset plus any shared function of block count | 43279 / 1275842 ≈ 3.39219% |
| 125/254 ns | Any offset per board and grid | 18639 / 649986 ≈ 2.86760% |

The fractions in the table are dimensionless. Multiply by 100 to display a percentage. The second and third rows use 2,032 MHz. They compare restrictions on how an overhead may depend on the board and grid size. The three rows describe overlapping hypotheses, so the first two bounds need not be ordered.

Three measurements on B force the first limit.

| Input | Recorded median | Model ticks |
| --- | ---: | ---: |
| abs at 37 blocks | 1,120 ns | 404 |
| lerp_tensor at 148 blocks | 1,312 ns | 578 |
| log10 at 37 blocks | 1,281 ns | 655 |

All three model times are independent of the adjustable delays. Let q be ns per model tick and let r be the allowed fraction. Subtracting the lower endpoint for lerp_tensor from the permissible upper endpoints for abs and log10 eliminates the unknown overhead. Equivalently the two necessary inequalities are

```
192 − 174q ≤ 2432r
 31 +  77q ≤ 2593r
```

At 3%, q has to be at least 119.04/174 and at most 46.79/77. At the sharp bound it is forced to 211232/319223 ns. One mathematical example hits that bound on the entire archive. Any subset of at most two rows permits 3%, even if both rows have to use the same tick duration. The proof covers all subsets of this panel, including different boards.

At the nominal clock, an unrestricted common grid cost plus a board offset still fails. Compare log10 on A and abs on B at 37 blocks. Subtract the difference between abs on A and lerp_tensor on B at 148. The measured difference of differences is 351 ns and the model gives 367 ticks. The sum of the four medians is 5,023 ns. The two board offsets and the two grid offsets cancel. Every three-row subset can pass this more specific test. Allowing the grid effect to depend on the board makes 3% feasible. It does not show that a physical board-specific effect caused the observations.

## How fragile is the rejection?

Keep all 280 rows, sample counts and paths fixed. A substitution can replace any one of the retained durations by any nonnegative integer number of nanoseconds. Recompute the affected medians. Consider the first family, with a free clock rate and one shift for each board.

* No three substitutions anywhere in the 5,880 readings can make 3% feasible. At a budget of four it takes exactly three substitutions in the B abs row at 37 blocks and one in B log10 at 37, raising both medians.
* A different three-row certificate still rejects 3% even after up to two substitutions in every row. It uses B abs at 37, lerp_tensor at 147 and log at 37. The result also holds with the respective bounds 2, 8 and 6 on those rows. A second certificate uses B fmax at 64, lerp_tensor at 147 and log10 at 37.
* In a synthetic copy, change the first, second and fifth retained abs durations from 1,120 to 1,152 ns and the first retained log10 duration from 1,280 to 1,312 ns. Both replacement values already occur in the corresponding rows. The new medians are 1,151 and 1,311 ns. One positive triple, a common tick of 0.662 ns and offsets of 918 ns and 890.33 ns then pass all 280 rows. This is an existence proof. It supplies no reason to change or discard any real reading.

The edit distance is a deterministic sensitivity check. It does not measure the probability that a fresh hardware replay will disagree.

## Exact limits for absolute error

The following numbers are the minimum possible maximum absolute error in ns. Each is attained by a full-panel example. A separate offset for a board and grid is shared by every operator at that size.

| Clock | Offset | Minimum maximum absolute error |
| --- | --- | --- |
| 2,032 MHz | Per board and grid | A 18639/508 ≈ 36.69 ns, B 18012/508 ≈ 35.46 ns |
| 2,032 MHz | Per board | A 18639/508 ≈ 36.69 ns, B 27018/508 ≈ 53.19 ns |
| Free common rate | Per board and grid | 9120/331 ≈ 27.55 ns |
| Free per board or per board and grid | Per board and grid | 15296/587 ≈ 26.06 ns |
| Free common rate or free per board | Per board | 449/11 ≈ 40.82 ns |

For the last row, equality forces the B tick duration to 7/11 ns and RSQ result delay to 12 model ticks. Applying a single time scale to both boards can attain the bound. These statements follow from inequalities over arbitrary rational budgets and matching examples. No numerical search range is needed for the impossibility proofs.

## A separate counter question

Only here, assume the reported integer code counts 32 ns boundaries crossed by a launch, with independent phase and arbitrary per-launch duration. See the phase hypothesis in `ordering.md`. The device API does not establish this exact mechanism.

If each board and grid can have an independent shift, the exact feasible interval for a common scale in counter periods per tick is (1/58, 11/546). Both endpoints are excluded. This interval follows from two necessary contrasts and interpolation between checked examples. At 32 ns per period the equivalent frequency must be strictly between 34125/22 and 3625/2 MHz. Conversely, at 2,032 MHz a hypothetical period supporting those same codes would have to lie strictly between 68250/2794 and 3625/127 ns.

The archived monitoring command sampled the SM and memory clock before every fortieth task. All 14 checkpoints on each board report 2,032 and 3,996 MHz respectively. They do not establish the instantaneous frequency at any individual launch. The saved input is a projection of the two activity files. Each board's 560 traces were matched to the raw archive using operator, shape, relative start and duration. `inputs/clocks.json` carries both original activity digests and the normalized record digests. Only the normalized records and clock projections are included. The projection and the original extraction of instructions and launch times remain outside Lean.

## Proof map

* `RawPanel.lean` verifies the 280 medians directly from the paired activity timestamps in the inherited trace files.
* `Percent.lean`, `PercentSharp.lean`, `FourNeeded.lean`, `PairData.lean` and `ThreeNeeded.lean` establish the relative floors, examples and minimum panel sizes.
* `Damage.lean`, `Resistance.lean` and `FourChanges.lean` prove the edit threshold and the sharp example.
* `RawFloor.lean`, `RawSharp.lean`, `FreeClock.lean`, `BoardClock.lean` and `ClockBudget.lean` cover the absolute error limits.
* `UnitBounds.lean`, `UnitConvex.lean` and `UnitBand.lean` cover the optional counter interpretation. Their assumptions are absent from the raw-duration theorems.
* The two independent browser checks are `web/audit.mjs` and `web/check.mjs`. They test the numerical implementations, including the 3% interval calculator.

This work falsifies a restricted timing hypothesis on a fixed retrospective archive. It does not establish real B300 transition semantics, identify a new clock frequency, or prove optimality of arbitrary GPU code.

# Can instruction timing explain the shortfall?

Run the simulator or verify the proof on CPU. No GPU, download, fitted constant or Python package is required after extraction. The package contains both a locked prediction plan and a later diagnostic. The original plan guide remains in README.md. All elapsed times below refer to the device clock unless stated otherwise.

## Reproduce the results

Use Linux with Python 3.12. Node 22 is needed for the independent JavaScript checks, g++ 13.3 for rebuilding simulations and Lean 4.37.1 for the proofs. No Mathlib dependency. Set PATH so the binaries are available. Run inside the extracted directory.

```sh
python3 -BSu run.py
python3 -BSu run.py --node --smoke
python3 -BSu run.py --fresh
```

The default verifies every published file, both baseline ledgers, all eight clocks and dispatch signatures from both implementations, both score sheets and the 48 exact certificates. It regenerates the integer programs and Lean sources, rejecting any change. The Node option independently checks labels, raw observations, scores, 38,400 inequalities, positive weights, offset cancellation and 144 deliberately broken certificates. It also compares the cached JavaScript and C++ outputs. The smoke option runs 110 small cases with both event orders and implementations. The fresh option compiles all 28 local modules and replays the Lean kernel checker in fresh environments. Use --lean to compile without the final replay.

These optional commands can take many hours. The first regenerates the full C++ ledger in a temporary directory, including the original 132 ordered controls, and compares the resulting hashes with the release. The second re-executes all JavaScript predictions and ordered controls. The last one additionally uses explicit chronological execution on the entire panel in both languages.

```sh
python3 -BSu run.py --full
python3 -BSu run.py --recompute-js
python3 -BSu run.py --chronological
```

## What is frozen

The timing laws, workloads, dispatcher, order checks and scoring rules are defined by the [original protocol](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/transfer/TransferRules.md). The release embeds the contents of the [first archive](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/transfer-plan.zip) unchanged. Its own manifest is manifest.json. Additional files are covered by release.json. The 104 anonymous program paths describe projected instruction streams, including source registers, barrier and stall control, operands and residency. No operator names, board times or offsets are inputs to either simulator.

The full table has 1,694 named cases and 13,552 predictions in summary/times.json. There are 1,516 unique workloads. Some labels project to the same instructions. The simulator can also share a run across laws with the same resource renaming and timing. That leaves 7,342 distinct runs and 25,868,147,528 simulated warp issues. The number 37,198,844,960 includes the repeated laws on those 1,516 workloads. A signature identifies the same simulation transcript with high sensitivity. It is a consistency check, not a proof of hardware behavior.

In summary/samples.json, each value is the original set of 21 retained durations in ns for the matching symbol and shape. Device identifiers are omitted. The earlier panel covers 35 BF16 symbols on 16 shapes. Every case has an observation on each board. No sampling interval is a confidence interval or an architectural guarantee. The prospective panel covers 81 symbols on 14 sizes and remains unmeasured in this release. There is no imputation or scoring of those cases.

## What the result says

The designated alternative pipe changes the issue interval for EX2 and the consumer delays of six opcode classes. Comparing against the original legacy rule on all 560 cases, mean absolute percentage error falls from 56.7423% to 56.1930% on A and from 56.3741% to 55.8091% on B. It improves 168 cases, leaves 347 unchanged and worsens 45 on each board. Only one prediction is within 10% and none within 3% for pipe. Even the greatest time among the eight rules is below the fastest observation in every case. This does not establish a physical clock rate or isolate a single missing stage.

## Exact diagnostic after scoring

Let f and g be the smallest and largest integer-ns forecasts for a case. Let l and h be its chosen measurement limits. Select a rational forecast t in [f,g] and a rational measured time y in [l,h] independently for each case. A generous explanation predicts s·t + a(op) − b(shape). The offsets are arbitrary signed rationals. The common scale s is either one or any nonnegative rational. For relative error e between zero and one, the allowed measurement interval and forecast interval overlap exactly when

```
(1−e) l  ≤  a(op) − b(shape) + s g
              a(op) − b(shape) + s f  ≤  (1+e) h .
```

Choices.lean proves this equivalence by constructing witnesses for both selections. Each inequality is a bound on a difference of two potentials. Adding closed sequences eliminates all offsets. A positive combination can also eliminate the clock. If the sum is A + B e + C s ≥ 0 with B positive, then e ≥ −(A+C)/B at s=1 or e ≥ −A/B when C=0. The reported fractions are exact. Every lower certificate has a matching feasible assignment on its entire panel. These witnesses are excluded from prediction and exist only to show the bound is sharp for the relaxation. A mechanism restricted to actual discrete clocks can do no better.

For example, on board A the two operators mse and sign at 37 and 16,384 blocks give A=−4,604, B=27,008 and C=355 ns. The smallest worst error with fixed scale is exactly 4,249/27,008. With a free scale, pairing this rectangle with a second one for erf and lerp_tensor yields 28,873,247/187,708,944. The latter also allows all observed times in the retained ranges, independently. It does not describe average error. It excludes that family of explanations for the supplied data. It says nothing universal about other kernels, the true timing process or models with operator-by-shape interactions.

The file summary/obstruction.json contains all sorted rows, selected constraints and witnesses. Keys identify board, measurement convention, scope and scale. For each filtered list, edge 2i uses the lower inequality and edge 2i+1 the upper inequality. The potential array lists sorted operators followed by sorted literal shapes. The integers for the common clock, error and potentials share the positive denominator scale. The wide case widens both limits by 32 ns as a sensitivity test. This is a chosen uncertainty, not a claim about instrument precision.

The checker proves the conditional mathematics on embedded rows. The extraction of the GPU data, projected instruction paths, simulation and correspondence of those rows to the input files are independently checked by scripts. They are outside the Lean kernel. The simulator uses shared machine assumptions from independent measurements and hardware specifications. No coefficients are estimated from these kernel times.

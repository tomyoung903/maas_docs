# Vector simulation and the information in a prediction

The main experiment revisits an earlier blind test. It compares 10 frozen timing rules with the original blind predictions across 35 PyTorch BF16 operators, 16 shapes and two B300s. The new rules were defined after the original results were known. Treat this as retrospective. Both the CLI and the browser worker execute steps. Neither reads the measured times or applies a correction. The archive also includes a separate feasibility analysis that uses the measurements.

## Run one kernel

Use Node 22 or later. The arguments are the operator, number of blocks and rule. Each block covers 1,024 elements. Try any integer from 1 through 32,768. The examples require no compiler or GPU.

```sh
node build/run.mjs frac 4096 W
node build/run.mjs abs 1531 S
node build/run.mjs lerp_tensor 592 W ordered
```

The first command should predict 1,429 ns and issue 819,200 warp instructions in 2,903 ticks. The last command disables the independent local steps optimization. The operator name selects a compiled program in `summary/paths.json`. The simulator sees only its instruction stream, number of input tensors, residence limit, block count and rule. See [the model](build/Vector.md) for the 10 rules and their assumptions. Blind predictions are historical reference data.

The kernel input requires complete blocks and the same compiled path. It assumes 128-byte alignment, disjoint tensors, identical invocations and no interference. Kernel launch and profiling delays are omitted. A different shape might change which path PyTorch dispatches. A computed result alone provides no evidence that this path ran on a physical card.

## Reproduce the comparisons

Use Python 3.11 or later on a writable copy. No Python packages are needed. The first command hashes all inputs, reconstructs the anonymous workload, checks the C++ outputs, scores both boards from all 23,520 samples, regenerates the 560 rows of Lean literals and tests all 262,144 subsets of 18 coordinates. The two generated score files must agree byte for byte with the archived scores. The second command adds independent cross-checks with Node 22, g++ with C++20 and Lean 4.37.1. The Lean proof may require several minutes.

```sh
python3 -BSu check.py
python3 -BSu check.py --node --cpp --extra --lean
```

Use a directory without prior `checks/` files for a full replay. The optional commands below are time consuming. The first uses the globally ordered C++ simulator and requires equality with all archived C++ results. The second runs an independent JavaScript simulation and checks the signature and all fields of every distinct result. It uses a FIFO for read releases. Both execute 12,128,106,272 warp instructions across 3,809 simulations. Increase the worker count with care.

```sh
mkdir -p work checks
python3 -BSu build/vector_run.py --ordered -j 2
node build/vector_check.mjs 0 1
```

## Trace the evidence

- `plan.json` fixes the code and primary choice W. `receipt.json` fixes 480 anonymous program and size results before the new score join. The 35 operator names share 30 distinct instruction streams.
- `inputs/seal.json` is the original experiment's commitment. This package carries the programs, original predictions and raw matched durations. Board identity comes from each data file. The folder `operator1` holds B and `operator1a` holds A. Each case has 21 activity durations in ns.
- `inputs/rows.json` carries ranges and medians. `inputs/score.json` includes both absolute and relative errors, comparisons of disjoint ranges and the constant-offset test. `summary/clocks.json` uses decimal strings for the signatures to avoid precision loss.
- `summary/values.json` carries all 18 coordinates in the order in `summary/bounds.json`. The first 11 are the 10 simulated durations and the blind duration, all integer ns. The remaining 7 are blocks, total requested bytes, issued warp instructions, number of input tensors, peak outstanding read sectors on one SM in W, instructions per warp, and the number of residency waves rounded up. Groups of coordinates are represented by a mask with bit 0 for C, bit 11 for blocks and bit 17 for waves.
- `build/ClockOrder.lean` proves the order test and the three disjoint witness argument. `build/VectorEvidence.lean` proves the 3% minimum, the need for blocks, the failure of all 11 duration coordinates, and a common-output obstruction across cards for literal records. All 560 rows are checked by kernel reduction. No hardware fidelity, trace origin or future accuracy follows. Python and JavaScript perform the exhaustive subset counts separately.

## What 3% means

A function is required to be nondecreasing in each selected coordinate. For a measured interval [L,H], permit any output in [(1−e)L,(1+e)H]. This gives the model the benefit of any point in that interval. In median mode L = H. In common-output mode intersect the two boards' constraints per case.

If a row i has all chosen coordinates less than or equal to row j, the low endpoint for i cannot exceed the high endpoint for j. This condition is sufficient. At each input take the largest required lower endpoint among all preceding rows including itself. The proof uses this construction only to establish existence. It is derived from the answers and cannot serve as a forecast. The exact worst error floor is the largest positive (Lᵢ−Hⱼ)/(Lᵢ+Hⱼ) over all such pairs, or zero if none is positive.

Three coordinates suffice for order consistency on each board independently. The evidence also rules out every pair from this particular list. Changing the coordinate list, dropping the monotonicity requirement, or asking about different inputs changes the problem. No 3% generalization claim is made.

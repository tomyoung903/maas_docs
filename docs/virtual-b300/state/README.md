# What must the simulator remember between launches?

A test of history compression and a separate test of a fixed clock. All target and intervening programs ran on a single NVIDIA B300 SXM6 AC. This is a retrospective transfer experiment. The timing model does not fit a parameter to those recordings. The representation test deliberately lets a hypothetical decoder assign arbitrary values to an already observed finite panel. Its assignments never enter the simulator.

## Quick start

Use Linux, Python 3.12 with its standard library, and Node.js 22.21.1. No CUDA driver, GPU, network connection, or third-party package is needed. Run inside the unpacked directory.

```sh
python3 -BSu run.py
```

This checks the manifest, reconstructs all 456 eligible schedules from archived paths, recomputes the occupancy decisions and forecasts from stored clock endpoints, checks every score and regenerates the bounds. It compares the stored JavaScript and Lean clock fields. It independently reprocesses all 170,016 recorded sequences in JavaScript and checks every label threshold. The runner uses a fresh scratch directory and leaves the distribution unchanged. The SHA-256 manifest checks consistency. Compare the enclosing ZIP digest to the study page for an external reference.

## Optional full checks

```sh
# Rebuild every schedule in the JavaScript issue engine
python3 -BSu run.py --js
# Rebuild every wave in compiled Lean
python3 -BSu run.py --clock
# Verify LRU, numerical change bounds, sweep pairs and 3% and 10% cutoffs
python3 -BSu run.py --lean --jobs 2
# Verify every transition of the two label frontiers
python3 -BSu run.py --full --jobs 2
# Also replay proofs in a fresh Lean environment
python3 -BSu run.py --full --fresh --jobs 2
```

These Lean runs require Lean 4.37.1, including leanc for the clock and leanchecker for the last line. The toolchain file selects the version in elan. Install the toolchain before running offline. The full checks can take hours. All proof modules use ordinary Lean reduction. The native clock is executable code. Checking its outputs against another program is a separate test of implementation agreement.

## From input to score

- `source/lanes/` contains 144 compressed, numeric launch and path descriptions from [the earlier transport experiment](https://tomyoung903.github.io/maas_docs/virtual-b300/transport/). The SHA-256 hashes in `source/inputs.json` refer to the decompressed records. The 6,052 untimed legacy launch headers are in `legacy/`. The runner verifies that no operator and size tuple in the new panel occurs in that archive. The static transfer reuses instruction paths, under a dispatch equivalence assumption. Read `build/Interventions.md` and `build/State.md` for the pre-score plan.
- `prior.json` identifies 48 files and the original log digest. The timestamp is a local record of when the comparison was sealed. It is not a third-party attestation or a claim of blindness to prior work.
- `inputs/dispatch.json`, `expand/plan.json` and `expand/catalog.json` describe launch metadata, waves and abstract instructions. The six operators without a complete transfer are excluded only from clock scores. Their recordings remain in all representation tests.
- `runs/endpoints.json` and `js/endpoints.json` record eight clock runs per case. The clock takes the program, resource configuration and endpoint assumptions. The history rule selects an endpoint using distinct tag counts. Neither path consumes observed times. `inputs/predicted.json` includes all eleven rules.
- `results/activities.json` is the deidentified, integer-nanosecond activity export in original shuffled order. Each key holds 14 rounds of 23 records. Each record contains a scenario index, first and second priming durations, combined duration of any intervening work, and the final target duration. Only the target duration from rounds 1 through 13 enters the clock score. The initial round remains available. `results/source.json` records device metadata and source digests. `build/read_log.py` and `build/isolate.py` document provenance for the original private log, which is outside this package. Verification starts at the exported data.
- `summary/interventions.csv` is the flat table. Empty clock columns identify the 72 omitted shapes. The separately computed paired changes use differences within a round. The primary change score uses differences of scenario medians.
- In `inputs/scenarios.json`, positive codes under 500 specify a sweep of that many MiB, split equally across two distinct arrays. A negative first code places the first sweep next to the second. Adding 500 to the first code shifts it by half its length. The remaining positive codes 1001 and 1002 are delay controls. The five footprint counts use 128-byte tags in **one** of the two scratch arrays.

## What Lean checks

- `StackLaw`, `ExactRanks`, `Cyclic` and `DurationRanks` concern a mathematical, fully associative least-recently-used cache. They give the distinguishing horizon and the sharp noise boundary under serialized 294-cycle hits and 434-cycle misses. No theorem says a physical GPU serializes these requests.
- `ScenarioCodes` proves that a shared rational prediction exists exactly when the corresponding intervals intersect. For each target, a code needs to separate scenarios whose intervals are disjoint. At error e/d, each positive response band [lo, hi] allows the forecast to lie anywhere from (1 − e/d) lo to (1 + e/d) hi, truncated at zero. An interval test grants the choice of an independent reference value per observation inside the specified range. It makes no confidence or coverage claim. A separating pair excludes even a real-valued prediction. A constructive rational decoder suffices whenever all pairs are compatible.
- In `TagMedian`, `TagRange` and `TagPad32`, each row has 23 intervals. Index order follows `summary/rows.json`. Suffix C followed by a number checks a target-independent code at its exact threshold. Suffix V checks target-dependent codes with the same label budget. The matching lower witnesses are cliques. A clique of size k+1 obstructs any k-label code at every strictly smaller error. At the threshold the supplied grouping is feasible simultaneously for the entire table. These certificates cover all error breakpoints, including zero. Files ending in At3, At10, Local3 and Local10 give the fixed-tolerance theorems.
- `Forgetting` and files ending in Pairs count failures when identical and disjoint sweep pairs receive the same value. For example, `TagPad32Pairs.lean` gives a lower bound for row 137 by comparing the two nearest expanded endpoints. A zero-traffic control and half-overlap runs remain in the panel.
- `PairedChange`, `ChangePanel`, `ExposureTable` and `ReplicaTable` check the extrema of the change in absolute error relative to always predicting zero change. These extrema share one reference value per target across the other 22 scenarios. The extremes use the complete measured ranges and exclude the additional 32 ns padding.

The numerical tables, device identity, binary-path assumptions, timing instrumentation and correspondence between simulated and physical instructions are inputs to this work. No proof establishes the chip's eviction policy, occupancy, routing, queue capacity, progress or timing law. The proof of a necessary information budget does not provide a working timing predictor.

## Input sources

The delay and optional L2 service rates reference [Dissecting NVIDIA Blackwell, Table 3](https://arxiv.org/pdf/2612.19167#page=9). Cross-partition replication was observed on B200 by [Fan et al.](https://arxiv.org/pdf/2609.24270#page=7). Here the half-replication rule is a geometric hypothesis for a two-partition machine. Read [PTX cache operators](https://docs.nvidia.com/cuda/parallel-thread-execution/#cache-operators) for the distinction between cache policy hints and execution semantics.

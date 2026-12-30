# Replaying 255 attention shapes

All times are nanoseconds. The data are a retrospective comparison of previously measured B300 workloads. The inputs are causal attention with head size 128. Of the 255 shapes, 221 have one kernel and 34 use a split kernel followed by a combine kernel. Some program families and shapes were already explored. Do not interpret this as a new held-out hardware trial.

## Run

Use a little-endian Linux machine, Python 3.11 or later, and assertions enabled. No GPU or external data are required. Use a C++20 compiler for --run. The optional Lean replay requires Lean 4.37.1 and leanc. The long checks take much longer on large grids. Leave several gigabytes available in the temporary directory and memory for compiled interpreters and the selected programs.

```sh
python3 -BSu verify.py --scores
python3 -BSu verify.py --scores --order
python3 -BSu verify.py
python3 -BSu verify.py --run 0 21
python3 -BSu verify.py --run 0 21 --variants --lean
python3 -BSu verify.py --all
```

The fast score check verifies the checksums of all files, recovers the fixed forecasts, recomputes the scores and checks the trial arithmetic. The default command also verifies the archived witnesses of both placements for every grid, including two more variants with changed reciprocals on split grids. For selected cases, --run recompiles the C++ engines. One visits events in priority order, including memory requests, and one advances the virtual clock cycle by cycle. Their full output tables must match. The optional --lean command reruns the divergent control interpreter and verifies the timing table again with the Lean scheduler. The shorter form --lean alone selects IDs 0 and 21. Use --variants to include all placements and reciprocal choices on whichever rows you rerun. --all with --variants and --lean is the most expensive combination.

## What the two times can tell you

The timestamps in data/times.json are historical activity durations in ns. Outputs stream and local are integer ticks before rounding. For each pair of shapes ask whether both clocks order them the same way and the observed intervals reverse that order. No slope, offset, or correction is estimated. The score check regenerates step/AttentionOrder.lean from the predictions and the endpoints of the measured intervals. Add --order to compile it, or use --lean to include these proofs with a simulation. Use Lean 4.37.1 for both. step/ClockOrder.lean proves the general criterion.

Suppose a single output function of the two clocks never decreases when either input increases with the other fixed. For error at most t/r (r > 0), relative to any duration allowed by [min,max], every such function must land inside the relaxed band [(r−t) min, (r+t) max] after multiplying its output by r. A pair that requires the lower endpoint of an earlier prediction to exceed the upper endpoint of a later one makes that tolerance impossible. The proof permits rational outputs via a common scale and uses cross multiplication. The same obstruction follows for real outputs by transitivity. Conversely, when no such pair exists, the largest lower endpoint among predecessors gives a monotone extension. This last sufficiency statement uses the continuous interval relaxation. For medians the bands use point targets.

For the raw intervals, cases 128 and 86 force at least 2960/14971 worst relative error. With median targets, 161 and 132 force 11723/49035. Both obstructions use only single-kernel grids. The theorems also check feasibility at those exact boundaries on all 255 input pairs. These limits apply to functions of the two totals. They make no claim about better simulation rules or future measurements. None of the time transformations discussed in the proof is used as a predictor.

## Scope

The first mode, stream, sends every global sector request to a common link. Shared memory costs depend on the active lanes and bank conflicts. The alternate mode, local, omits the external link. Work is scheduled in waves using the captured grid resources, a fixed issue policy, decoded dependencies and a 2.032 GHz virtual clock. The two-stage prediction sums ticks before rounding and assigns no host or inter-kernel gap. The archive separates individual stage measurements, measured gaps, total spans and the sum of active durations. Summing stage medians would in general give the wrong answer.

The checker starts with normalized instruction programs and control inputs. It verifies lane paths, operand coverage, route digests, stage counts, resource floors, timing records and agreement with the recorded comparisons. The independent clocks have common inputs and some common assumptions. The physical GPU may follow different rules. The replay is conditional on the program extraction, independence of replicated blocks, uniform control assumptions and the supplied resource metadata.

The archive includes raw samples, the original forecast seal and checksums of the route and memory records. The labels are read only when scoring. The observations were already known when this model was built. No per-case timing scale or timing offset is applied.

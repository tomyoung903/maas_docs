# Barrier test on NVIDIA B300

Unpack the archive, then run `python3 -BS replay.py` with Python 3.11+. Add `--lean` to check the proofs and run the separate compiled checker with Lean and leanc 4.37.1. Allow several minutes per board. No GPU or connection is required. The optional NumPy packer tests are described in `README.md`.

The public [prediction record](https://github.com/tomyoung903/maas_docs/tree/c4b6b11ab33d5643af337ff26837ed147d399874/docs/virtual-b300/warps) preceded hardware collection. The scripts, four model forecasts, arithmetic tests, input grids and original protocol are unchanged. `GATES.md` lists the predeclared scores. The offset analysis below was added after observing the timings. It gives a counterexample check, with no changes to the models.

## Inputs and checks

The physical readings are stored by board in `observed-*.json`. Each entry stores the five test indices and 148 blocks. Decode values with base64 then zlib. The SHA-256 covers the uncompressed byte vector. Each block has nine little-endian 32-bit words. The first is a multiprocessor label. Each active warp, in ascending ID order, contributes a stage reading, a pre-barrier reading P, an opening reading O and a closing reading C. All eight readings are relative to their common minimum in this block. Unwrapping the 32-bit stage clock assumes the nearest representative to its own warp's P. Only the 64-bit P, O and C enter the main clock comparisons.

Every active lane was checked on the board for its packed FP32 result, matching warp clocks, physical label and exchanged word. Every inactive lane had to preserve its sentinel. The data archive discards duplicate lane clocks, memory addresses and device identifiers. These collection checks cannot be repeated from this reduced data. The replay verifies the readings, not their authenticity. Entry point instructions are checked in the frozen disassembly. Actual clock semantics, timing of the barrier, possible changes in the mapping of SM labels, preemption and the effect of the probes remain assumptions.

## What fixed clock offsets could explain

Consider the rule that the pre-barrier reading P of each active warp precedes both opening reads O. Also test the weaker rule using C instead of O. In each test allow every SM label and local warp ID its own arbitrary integer offset h, held constant across all grids. In addition each individual read can move by e whole ticks in either direction. Offsets and e are only for checking consistency. They never enter any forecast.

For a source i and a target j on the same label, let d = Pᵢ − Oⱼ or Pᵢ − Cⱼ. The necessary condition is hᵢ + d ≤ hⱼ + 2e. It is also sufficient. Move every pre-barrier reading down by e and every target up by e after applying its own offset. All constraints are then met simultaneously. The two readings for the timed body may both move up by e so their duration is unchanged. The measured order within each warp is checked separately. The second test requires the arrival to precede the peer's close only. It permits opening before the peer arrives.

On a cycle of k comparisons the offsets cancel. If the leads sum to D, every assignment needs at least ceil(D / (2k)) ticks. `gate_bias.py` seeks such cycles with repeated edge relaxation, then supplies a feasible offset vector at the threshold for every label. This method is an exact decision procedure on the recorded comparison set. No assumption about likely physical offsets or clock error enters the answer.

`GateBias.lean` proves the edge and cycle bounds. `BiasA.lean` and analogous files contain the lower witnesses. Python reconstructs them from the per-block readings. The native Lean checker reads the original numerical blocks and checks design coverage, local order, the direction and magnitude of violations, and the feasible offsets for every warp comparison. It is a compiled calculation. It is separate from the kernel-checked proof of the lower bound. Neither proves that a hardware clock is accurate or that every CUDA barrier behaves like these probes.

## Binary layout for the independent replay

The first four bytes are GAT1. For each of 3,072 shuffled grids, the next five bytes are the program, variant, two warp IDs and delayed ID (32 indicates no delay). Then come 148 records of nine words each. The separate feasibility file contains 148 rows for each of the two tests. Each row contains the error allowance and 32 nonnegative offsets, all little-endian 32-bit words. The Python script regenerates both files in a temporary directory and checks that both implementations agree.

# Blockwise FP8, from an anonymous instruction program to a timing claim

Run on a CPU with Python 3.10 or later. No Python packages are required.

```sh
python3 -BS blocks_replay.py
```

The command verifies hashes, recomputes medians and errors, and checks that the three input vectors used by the proof agree with the prediction records. It also checks the structure and coverage of the saved spatial summaries. It does not execute Lean.

For a fresh prediction, put Lean 4.37.1 and leanc on PATH. The pinned lean-toolchain works with elan. Tested on Linux. The commands use temporary directories and two jobs by default.

```sh
python3 -BS blocks_replay.py --lean
python3 -BS blocks_replay.py --lean --rows 1120
python3 -BS blocks_replay.py --all --jobs 4
python3 -BS blocks_replay.py --all --spatial --jobs 4
```

The first command replays the three workloads in the proof (224, 304 and 736). The third rebuilds 108 timed logs, with the opposite ends of each grid in two different address layouts. The last command also regenerates 2,016 untimed block traces, potentially taking tens of minutes. The compiled predictor receives an anonymous program, a static instruction demand table, grid dimensions and the chip assumptions. Measured activities are never passed to it.

## What is checked

1. RingGridRun.lean runs the instruction machine, including predicates, wait slots, async transfers, a tensor queue, polling, shared storage and a link. A 64×128 or 128×128 block covers part of an M×2048 result with K=4096. The launch fits on 148 SMs at one block per SM. Each SM is assumed to start together. Counterparts advance at the slowest local cost. A whole group of simultaneous requests can charge the link. This is a synchronized approximation.
2. The stream rule sends every request to the external link. The cold rule merges equal input panels only at a simultaneous issue. Both include stack traffic. Resident bypasses the link while retaining local work. The test rule executes failed poll paths. Fast parks the waiter until completion. The header still counts the logical requested bytes for resident. They are not charged as external service.
3. The Python checker reconstructs local issue decisions, barrier releases and memory accounting from event projections and chip assumptions. It is independent of the Lean clock implementation. It does not independently decode the program. Each complete timing log has an exact hash. The spatial pass uses forward issue order and the parked policy. It verifies a different projection and does not establish identity of timed schedules at all interior coordinates.
4. GridGap.lean proves a restriction on any common monotone rule combining the six forecasts that preserves shifts. It covers fixed nonnegative rational averages and a common delay. The observed medians and predictions are inputs to the theorem. The theorem says nothing about unrelated rules or unseen kernels. It is checked separately after prediction.

## Evidence and assumptions

The two anonymous programs represent vLLM CUTLASS blockwise FP8 launches in the 32-size comparison. The reconstructed problem descriptors follow the shapes. Matching dispatch names and launch resources cannot certify that the entire original binary is identical. Tensor operations track addresses, masks, dependencies, and resource demand. They do not compute the full tensor payload. The default scale is one. At 736 rows the extra replay removes one assumed constant and checks that only twelve stack validity flags change.

The profiles use 148 SMs, 2,032,000 kHz, 7,680 memory bus bits, 3,996,000 kHz memory clock, and an assumed dense FP8 ceiling of 4.5×10¹⁵ operations per second. These inputs and service laws are hypotheses or device specifications. There are no timing fits. Observations of earlier failures motivated the experiment. These workloads are retrospective.

The archives use nanoseconds. samples.json contains all 41 retained activities at each of nine sizes. Each is the sixth graph activity after five primes on the same B300. table.json also includes coarse tile forecasts from the companion tiles-replay.zip. This archive regenerates the detailed forecasts only. It does not rerun the GPU or regenerate the source binaries.

Sources and the full three-way comparison are at https://tomyoung903.github.io/maas_docs/virtual-b300/#tiles

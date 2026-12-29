# Picking an FP8 kernel on one B300

Use Python 3.10 or later with the standard library. Use Lean 4.37.1 and leanc only for the last command. The Python replay takes a few seconds. The Lean option compiles and runs the predictor, then checks the three proof modules. Everything runs on a CPU.

```sh
python3 -BS tiles_replay.py --rows 1392
python3 -BS tiles_replay.py
python3 -BS tiles_replay.py --lean
```

The first command predicts an M by 2048 output with K = 4096. Choose M from 80 through 8192 in multiples of 16. The library comparison contains 32 archived M values. Interpolation or new sizes are model experiments. The shape menu and dispatch assumptions concern these particular FP8 paths.

## What the machine does

TileDispatch selects a tile based on rows and the SM count. The row and column scale variant uses the axis path. Blockwise CUTLASS uses K groups of 128. MX uses groups of 32. Board geometry and the port assumptions are explicit in TileStep. The 148 SMs use a reference clock of 2,032 MHz. The model uses 7.67232 TB/s from the bus width and the memory clock, 4.5 PFLOP/s for dense FP8, a 128-byte per SM per tick local path and 512 bytes per tick of tensor reads. These are specifications or assumptions, with no timing fit. The aggregate predictor omits instruction issue, propagation, bank conflicts, launch costs and explicit epilogue control.

The streaming case sends every request to the shared link. Cold starts empty, retains read panels with unlimited capacity and merges concurrent readers. Output writes still use the link. Resident uses only the local service for both inputs and outputs. Each worker holds one task through its final store. The three rules are separate experiments. All three are shown regardless of measured results.

TileProof proves the exact minimum in the declared resident resource problem with at least two stage buffers and positive service time. It allows arbitrary placement and waiting. The claim excludes a shared external link. The replay checks equality with the minimum for 96 resident schedules. TileOrder proves a restriction on any ranking that strictly prefers a candidate faster along all three coordinates. It uses the five observed inversions for a conditional statement about these data. The proof gives no optimality or timing guarantee for silicon.

TileTraffic counts only A and B input bytes requested by the first two single-SM blockwise specializations. Each grid computes 16 column tiles. Valid rows are clipped once per output column tile. At an assumed 8,000 bytes/ns, six sizes cannot carry every logical input byte as separate external traffic during even the longest observed activity. The proof is conditional on that ceiling, the observed window and the stated tile coverage. It gives no split between caches, coalescing, compression, earlier transfers or timing errors.

## How to audit it

The compiled prediction process uses a clean temporary directory with only the eight predictor modules, toolchain file and rows.txt. The separate Python coroutine replay checks every column of forecast.csv. The score stage joins samples.json and computes medians, choices and penalties. The five failure records in TileOrder are reconstructed from the joined table. prediction.json lists digests for the frozen prediction inputs and outputs. SHA256.json also covers the later evidence and proof files.

The validation uses 41 shuffled triples per M on one B300. The order field lists implementation indices for each round. Each activity is the sixth replay of the captured GPU graph after five primes. The initial round is excluded. Units are ns. The three columns are blockwise CUTLASS, axis CUTLASS and FlashInfer MXFP8 in that order. Inputs are identical E4M3 integers in [−7,7], with unit scales. All outputs matched a floating-point reference computed in FP64 and rounded to BF16 before and after timing. This archive includes anonymized activities and those checks' stated scope. It does not contain original tensors or rematerialize GPU kernels. These were existing measurements. This comparison is retrospective.

Use the sum of the chosen medians for aggregate time. The oracle takes the lowest measured median at every size. Within 3% counts the sizes at which the selected time is at most 1.03 times that minimum. MAPE weights each of the 96 individual forecasts equally. A correct winner need not mean a good time prediction.

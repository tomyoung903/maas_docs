# Attention around a full grid

This prediction archive was assembled before running any of the 108 timed shapes on the two test GPUs. The unit held out is the head count. Each of the twelve counts is absent from the 255 archived causal attention shapes. The library, kernel family, observations of other shapes and two earlier block placement vectors were available during development.

## Reproduce the comparison

Run the commands inside the extracted directory with Python 3.11 or later and assertions enabled.

- `python3 -BS verify.py --manifest` checks the file digests, regenerates the workload plan from the archived headers and checks 1,080 predictions.
- `python3 -BS verify.py` also unpacks the program and trace records. It checks 216 control and memory layouts, accounts for bytes and issue grants, reconstructs placement labels, and checks every block admission, drain and reuse.
- `python3 -BS verify.py --run 300 301 302` builds the two grouped C++20 clocks and the eight ungrouped variants. It reruns the first triple and checks the exact completion records. Add `--variants` to run the second address layout through the grouped clocks.
- `python3 -BS verify.py --run 300 --lean` also builds the Lean lane and grouped clock interpreters. Use Lean 4.37.1 with `lean` and `leanc` on the path. The per-slot replay is implemented in C++.
- `python3 -BS verify.py --all` replays every case. Expect hours on one CPU.
- `python3 -BS frontier_test.py` exercises the scorer on synthetic records and rejects malformed ones.
- `python3 frontier_host_check.py` is optional. It exercises the reference checker with PyTorch on the CPU. CPU and GPU random number streams can differ.

The public replay starts at lowered instructions and launch records from the archived open-library kernels. It excludes the private execution guard, the original compiler metadata store for unrelated operators, executables and raw device logs. SHA-256 values identify the omitted dependencies. The public checks cover every uncompressed trace byte. Original zlib digests in the prediction file describe the acquisition environment. Durations marked `elapsed` in the route records and the diagnostics in the notes are CPU processing times. They never enter the clocks.

## Planned test

At 148 SMs with two resident blocks per SM, a full grid contains 296 blocks. The first and second boundaries are 296 and 592 blocks. For each head count H and boundary N, take T = 128 × floor(N / H). Test T − 4, T and T + 4 tokens. For a control triple, move the first boundary one query tile further into the second wave. Every input in a triple shares the shorter input prefix. Changing the exact tile multiple can also change the compiled specialization, which is checked before scoring. This experiment cannot isolate the scheduler alone.

The primary model is SWR. It charges every 32-byte sector to a shared external link, starts with the inferred SM order and refills each block slot when that block drains. In the other seven names, S or L selects the shared link or local service, W or C selects inferred or cyclic order, and R or B selects refill or a barrier between waves. The two grouped controls are `stream` and `local`. All ten models use 2,032 nominal ticks per microsecond. Convert each total to whole nanoseconds by rounding up. There is no per-kernel or global timing fit.

The primary metric is the unweighted mean across shapes of absolute error divided by measured median. Compare SWR against grouped stream on the immediate repeats, separately for each card. Also report first replay after a 256 MiB buffer pass, all variants, paired directions, ties, misses and validation failures. The buffer pass is a disturbance. It does not establish an empty cache. Use 21 retained pairs after three discarded pairs. Replays share one prediction. Absolute tolerance 0.012 plus relative tolerance 0.012 applies to every BF16 result compared to the FP32 causal reference with TF32 disabled. Neither repetition nor the archive alone establishes physical equivalence.

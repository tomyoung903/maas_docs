# Replaying a block of 512 threads on the CPU

Use a POSIX shell, Lean 4.37.1 with leanc, and Python 3.10 or later. No CUDA device, timing calibration or external Python packages are required. Run inside this extracted directory. The default command checks archived data, the proof command checks the finite and arithmetic certificates, and the longer runs rebuild the native interpreters in temporary storage.

```sh
python3 -BS radix_replay.py
python3 -BS radix_replay.py --proof
python3 -BS radix_replay.py --normal --cross
python3 -BS radix_replay.py --width 4096 --cross
python3 -BS radix_replay.py --all --cross --jobs 4
```

The full replay takes several minutes and writes intermediate traces to temporary storage. It reruns the normal case, edge cases, four additional reciprocal choices, reversed functional warp order, two virtual address layouts, the exact bit experiment and an independent per-tick scheduler. Use at least 2 GiB of available temporary disk space.

## What is checked

The input program is a lowered, anonymous integer representation. The files radix-isa.json and radix-words.json include instruction, scheduling and input fields. The compiler front end is a premise. This archive does not include a GPU binary or prove the translation from native machine code. Addresses are virtual. The interpreter requires known branch and memory predicates, balanced barriers, ordered completion channels and valid key/index pairs. See assumptions.md for scope and step/BlockCert.lean for the certificate.

For the normal example we supplied independent input words. Historical measurements use the same distribution, with different random words. In the bit intervention each segment is identical and the words can be reconstructed exactly. The first segment is executed on each grid for all 30 bit positions. The last segment is also checked at four positions. Replication elsewhere assumes identical paths up to address translation. A full virtual wave contains 148 copies. The model drains the wave before the next one starts. This rule fails a test against the observations.

The measured data enter the evaluation and proofs. WaveLaw and WaveEvidence show the limits of proportional repetition and of a common additive correction to the current streaming model. These proofs use supplied numbers. They do not validate GPU instrumentation. Running the native Lean interpreter is an executable check, separate from Lean kernel checking of theorems. This experiment is retrospective. The locations of the empirical jumps were already known.

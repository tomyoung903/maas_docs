# Thirty-five PyTorch operators before measurement

From this extracted directory, use Python 3.11+ with assertions enabled.

    python3 -BS check.py --check-only
    python3 -BS check.py
    python3 -BS check.py --full

The first command uses only Python's standard library and verifies the split, hashes, shape counts and request accounting. The second needs Lean 4.37.1 and leanc on Linux. It recompiles the Lean simulator in a temporary directory, executes all distinct wave inputs and compares all 560 pairs of predictions byte for byte. The third also executes every distinct complete launch in Lean, including repeated waves. That is a check on composition inside the same simulator. No GPU, observed times or performance database is used.

## Scope

We screened 63 BF16 elementwise operations in the Linux x86-64 PyTorch 2.14.0+cu132 wheel identified in seal.json. All 35 eligible symbols are absent from the 73 prior binary identifiers in prior.json. There are 30 distinct resource and scheduling instruction lists because some different operations lower to identical demands. Each has 16 complete-tile shapes. The snapshots include 28 rejected candidates and the reason for each. They cover elementwise work. They give no evidence about new attention, GEMM or fused model families.

The recognizer requires a compiler dispatch for 1,024 elements per block, no control flow in the selected body, one unpredicated 512-byte warp request per operand and one such output store. One launch uses 128 threads per block. The occupancy estimate rounds register use up in groups of eight per thread and caps active blocks at 16. Real measurements must match the predicted symbol, dimensions, registers and occupancy, and pass a numerical check. The score uses every matching row and discloses exclusions. For FRND the model uses the existing two-tick conversion assumption. Other durations follow the shared issue rules of the main experiment. No durations are inferred from the performance of these operators.

## What is in the bundle

- programs.json contains decoded instruction demands with no device code. This is the input boundary for the reproduction. The archive does not include the wheel, extraction environment or private device harness.
- hold_sim.py constructs the anonymous launch descriptions. The Lean executable sees wave and instruction inputs only.
- forecasts.json records both stream and local predictions. stream counts every requested global byte at the nominal interface. local removes that charge. Both are hypotheses.
- hold-plan.json lists measurement order, symbol checks and the number of trials. It contains no predicted times.
- seal.json fixes the software, code digests, policy and times in UTC. A local timestamp alone cannot attest to the date of a file. Public version history supplies a separate record.

Predictions are in nanoseconds. Do not confuse the two timing modes with confidence bounds. Actual time may fall outside both.

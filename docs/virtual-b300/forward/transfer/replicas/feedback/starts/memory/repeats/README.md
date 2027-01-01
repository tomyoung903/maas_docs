# Can eight memory models agree on a single record?

These are counterfactual times in a specified B300 simulation. The same disjoint preparation runs before every set of 12 calls. We retain the full simulated cache state and the random streams. The original fresh-cache numbers stay in inputs/pre.json. See build/Replay.md for the test protocol.

## Reproduce

Extract to an empty directory. Use Python 3.11+ with assertions enabled, and Node.js 22+.

    python3 -BSu verify.py
    python3 -BSu verify.py --cross --fresh --compile
    python3 -BSu verify.py --run both --workers 2

The first command verifies the archive, audits both schedules, reconstructs the per-seed medians, regenerates the Lean tables, and checks the interactive calculations. The second includes 10,872 direct checks of the exact interval criteria. It requires Lean 4.37.1, leanchecker, and Clang and LLD 23.1.3 with wasm32 support. Compilation must match the simulator binary byte for byte. The third replays the full streams with C++17 and Node.js and can take several hours. It uses temporary directories. Use --run fast for the batched schedule alone or --run ordered for chronological order. No CUDA device or service is needed.

## What to inspect

Each program uses four address mappings, four replacement rules and two ways to bill memory. The file name ends in mapping, replacement and billing digits. The replacement index orders LRU, tree PLRU, static RRIP and random. Billing 0 charges a whole packet if any of its four lines misses. Billing 1 charges only the missing lines. The combination index is twice the replacement index plus the billing digit.

* results and verify each contain 64 raw runs. The simulator and the separate C++ replay enforce agreement before a record is saved. Every stored byte matched between the two schedules. source contains the original 64 forecasts.
* summary/repeated.json stores the 28-graph histories. An index can refer to an earlier graph when the full relevant cache state repeats. The first seven graphs are excluded before scoring the last 21. Each graph contains twelve launches. After taking a median separately by position within a mapping, average the four cycle counts. If their sum is V, time at f MHz is 250 V / f ns.
* summary/pairs.json shows pairwise tests within each program. Its fixed0 and wide0 scenarios set the delay to zero. The suffix 1 allows a separate constant delay per model within one program. The multi-program choices in this file combine those separate results. They do not impose a shared cross-program delay.
* summary/ratio.json and summary/noise.json include explicit witnesses and exact limits, including the stronger requirement of one common record across all programs, with just one nonnegative delay per model.

## Why pairwise checks can miss a contradiction

A clock in [L,H] MHz affects elapsed time only by conversion. It may change independently for every reading and every candidate. Let E bound absolute error in ns. Multiply the time by L H, then translate all observations by E L H. The interval for a prediction with cycle sum V is now [a V, b V + e] plus its model's constant delay, with a = 250 L, b = 250 H and e = 2 E L H. These integers can be scaled together for rational inputs.

For FP16 addcmul every pair admits its own record exactly when 199375 a ≤ 178188 b + 2 e. All eight agree on one record exactly when 300692 a ≤ 267269 b + 3 e. The three inequalities giving the latter bound compare models 6 to 1 at position 2, 1 to 2 at position 1, then 2 to 6 at position 12. Adding cancels all three delays. A shared record must respect this longer cycle. The reverse direction uses explicit feasible records at the endpoints of the boundary. ClockSlack.lean interpolates those records with integer arithmetic. The result covers all nonnegative integer parameters with a ≤ b.

At L = 1,800 MHz and E = 32 ns, for each integer H from 2,004 through 2,014 MHz, all pairs of models can agree separately. Any two positions also permit agreement across all eight models. Positions 1, 2 and 12 together rule it out. With zero error the corresponding interval is 2,015 through 2,025 MHz. See ThreeCalls.lean. For the combined 24 positions the additional comparisons restore agreement between the two criteria under this model. The common record at ±32 ns first exists at 2,121 MHz when L = 1,800 MHz.

## What was proved

Common, Pairs and Repeats verify the exact zero-error thresholds. TwoCalls proves why two positions cannot reveal this failure of pairwise testing. ClockSlack and ClockTable verify the scaled interval argument. Noise and ThreeCalls check the tables and the three-position witness. These proofs are conditional on the supplied cycle sums and time intervals. The input extraction, simulator and device behavior require independent checks. The pairwise Python search and browser code provide further reproducibility checks.

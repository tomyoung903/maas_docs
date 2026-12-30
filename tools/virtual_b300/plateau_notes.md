# A sharp timing threshold for an adaptive LRU machine

Use Node.js 22, Python 3.10 or later and the Lean 4.37.1 native toolchain under Linux. Run these commands from the extracted directory.

```sh
python3 -BS verify.py
python3 -BS verify.py --full
```

## Claim

Under the matching conditions in `Plateau.lean` the smallest nonnegative integer B for which **every** capacity at least B reproduces **every** unlimited completion time in the archive is 56,636,416 bytes. This refers to exact simulated core ticks with the group assignment held fixed. It is a threshold on an upper interval. A smaller capacity could accidentally give identical times at a single point. No monotonicity of elapsed time is assumed.

The separate threshold of 57,143,296 bytes is the least capacity that preserves each request key and hit bit on all 546 programs. At the lower timing threshold, eight programs together read 47,308,800 extra bytes, yet each finishes on the same tick as under unlimited sharing. One byte below the timing threshold, seven of the 546 clocks change. These numbers describe the model and do not measure physical L2 capacity.

## What is checked

The capacity archive provides the earlier unlimited-clock traces, greatest reuse depth for each input and the reference tick counts. This package includes the relevant data. The ordinary check verifies all hashes, reconstructs the intervals from the saved traces, recreates the exact Lean statement and checks the numeric coverage, endpoint values and the failing capacity.

The full check additionally runs a JavaScript simulator with a prefix-sum tree. Each request is assigned the cumulative byte count through its previous position in the recency stack along this run. Among successful repeat requests the largest depth gives the minimum capacity producing that same history. Among failed repeats the smallest depth gives the exclusive upper boundary. Missing keys on first use impose no upper boundary. This remains exact if the scheduler reacts to previous hits or misses. A run just below the minimum therefore finds the adjacent history, with no need to assume that smaller capacities make a kernel slower.

For the eight programs whose hit threshold is above 55,014,400 bytes, the native Lean model reruns both endpoints for 128 intervals and compares all 5,151,744 pairs of key and hit records directly. A single-point interval at the final failing byte is counted for each program. It compares integer ticks and total bytes with the JavaScript model. The original 538 programs need only the unlimited history bound because their reuse thresholds are lower.

`LRUStack.lean` proves the unlimited-history threshold. `HitWindow.lean` characterizes the exact interval of capacities giving any realized history. Equal histories at two endpoints force equality throughout. Two equal elapsed times alone would be insufficient. `Plateau.lean` proves the transfer from the interval tests and a boundary failure to a sharp timing threshold. `PlateauData.lean` checks the concrete census in the Lean kernel and instantiates that conditional theorem.

`Match` is an explicit hypothesis linking a deterministic history machine to the listed executions. Native endpoint replays, the weighted prefix-sum computation and their agreement provide evidence for that link. No proof equates every implementation to the mathematical machine on arbitrary inputs, and none establishes the policy on silicon.

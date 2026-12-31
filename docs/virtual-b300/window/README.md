# Can a different read limit explain this timing gap?

This directory covers one B300 simulation of the PyTorch BF16 log-sigmoid operator on a contiguous 256 × 4,096 input. The proof starts from a reduced instruction path. The path has 326 instructions per warp. The model launches 1,024 resident blocks of 128 threads across 148 SMs. A block handles 1,024 values. All loads hit the modeled L2 cache. The critical question is whether **any** choice of per-SM limits on outstanding reads can explain either board’s measurements. These limits are the only free variables in the experiment.

## Local checks

Run these commands from the extracted folder on Linux. The first uses Python 3.12 and its standard library. The second also runs an ordered C++20 simulation (g++ or CXX) and tests the browser module using Node 22. The last two commands are optional alternatives for Lean 4.37.1. Use the final command to replay declarations in a fresh kernel after rebuilding. Allow several hours, especially for the 392 checkpoint modules. No GPU, remote service or downloaded weights are needed.

```sh
python3 -BSu window_check.py
python3 -BSu window_check.py --cpp --node
python3 -BSu window_lean.py --jobs 3
python3 -BSu window_lean.py --jobs 3 --fresh
```

The Python and Node code independently replay all 52 local schedules. Python compares their results with the 52 reported Lean profiles, then uses two FIFO tie orders and checks every store suffix on 104 test assignments. The C++ run issues every grant through one global event calendar, including ALU instructions. It checks 104 × 1,335,296 = 138,870,784 grants, each SM’s drain and the 851,968 individual memory timestamps. These tests check the executable implementations. Lean proves the result for every static assignment within the stated machine.

## Inputs

* `units.json` contains the original reduced instruction records, with fields for unit class, kind, work, transfer bytes and packed control. `program.json` contains the anonymous numerical projection used in the simulation. `window_check.py` verifies their digests, converts between them and compares the result to `lean/VectorInput.lean`. Control bits 0–3 encode the minimum issue distance, floored at one. Bits 5–7 and 8–10 update completion and release slots. Bits 11–16 select waits. The remaining decoded fields do not change eligibility in this machine.
* `observed.json` holds 21 integer nanosecond observations from each board and the SHA-256 digests of the two larger original observation files. The Python test uses these only after simulation. To see the original blind protocol and the larger comparison, follow [Vector operators](https://tomyoung903.github.io/maas_docs/virtual-b300/vectors/). The present test is retrospective.
* `hashes.json` lists the digest of every other file in the kit. The page publishes the ZIP digest separately. The build imports only the Lean standard environment and the supplied project sources. It creates new module files in a temporary directory, rejects warnings and checks printed axiom lists. `--fresh` uses the same Lean kernel, in an empty environment.

## Model boundary

A local clock is one cycle at a fixed 2,032 MHz. Nanoseconds round up after the launch duration rounds up to a whole tick. Each SM has four issue partitions and one shared memory issue resource. Ready warps compete by earliest eligible tick, oldest last issue and then smallest warp index. A full load transfers 512 bytes, occupies 16 sectors and holds its slot for 294 ticks. The per-SM cap in 32-byte sectors is constant over the entire launch. A cap below 16 cannot admit the first read. All other caps reduce to min(warps, floor(cap / 16)). The 136 SMs with seven blocks have 28 choices each. The other 12 have 24 choices each. The C++ and JavaScript interfaces take the seven-block SMs first. The Lean list constructor takes the smaller group first. The counts and the set of queue orderings are invariant under this relabeling.

Use D = 1,077,046,875. All requests go through one FIFO that costs L = 48,719,232 / D ticks per 512 bytes. Every store also goes through a second FIFO that costs H = 146,050,000 / D ticks. L and H express 23.000 and 7.67232 decimal TB/s at the assumed clock. Service overlaps the local issue machine. There is no host launch time, clock variation, co-tenant, fault, preemption, eviction or refill term. The maximum of local drain and the rounded write completion is the grid duration. The first queue is fast enough to keep all the predetermined load returns consistent. This is proved separately by an interval arrival bound.

## Proof map

* `VectorWarp`, `VectorInput` and `VectorCert*` define local steps and verify every profile through exact checkpoint equalities. `WindowRows` attaches the local inequalities used in the global proof. `WindowProfile` names the 52 possible local outputs and the admissible grid.
* `WindowQueue`, `WindowArrival` and `WindowGrid` prove bounds for all chronologically sorted interleavings, including arbitrarily ordered equal-time requests. Demand at L2 always clears within 151 ticks. `Distributed.exactCompletion` in `WindowExact.lean` makes the store test necessary and sufficient. At every cut t with N stores at or after t, a proposed end B must satisfy t + L + N H ≤ B. The local drain must also fit. All simultaneous interleavings yield the same rounded duration.
* `Distributed.noEarlier` in `WindowGrid.lean` rules out 2,749 ticks. The 136 seven-block SMs need at least 3,264 stores counted across two suffixes beginning at ticks 2,484 and 2,572, with overlap counted twice. The two capacities sum to 1,953 + 1,304 = 3,257. `WindowWinner` gives a 2,750-tick witness and a 25-interval upper certificate. At tick 2,553 the 1,452 remaining stores imply completion at exactly 2,961,813,991,107 / D before rounding.
* `WindowForces` combines cuts to force three disjoint sets of widths in any optimum. `WindowSix` and `WindowUnique` prove uniqueness when the seven-block group uses at most three distinct widths. The counts must be 81 at nine slots, 37 at twelve and 18 at seventeen. Any slot count from six through 24 works on every six-block SM. The theorem allows any permutation within each group.
* `WindowPair`, `WindowBinary` and `WindowTwo` characterize the best two-width policies. Of the 136 larger SMs, x use nine slots and the rest use twelve. Require 105 ≤ x ≤ 109. Every smaller SM must use at least four slots. If m and n are the counts at four and five slots among the 12 smaller SMs, also require 105 + 4m + 2n ≤ x. These conditions are necessary and sufficient for an elapsed time of 2,754 ticks within the two-width class. `WindowFlat` proves the one-width optimum of 2,769 ticks and connects all uniform policies to `VectorFull`, an earlier grouped computation.
* `WindowLimit`, `WindowMiss` and `WindowDevice` separate performance from agreement with hardware. `Distributed.Widths.Device.sharpGap` interprets arbitrary positive whole-sector limits that admit a load. With no one-slot SM the result never exceeds 2,333 ns. With at least one such SM the result is at least 3,756 ns. The lowest possible relative error on any integer from 2,592 through 2,656 ns is 259/2,592. Only the 2,592 ns reading can pass a 10% test. This also requires all limits to admit at least two reads and at least 133 larger SMs to admit exactly two. A 3% match requires expanding the observation range by at least 187 ns.

All optimality and impossibility claims refer to the specified machine. The hardware issue rule, FIFO structure, physical costs, hit assumption, timing protocol and path extraction are outside the proof. No result here implies that users can program these limits on a B300 or that a CUDA implementation is globally optimal.

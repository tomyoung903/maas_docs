# How much could scheduling alone save?

This CPU-only experiment fixes the compiled path of one ATen GELU launch with 6,144 rows, 24,576 blocks, four warps per block and 233 instructions per warp. It studies a hypothetical issue rule for one B300. Only the historical timing triplets came from the board. The candidate placements are simulations. They do not describe a portable way to select specific SMs in CUDA.

## Run it

Unpack on a little-endian Linux machine with Python 3.10 or later. Python needs only the standard library. Allow a few minutes and about 350 MB of free disk space. Use normal Python assertion mode. Run from the extracted directory.

```sh
python3 check.py --quick
python3 check.py
python3 check.py --lean --replay
```

The first command verifies the manifest, static program, hardware data and reported summaries. The second reconstructs the three traces locally and checks every issue, memory reply, placement and completion without a scheduler. The third adds the two scheduler implementations and the executable formal checker. It repeats the second command's checks.

- `--lean` needs Bash, Lean 4.37.1 with its bundled leanc and a C toolchain. It builds eleven modules using only Std, reports theorem dependencies, runs the compiled predicate on each byte array and tests deliberate corruptions. An exact Lean toolchain is specified in lean-toolchain.
- `--replay` needs Node.js with WebAssembly SIMD, BigInt and ES modules, and g++ with C++17. The WebAssembly binaries are included. To rebuild them on a matching installation, run `bash build/wasm.sh` with clang and ld.lld 23.1.3. Different tool versions can change the binary hashes.
- `files.json` covers the input and source files. With an external digest for the ZIP it detects changes to the bundle. All three policies use the same path and service rules. No measurement is an input to the scheduler.

## Result

| Placement | Finish in ticks | SM block counts | Predicted time at 2,032 MHz |
| --- | ---: | --- | ---: |
| Refill first available slot | 51,998 | 165 to 168 | 25.590 µs |
| Cap each SM at 167 | 51,742 | 165 to 167 | 25.464 µs |
| Eight SMs with 167 and 140 with 166 | 51,709 | 166 to 167 | 25.447 µs |

Times in this table use unrounded ticks divided by MHz, then round to the nearest 0.001 µs. The simulator's integer clock.ns field instead rounds upward. All three schedules reserve 29,884,416 H ticks, issue 22,904,832 instructions and complete 196,608 memory packets. The balanced policy improves on the reference by 289 ticks (0.556% of the reference).

The historical first call ranged from 29.504 to 29.920 µs with median 29.600 µs over 13 trials. Even the reference runs too fast in this model. With no added overhead, at least 1,800 MHz, and 32 ns of tolerance, the shortest observation still requires 53,050 ticks. That is at least 1,341 more than the balanced schedule. At 2,032 MHz the difference is at least 8,179 ticks. These gaps do not say what caused the difference. No chip or per-kernel time correction is applied.

## What the theorem assumes

The transition uses rule 5 of the arithmetic-sharing study and immediate writes. Rule 5 was an exploratory sensitivity case. It was chosen for this proof after examining the historical timings. The experiment is retrospective. See build/Lanes.md and build/Writeback.md for the surrounding protocols, and build/Placement.md for the two proposed policies. Only the cold first call of this input is covered by this proof. The extra metadata keeps the original input digests reproducible.

- At most 148 SMs have four scheduling partitions each. Every block places one warp in each partition of its assigned SM. Up to 16 warps per partition can be live.
- Warp instructions follow the archived path with the encoded minimum issue gaps. H is an exclusive arithmetic resource in each partition. Its services per warp are 108 for floating arithmetic, 32 for integer multiply, 144 for floating compare and select, and 20 for logic. These are assumptions about execution resources. The program and arithmetic of the resulting counts are checked.
- Every cold load has four distinct, previously untouched 128-byte lines, two owned by each half. The cache starts without target lines and cannot invent a new tag. The assumed remote miss floor is 994 ticks. Queuing cannot reduce it. Compiler wait slot 2 must be respected. A shared store port needs four ticks per warp.
- The stronger bound needs at most 50 pending reads per SM at tick 1,035. It suffices to count each read for its first 994 ticks. The full model checks actual completions and enforces that credit cap throughout. The weaker bound needs no read cap.

## How the proof works

Some SM must handle at least 167 blocks because 148 × 166 = 24,568. Its four partitions each owe at least 167 × 304 = 50,768 H ticks. No post-wait H work can begin before tick 1,036. A warp can contribute only 11 H ticks before the load and 10 more before the wait. At tick 1,035 all warps that have issued still occupy a slot, and all issued loads still consume an outstanding read. At most 16 warps per partition can contribute the first 11 ticks. Every partition with 12 or fewer early loads has at most 296 H ticks already served.

With 50 total reads, either a partition has at most 11 loads, or at least two have at most 12. The latter two both need at least 51,523 ticks including the final instruction gaps and store. Their last stores cannot start together. The bound is 51,527. With only the residency cap, all four stores and the same accounting give 51,495. The balanced schedule is 182 ticks above the stronger bound, at most 0.354% over any feasible optimum under these assumptions.

## Verification boundary

1. Kernel.lean checks the 233 opcodes, costs and control words derived by program.py. It proves the three work counts, dependency and final service gap from those constants. It does not verify the disassembler, the load of that binary on a particular device or numerical correctness of GELU.
2. FirstVisit.lean proves non-aliasing for this address construction, reachability of cold misses under the stated fill restriction, and a per-read lower bound. The 994 value is a model input. SerialWork.lean and BoardFloor.lean prove the counting argument. Comparison.lean, Placement.lean and Tension.lean state the limits and the measured-time inequalities.
3. Scan.lean, Stacks.lean and Verifier.lean implement a sufficient feasibility predicate for the relaxed scheduling problem. Entry.lean proves `Replay.acceptSound` and `Replay.triple` for arbitrary byte arrays. A successful predicate implies feasibility in that projection. The executable evaluates it on the three files. This relies on Lean's compiler, runtime and the supplied bytes for the evaluations. No native-decide axiom, oracle or admitted proof is used to assert those evaluations inside the kernel.
4. WebAssembly runs the full scheduling model. An independently written scalar C++ scheduler uses the supplied memory replies, checks each outgoing packet and produces the complete warp times. Python independently recomputes every reply, verifies the distributor, scoreboards, instruction and port conflicts, residency, H service, credit limit, release order and final times. It does not use the scheduler's winner selection to check feasibility. The full replay and its Python checks are executable tests.
5. The distinction matters. The Lean projection ignores the exact recorded memory reply beyond the 994-tick constraint. negative.py corrupts one such reply. The projected checker accepts it and the detailed audit rejects it. Both reject colliding H service and an early wait. Moving the balanced deadline one tick earlier must fail for the same trace. This does not rule out a different faster schedule.

## Files

Each trace has 24,576 rows of 944 little-endian unsigned 16-bit values. The first four encode SM index plus one, block slot, admission stage and completion time. The four consecutive warp records each have 233 issue ticks, the load reply and the store reply. The reference uses lossless XZ compression. Two additional XZ files store bytewise XORs against it. The Python reader checks hashes after reconstruction.

The hardware input records the trial identifier and three nanosecond values for each triplet. It is the timing subset of input 85db39dac4b5b1e1. summary/audit0.json through summary/audit2.json contain the per-SM check results. All times in them are integer ticks unless units are explicitly given. The two memory clocks are in units of 1/1,077,046,875 of a tick.

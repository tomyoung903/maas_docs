# Virtual B300 · Repeated launches

Extract **feedback.zip** and use Node.js 22 on a CPU. No packages or network connection are required. All times below are conditional simulations. No per-kernel correction or saved timing is an input to either simulator. Source code, sample checks and 12 Lean modules are included.

```sh
node replay.mjs f16-addcmul 11776
node replay.mjs mse 16192 --service split --launches 4
node replay.mjs sign 25907 --layout contiguous --ordered
node replay.mjs --list
```

## What changes after a partial hit?

Each new run starts empty. Subsequent launches use the same buffers and keep the contents and order of two LRU stacks. The model recalculates the schedule after each access. A different latency can change block placement and which tags are present on the next launch. A cold memory packet must wait at least 434 ticks and a fully hot packet at least 294. These and the bandwidth and scheduling rules are hypotheses.

For a read of 512 bytes with one missing home pair, **whole** sends 512 bytes to the HBM queue and **split** sends 256. Both use the same miss latency. A read replica takes space but cannot override a home miss. The two rules make the same decision for fully hot or fully cold reads. Each store uses the full transfer.

At 11,776 blocks of FP16 `addcmul`, the two policies yield the following ticks.

| Policy | Launch 1 | Launch 2 | Launch 3 | Launch 12 |
|---|---:|---:|---:|---:|
| Whole | 25,630 | 25,630 | 25,630 | 25,630 |
| Split | 25,630 | 16,173 | 16,311 | 17,571 |

For whole transfers the same state returns after launch two. The later entries follow by induction. The split rule has no repeated state by launch twelve. Its late timings remain open. The observations here use even and odd SMs for the partition split.

Output `hit` counts read packets with both homes present. `miss0` and `miss1` count packets missing only the indicated side. `miss` counts packets missing both. `bytesHBM` includes stores. Times in ns round up at 2,032 MHz. The table ends after an exact state recurrence or the launch limit, 12 by default and 64 maximum. A non-null `cycle` gives the number of launches before the recurrence, the cycle length and the sum of its ticks. `meanTicks` gives the exact numerator and denominator. Matching durations alone never close a cycle.

## Find a shortest cache experiment

```sh
node distinguish.mjs 4 7 "[2,3,7,8]" "[2,6,7,8]"
```

With capacity 4, tag 7 starts in third place in both stacks, newest first. Touch tag 3 and then a new tag 0. A probe of 7 now hits only on the left. A single intervening access cannot separate these states.

At fixed capacity, the minimal information needed about each tag you may probe is absence or the set of tags with more recent accesses. This statement allows arbitrary intervening accesses, including new tags, and observes only the specified probes. The shortest discriminator for two distinguishable resident states takes capacity minus the larger zero-based index in intervening accesses. If the tag is present in just one stack, probe it immediately. See `proof/Visibility.lean`, `Shortest.lean` and `Forget.lean`. The proof of necessity permits arbitrary write-only references. A particular GPU program may restrict which accesses are possible.

## Reproduce the checks

```sh
python3 -BSu check.py --full
python3 -BSu check.py --fresh
```

Use Python 3.10 or later. The first command also needs Node.js 22. The second uses Lean 4.37.1. It rebuilds all 12 modules and checks them again in a fresh environment. `Whole.lean` proves that overflowing just one side forces every packet to pay the whole-transfer price under the stated assumptions. `Period.lean` justifies the cycle shortcut for deterministic rules. These proofs describe the abstract machines. The compiled code and the physical hardware each need their own verification.

To rebuild the feedback binary, run the compiler commands below from `review/halves/boundary/feedback/`, replacing `vector` with `feedback`. Its SHA-256 is `d45991fc70cc78f7ee00e74bf8ab00a094e043ca1f463a2c30dd8568772ff16c`.

## Earlier hit and miss certificates

The separate `simulate.mjs` command preserves the original forecasts, including abstentions. It also accepts the numerical input format described below.

```sh
node simulate.mjs --list
node simulate.mjs f16-addcmul 16192
node simulate.mjs f16-addcmul 16193
node simulate.mjs mse 16384 --ordered
node simulate.mjs bf16-gelu_tanh_backward 21589 --all --trace
```

The first command lists 116 program variants. The value after a name is a number of thread blocks, from 1 through 32,768. Each block processes 1,024 half-precision or bfloat16 elements. The output is JSON. `D` is the primary forecast and `copies` is the alternative with local read replicas. Both predict the time of **one repeated launch**, assuming the same buffers and no competing traffic. Each field gives ticks and the integer ceiling in ns at 2,032 MHz. This conversion is an assumption. The CPU time taken by Node or the browser does not enter it.

| Blocks of FP16 addcmul | D ticks | D ns | Copies ticks | Copies ns |
|---:|---:|---:|---:|---:|
| 16,192 | 19,161 | 9,430 | 35,211 | 17,329 |
| 16,193 | 35,213 | 17,330 | 35,213 | 17,330 |

The first version left FP16 addcmul at 10,000 blocks unresolved. The new check follows both packet orders. With 259,072 pairs of tags per side, the transition from the first launch requires 221,768 pairs on its busier side and subsequent identical hot launches require 220,096. All required read tags therefore hit from the second launch onward in this model. This gives 5,951 ns.

At 11,776 blocks, the hot schedule alone needs exactly 259,072 pairs. The transition to it would need 260,852. Assuming that the steady schedule is already in force would miss the first failure. The output therefore leaves the copies forecast null. A failed certificate does not determine which later schedule runs.

`priorCopies` reports the earlier conservative decision and `copies` includes the transition check. Both return identical decisions wherever the original rule was decisive, including all 1,694 original inputs. `rankInPairs` gives the alternating and contiguous splits. A pair is two adjacent 128-byte tags. The nominal capacity is fixed. A smaller capacity than `coldBelow` guarantees an all-miss traversal. At or above `threshold`, every required home hits starting with launch two. A value in between is unresolved. Counts after the first failure follow the hypothetical all-hot order. They are not counts of actual misses.

- `--ordered` compares all SM heads after each grant. The default advances independent local instructions directly to the next shared operation or retirement.
- `--reference` uses a complete warp scan in JavaScript. The default uses vector instructions in WebAssembly when available.
- `--trace` adds rows for block 0, warp 0. Each row records the instruction index, issue tick, completion tick and local release tick.
- `--all` runs every fixed combination of read sources. Bit 0 controls the first load in compiled order, bit 1 the second, and so on. A clear bit selects L2, a set bit adds HBM. These are counterfactual schedules. The predictor still uses its fixed capacity rule.

A minimal offline predictor needs only `simulate.mjs` and five files below `review/halves/`, namely `web/programs.json`, `web/step.mjs`, `boundary/web/transition.mjs`, `fast/web/engine.mjs` and `fast/web/vector.wasm`. Run `python3 -BSu test_cli.py` to test that isolation, both execution modes and malformed input. The test removes the program table as well before repeating an anonymous instruction path.

## Supplying an instruction path

Use `node simulate.mjs --path program.json 149` for a numeric program with no registered name. Here is a small synthetic dependency example.

```json
{"arity":1,"cap":12,"path":[[8,1,4,1793],[0,0,2,4065],[8,2,4,2017],[6,3,1,2017]]}
```

`arity` is the number of independent full-width input arrays, from one to three. `cap` limits resident blocks per SM to an integer from 1 to 16. Use occupancy metadata, not a timing fit. The instruction list is a straight-line path of 3 through 512 entries. It has one read per array, a single disjoint output store in the penultimate position and a final exit. The four words per entry are as follows.

1. A resource number. Values 0 through 7 index separate resources local to one warp scheduler. Resource 8 is the shared SM memory port.
2. A kind. Use 0 for a compute instruction, 1 for a load, 2 for a store, 3 for exit. Memory uses resource 8 exclusively.
3. The local resource occupation in ticks, between one and eight, exactly four for memory.
4. A 17-bit control word. Bits 0–3 give the next issue gap with a one-tick minimum. Bit 4 is ignored. Bits 5–7 and 8–10 select completion and local-release barriers. Values 0–5 name the six slots, 7 disables the write and 6 is invalid. Bits 11–16 select barriers this instruction must wait for.

This format expresses one small machine model. It neither decodes arbitrary CUDA binaries nor represents branches, tensor operations, shared-memory exchange or full attention kernels. A custom path needs its own evidence linking it to executable instructions and memory addresses. A successful replay alone supplies none.

## What the number means

Four warps per block contend for four local issue ports. Each SM has a single shared memory issue resource, with at most 21 pending 512-byte reads at a time. A read returns at the later of the queue service completion and its latency floor, 294 ticks for L2 or 434 ticks for HBM. The L2 ledger adds 48,719,232 / 1,077,046,875 ticks per packet. Misses and all stores then add 146,050,000 / 1,077,046,875 ticks on the HBM ledger. A store also observes the local four-tick occupation. The two ledgers overlap. This rule does not model contention by other kernels.

With `n` blocks and `a` input arrays, D charges `n(a+1)` KiB against each half of L2. The alternative also charges `a` KiB to the executing side for each block's read replicas. A half has 64,768 KiB. Fitting the union of all placements certifies hits. Overflowing both sides on a deterministic cold traversal certifies repeated misses under the assumed LRU rule. A contiguous split of the 148 SMs is reported as a control alongside even and odd SMs. Partial residence can cause a different schedule. In this case the output explicitly withholds the forecast.

The extra copies changed four of the 560 previously timed inputs. All four improved on both boards, but the model still underestimates 559 of the 560 on each board even against the shortest retained duration. Treat every time as a hypothesis. A blind test on another 1,134 inputs has been specified before taking those measurements.

## Rebuild the earlier simulator

The WebAssembly binary was built from `review/halves/fast/build/vector.c` with clang and LLD 23.1.3, revision 0d261d1ca552c95a8f007e061c787ac7132fbcbc. In `review/halves/fast/` run

```sh
clang --target=wasm32 -std=c11 -mbulk-memory -msimd128 -nostdlib -O3 -Wall -Wextra -Werror -c build/vector.c -o vector.o
ld.lld -flavor wasm --strip-all --no-entry --export-memory vector.o -o check.wasm
cmp check.wasm web/vector.wasm
```

The binary digest is `473dca4f76af9ba09d653e1956cdd3e786f89def5cbddae04814c7d717563c0a`. SHA-256 for every supplied file except the digest list itself is in `digests.json`.

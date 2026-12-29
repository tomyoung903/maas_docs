# Two blocks sharing one matrix engine

Run these commands in the extracted directory. Python 3.10 or newer can check the recorded schedules on a CPU with just the standard library. The last three commands also require Lean 4.37.1, leanc and a POSIX environment. No GPU is needed.

```sh
python3 -BS cluster_replay.py
python3 -BS cluster_replay.py --proof
python3 -BS cluster_replay.py --example --cross
python3 -BS cluster_replay.py --all --cross --jobs 4
```

The short check verifies file hashes and recomputes ten representative schedules in Python. A full run compiles the Lean programs in a temporary directory, recomputes all 224 schedules and checks every issued event against the archived hashes. The cross check uses the untimed operands and order within each warp, recomputes global issue order and completion times, and verifies each grant and address layout. It does not re-decode all instruction operands. Four mutations remove a copy, a completion or a paired commit and must fail. Budget several minutes. The observations are used for comparison only. Integrity checking includes the observations file.

## Programs

- 24 is [FlashInfer MXFP8 matrix multiplication](https://github.com/flashinfer-ai/flashinfer/blob/63fc08d161e2e1fc0627d95c28ddc8fcd6ff60bd/flashinfer/gemm/kernels/dense_blockscaled_gemm_sm100.py). The shape is 32 × 2,048 with a reduction over 4,096 terms. Eight pairs each execute a 256 × 256 tile. The two rank-local blocks of six warps issue input copies against a barrier on the first rank. Some service can be reported before the expected byte count arrives. Each of the 32 input slices has 68,608 bytes of obligations, including both copies of a multicast scale tile. The first rank issues 128 matrix instructions. The two ranks store in reverse column order. Request bytes may be clipped to the allocated region or charged in full. Both variants account for the same full shared tile.
- 0 is [vLLM multi-head latent attention](https://github.com/vllm-project/vllm/blob/5443de9e975463966b139b7d0432f074b3f0cfc2/csrc/attention/mla/cutlass_sm100_mla/kernel/sm100_fmha_mla_tma_warpspecialized.hpp). Sixteen sequences each have 128 heads, one query, a depth of 576 and 512 output features. Each pair processes 48 live positions in a tile of 128, using two of the four allocated 64-entry pages. The page table is consecutive. Each block has eight warps. The leader issues 36 score and 16 value instructions. Two output passes write each of 128 log-sum-exp words twice from the same thread. Each of 32,768 main output words has a single owner per pair. The payload values themselves are outside the check.

## How to read the inputs

The numbered text programs give virtual instructions in program-counter order, guard, output register count, outputs and sources. A virtual source encodes the register or literal in its upper bits and a modifier in the two low bits. The cost files give a resource group, service amount, operand size and compiler scheduling bits. The layouts contain anonymous object extents. Address layout 1 permutes the virtual bases and preserves alignment. No binary, GPU identifier or system path is needed.

The original attention projection omitted the branch table. The public wheel and cubin digests, file offset and table targets are in provenance.json. All 7,760 predicate, opcode and argument tuples matched. Sixty compiler scheduling fields differed. The replay keeps the captured control fields. Assuming the same three dispatch destinations is still a premise. The first two targets execute on this particular input. The projection uses ordinary finite arithmetic, omits data-only predicates on selected floating-point instructions and propagates unknown results. Unresolved control or address operands cause rejection. The initial peer allocator state, first lane election, layout bindings and lack of later work assignments remain assumptions.

## Timing hypotheses

Each pair has two SMs. Each SM has four issue ports. A warp uses its local index modulo four. Earliest readiness wins, then oldest issue time and lowest warp index. A ready probe can fail and execute the actual fallback path or be held until its condition becomes true. Both choices are simulated. Memory requests can either consume the streaming HBM budget or finish locally. Stack requests and repeated sector accesses count again. The paired blocks are simulated individually and identical pairs run in lockstep. The number of copies never exceeds the available SMs.

The geometry assumes 148 SMs at 2,032 MHz, 7,680 bus bits and a 3,996 MHz memory clock. Divide the [HGX B300 sparse peaks](https://www.nvidia.com/en-us/data-center/hgx/) of 72 PFLOP/s for FP8 and 36 PFLOP/s for BF16 by eight GPUs and two for dense operation. Each pair shares two SM fractions of that rate. Ceiling to ticks gives 141 for one MXFP8 matrix instruction and 36 or 71 for the two BF16 instruction shapes. Tensor reads use 512 bytes per SM tick. Shared, bulk-copy and scale service use 128 bytes per tick on the modeled paths. No fitted coefficients, dispatch delay or additional cache latency enter these estimates.

## Scope of the proof

PairLaw covers peer addresses, barrier accounting, generation identity and reverse store coverage. MlaLaw covers ordered completion frontiers, the wait condition for older groups, write-only residual barriers, output ownership and the useful matrix fraction. They are statements about the given rules. The proof neither certifies the compiler translation nor establishes real hardware progress, resource rates or universal optimality. The empirical comparisons are retrospective.

Each log begins with total ticks, rounded nanoseconds, per-pair issue count, whole-grid request bytes and failed probes per pair. The last three fields for 24 give per-instruction matrix ticks, final matrix completion and final bulk-copy completion. For 0 they give matrix count, final matrix completion and total matrix FLOPs per pair. Event rows hold warp, program counter, present and enabled masks, channel, generation, issue, completion, next eligibility, requested bytes, service end and operand details.

The script checks every file listed in SHA256.json before execution. To run on another machine, transfer the whole directory including the step subdirectory and the two numbered program directories.

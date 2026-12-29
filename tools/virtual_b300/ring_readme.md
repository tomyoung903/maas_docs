# Two FP8 kernels on a virtual B300

Extract the directory, then run the following commands from it. The first checks the saved schedules with ordinary Python 3.10 or newer. Rebuilding the Lean machine needs Lean 4.37.1 with leanc and a POSIX environment. No GPU, third-party Python packages or network access are needed once the tools are installed.

```sh
python3 -BS ring_replay.py
python3 -BS ring_replay.py --proof
python3 -BS ring_replay.py --example --cross
python3 -BS ring_replay.py --all --jobs 4 --cross
```

The full command builds proofs and interpreters in a temporary directory, compares the resulting trace hashes for all 256 executions, checks each schedule independently in Python and tests three intentionally broken copies. Several minutes and about 1 GiB of free temporary space are useful. The short example covers the first block of both programs on every timing scenario. Hardware observations are scored last.

## What the interpreter reads

Directory 31 holds the FP8 matrix multiplication with row and column scales. Directory 39 holds the version with separate scales for each 128-term chunk. Both use unit scales, small signed integer operands representable in FP8 E4M3, FP32 accumulation and BF16 output. Each compact text program lists one lowered instruction per original program counter with its predicate, destinations and sources. The pricing input gives resource family, demand, operand width and compiler control fields. All addresses are virtual. The decoder, tensor-map bindings, lane layout and ABI remain premises. Neither the compiler nor a GPU binary is included.

The static geometry files contain 148 SMs, a nominal 2,032 MHz SM clock, 7,680 memory bus bits and a 3,996 MHz memory clock. The matrix service assumption is the published HGX B300 sparse FP8 rate of 72 PFLOP/s divided by eight GPUs and two for dense work. This gives 18 or 36 ticks for a 64 × 64 × 32 or 64 × 128 × 32 matrix operation. TMA service assumes 128 bytes per tick per SM on a distinct path. The TMEM read assumption is 512 bytes per tick. No propagation, dispatch or initial queueing delay is added. Register allocation uses one budget of 65,536 32-bit registers per SM. These idealized service rules are hypotheses. No coefficient is fitted to GPU timings.

## Scope

Each launch has 16 single-block placements with identical issue shapes in this model. A lockstep cohort makes requests together. A first allocation of tensor memory succeeds, and no later work ticket arrives. The active path is determined by integer register operations, warp votes, branches, scoreboard fields, barriers, pending bytes, queue completions, allocation and time. Immediate polling can fail. The alternative parks at the check. Both compare streaming global traffic to local service. The scale program includes lane-interleaved stack requests. Unknown values can be spilled on a dead path. The checker rejects reloading those locations.

The Lean proofs establish rules for phase completion, circular slot identity, register demand, exact mathematical partial sums, fixed-order queueing and a conditional upper bound on extra delay. The last result in RingBudget applies to program 31 only. RingBill recomputes its ledger from issued operations. It permits charging every listed transfer, memory-port and matrix service again on an otherwise fixed path. It says nothing about a different dependence graph, new resource costs or other paths. The numerical payload of the silicon tensor engine and the full compiler translation are outside these proofs. The comparisons are retrospective.

The eight representative logs begin with total ticks, nanoseconds, issue count per block, requested bytes for the grid, unsuccessful probes, ticks per matrix operation, final matrix completion and final copy completion. An event row gives warp, program counter, present and active masks, channel, generation, issue, completion, next eligibility, request bytes per block, port release and operand details. The independent Python checker starts with each warp’s sequence of events. It checks scheduling separately. It does not independently interpret every source instruction.

## Sources

- [NVIDIA HGX platform](https://www.nvidia.com/en-us/data-center/hgx/)
- [NVIDIA PTX ISA, tensor matrix instructions](https://docs.nvidia.com/cuda/parallel-thread-execution/index.html#tcgen05-instruction-descriptor)
- [CUTLASS descriptor fields](https://github.com/NVIDIA/cutlass/blob/main/include/cute/arch/mma_sm100_desc.hpp)
- [CUTLASS warp specialization](https://github.com/NVIDIA/cutlass/blob/main/include/cutlass/gemm/kernel/sm100_gemm_tma_warpspecialized.hpp)

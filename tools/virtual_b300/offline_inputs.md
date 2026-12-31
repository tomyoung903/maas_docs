# Predict kernel time from an sm_103 CUDA binary

This is a CPU tool. It reads one compiled kernel and a launch description. It never creates a CUDA context, opens a cluster connection or sends your file anywhere. The same two virtual clocks run in the browser. No measured kernel time, calibration coefficient or kernel name is available to those clocks.

## Quick start

Extract this archive, enter the directory and use Node.js 22 to replay the first anonymous program. No compiler or NVIDIA tools are needed for this step.

    node simulate.mjs --from programs/00.txt
    node simulate.mjs --from programs/00.txt --javascript
    node verify.mjs

The first example is an FP32 add on a 592-block grid, with four warps per block. Each lane reads two floats and writes one. The model issues 40,256 warp instructions and transfers 909,312 bytes. The two clocks return 147 and 54 ns. These are virtual times under different assumptions.

## Compile a new input on a CPU

Use Linux, a C++20 compiler, Python 3.11 or later with assertions enabled and CUDA 13.2 cuobjdump and nvdisasm on PATH. We used CUDA 13.2.51 tools. To build the example image from source, also install nvcc. The supplied C++ programs need no CUDA headers. Use only binaries you trust, as with any disassembler or local compiler.

    sh build.sh
    mkdir -p work
    python3 -BSu predict.py example_set.cubin --list
    python3 -BSu predict.py example_set.cubin add32.json --output work/add32.txt
    node simulate.mjs --from work/add32.txt --detail

For your own input point the first argument at one standalone sm_103 cubin, replace the function name in add32.json and provide the actual grid, block, shared memory and parameter list. Use the symbol exactly as displayed by --list. Provide a launch JSON as the second argument. Use --lower-only to export a text program without running the virtual clocks. No CUDA driver is needed. The separate simulator packaged with the archive browser also supports --list and --all for the historical workload set. Only --from is intended for this small kit.

The JSON uses three positive integers for each of grid and block. Supply complete warps, with at most 1,024 threads per block and 2²⁷ threads per launch. The optional dynamic field gives user-requested shared bytes in addition to the compiled function's static allocation. The reserve is handled once.

* Each entry of args describes the corresponding parameter slot. A scalar is an unsigned 32-bit or 64-bit integer bit pattern, as required by the slot.
* A pointer uses `{"bytes":303104}` for an independent allocation with a synthetic aligned base. Use `{"bytes":303108,"offset":4}` for a four-byte shift into a larger allocation. The byte count includes that shift.
* To refer to the allocation of an earlier argument, use `{"alias":1,"offset":4}`. Indices start at zero. The offset is from the allocation base. The alias affects the footprint counts. It does not certify memory safety, freedom from races or that two calls have identical cache behavior.
* Global addresses are checked against virtual ranges. Code that uses the high address bits as data, pointer differences between allocations, or layout features beyond these alignment assumptions needs additional modeling. There is no tensor payload in the simulator.

The output contains launch resources, counts and a digest of the exported program. `work.requested` counts bytes requested by active lanes. Loads and stores count 32-byte sectors per warp instruction. Unique sectors count distinct addresses touched throughout the launch. `clock.bytes` is the sector traffic of the timing program. Streaming sends those requests to a shared link. Local service omits the shared transfer. Neither clock models the actual cache contents or a guaranteed bound. `clock.stream` and clock.local are integer nanoseconds. `clock.ticks` and clock.localTicks are the corresponding virtual ticks. No host submission time is added.

## What is modeled

The disassembler supplies the instruction stream, control words, registers, parameter offsets and static shared size. The integer interpreter follows branches, predicates and address expressions. It either resolves those decisions or stops. A partial exit is accepted when all scalar paths in a warp are prefixes of a common path, every loss of lanes follows an exit, and no unsupported collective follows that split. Every enabled lane is checked for each memory access. Shared accesses count distinct words per bank and merge reads of the same word. The model uses the busiest of the 32 banks.

The simulator groups identical anonymous streams by warp and block. Under the arithmetic occupancy law the next group is admitted after a complete wave drains. A 148-SM virtual device has four issue ports per SM. The header in each program gives 2,032,000 kHz, a 7,680-bit memory interface and 3,996,000 kHz. The fixed pipeline and issue rules are visible in the source. They are hypotheses about timing. Finite agreement with hardware cannot establish universal correctness or kernel optimality.

The supported subset excludes clusters, arbitrary reconvergence, indirect control flow, nonzero stack or local memory, unsupported memory instructions, data-dependent addresses and many tensor instructions. Only full-block synchronization on barrier zero is supported. The tool is intended for ordinary, correctly launched kernels in this subset. A successful export verifies the internal model checks, without proving that every assumption behind the compilation is satisfied.

ExitRoute.lean proves that the terminal-exit test gives exactly the requested per-lane projections and never reactivates an exited lane. It also checks the aligned and shifted scalar sector rules. These are local mathematical properties. The proof trusts the supplied routes and instruction interpretation. For the packing theorem see the separate capacity proof kit.

## Rebuild and verify

    nvcc -cubin -O3 -arch=sm_103 examples.cu -o work/example_set.cubin
    cmp example_set.cubin work/example_set.cubin
    python3 -BSu test.py work/example_set.cubin
    python3 -BSu examples.py work/example_set.cubin
    python3 -BSu blind.py work/example_set.cubin work/rebuilt
    cmp predictions.json work/rebuilt/predictions.json
    lean ExitRoute.lean

The CPU tests cover 220 accepted and 85 rejected inputs and check both clock implementations. Rebuilding all 96 forecasts can take several minutes. Compiler versions can change the binary. The published comparison uses exactly the image named by the digest inside predictions.json. The WebAssembly module can be rebuilt with `sh build_pipeline.sh work/new.wasm` using the Clang and LLD tools provided with Lean 4.37.1.

## A prospective test of the compiler

The 12 short examples are hand-written controls for this experiment. They are separate from the open-library workload set. Each receives eight launch settings. Four blocks per SM, one full wave, the last dynamic byte count that keeps that capacity, one byte more, the same rounded allocation with another 127 bytes, a larger body, the same body with shifted inputs, and a final larger grid. The 96 descriptions produce 72 distinct anonymous programs. Within each kernel, two pairs have identical encoded programs. The inputs and both point predictions were frozen before measurement.

Only the program, launch descriptions and measurement protocol go to the device. The timing predictions stay on the CPU. The protocol checks the entire output against a separate tensor reference, verifies guards and unchanged inputs, checks parameter equality for a serial graph with 24 kernel nodes, and measures five graph runs with per-kernel timestamps. The main statistic is the median of five medians, each taken over the final 20 kernel durations in that graph. A separate CUDA event time divides the median of nine whole-graph timings by 24. The first kernel is also reported. Comparisons within 3% of the faster time count as ties.

The device script is provided for inspection. Its environment-specific access guard is omitted. It is not needed for any CPU command above. The seal lists its digest only. The local file manifest and digests permit checking reproducibility and accidental changes. They do not authenticate a third party or prove the time of creation.

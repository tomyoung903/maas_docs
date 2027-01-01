# The missing time on small B300 grids

This is a CPU-only replay of a specific four-warp execution model. The problem is to give read latency and routing every opportunity to explain a discrepancy, then find the part of the discrepancy they cannot explain. There is no timing fit. The remaining gap is a lower bound on the mismatch for the stated comparison. It does not measure launch overhead.

## Results

* For dispatcher D with 1 through 148 blocks, there is at most one block per active SM. The release covers 104 anonymous instruction paths, eight instruction laws and every integer grid size in this range. Identical compiled step lists share work. There are 554 distinct lists and 123,136 indexed grid and rule choices.
* For each list, the model can finish on **every integer tick** from its all-294 endpoint through its all-434 endpoint and on no other tick. Each load may independently choose L2 or L2 followed by HBM and a response floor between 294 and 434 ticks. This deliberately includes combinations that no single cache could produce. The model respects FIFO order across issue ticks. Ties may change the queue history. They cannot extend the time interval.
* On 100 paths the width is 140 ticks. Four GELU backward paths have a second load wave. Their widths are 280 or 271 ticks. A common delay increase of p ticks moves a one-wave clock by p. If the second wave adds t ticks above 294, the shift on a two-wave path is p + max(0,t-k). The hidden part k is 0 or 9. A common delay and a fixed extra cost are therefore indistinguishable on the single-wave paths alone.
* The shortest discrepancy between the slowest model and any retained measurement is 807 ns on board A and 749 ns on board B. These bounds are attained, respectively, at mish-16x4096 and mish-37x1024 with Scalarpack. The comparison uses 140 archived inputs on each board, with 21 samples each. All eight laws are included. The preselected Pipe rule alone misses by at least 827 and 769 ns. The 243 named prospective inputs have predictions only.
* Even a common nonnegative offset plus any independently chosen value in each Pipe interval cannot put every board B median within 3%. One pair forces a worst error of at least 1/32. The lower bound is attainable in this relaxation. At 3%, the 148-block lerp_tensor case needs at least 918.64 ns, while 37-block mish allows at most 915.12 ns. At 3.125% both allow 917 ns. The exact obstruction disappears when using entire sample ranges. This is a sensitivity check, with no fitted offset in the model.

## Reproduce

Unzip into an empty directory on Linux. The default check uses Python 3.11 or later and the standard library. The other options use Node.js 22, a C++20 compiler named g++ and Lean 4.37.1. Run from the extracted directory.

    python3 -BSu run.py
    python3 -BSu run.py --node
    python3 -BSu run.py --replay
    python3 -BSu run.py --fresh --resume

The first command checks the manifest, rebuilds the anonymous lists, generates 147 Lean input and certificate modules in a temporary directory and compares them byte for byte, regenerates the analytical endpoints and checks the archived scores. The JavaScript tests visit all 123,136 indexed grids at both endpoints, test the four critical store patterns, and simulate mixed delays on 1, 73 and 148 blocks with the standard and reversed queue tie orders. They also check the model against archived timings and all 54 offset certificates.

The replay option compiles the chronological simulator with assertions enabled. It schedules every instruction and checks the recorded register sources in order. It also applies an explicit per-read choice function to the same simulator and rebuilds the mixed-delay results. The fresh option compiles 167 Lean modules and rechecks their proofs with leanchecker. Use --lean for compilation alone. The resume option reuses intermediate files only when their content, input dependencies and compiler version match. The extensive checks can take many minutes. No GPU, network, service or Python package is needed with the specified toolchains installed.

## How to inspect the model

The inputs folder contains the unnamed programs and timing rules, then a separate mapping to workloads and the archive. The five instruction fields are resource index, operation kind, base issue duration, control word and target class. The target class is one-based, with zero meaning no replacement. See build/TransferRules.md for the six target classes. The control word encodes issue spacing, a result barrier, a service barrier and a mask of barriers to wait for. Bits 0 through 3 give spacing with a minimum of one. Bits 5 through 7 and 8 through 10 name barriers. Bits 11 through 16 select the waits. The projection retains the input dependencies for a separate check. The final store and exit are fixed. One request is 512 bytes.

web/sim.mjs exports compile(source, rule) and simulate(program, blocks, policy). The policy takes the zero-based SM, local warp and read index. It returns an object with an integer delay and a boolean miss. The optional constant shortcut requires the uniform policy constructor. The returned packet list includes issue ticks, queue service ticks and the ready time of every read. The finish uses integer ticks at a nominal 2,032 MHz. Conversion rounds up once to nanoseconds. From the extracted root the following example runs without data from either board.

    node --input-type=module <<'JS'
    import fs from 'node:fs'
    import {compile, simulate, randomChoices, endpoints} from './web/sim.mjs'
    const data = k => JSON.parse(fs.readFileSync('inputs/' + k + '.json'))
    const p = compile(Object.values(data('programs'))[0], data('constants').pipe)
    const run = simulate(p, 73, randomChoices(923))
    console.log(run.tick, run.nanos, endpoints(p,73))
    JS

## Why the reduction works

Each SM has four local warp partitions and a common memory issue port with tick spacing four. The distributor admits four blocks per tick until it runs out of blocks. Read readiness is the later of the response floor and exact service completion. The local first-wave read offers are checked against the port order. The global first wave has at most 1,776 requests. A conservative service bound of 241 ticks suffices. On paths with a second wave the first phase clears before it, and the second wave has at most 592 requests with an 81-tick service bound. Both bounds are shorter than the minimum response floor. The proof also checks separation from the stores.

After removing the first local store time s, the four endpoint stores are at [0,A,B,C]. The possibilities are [0,4,8,12], [0,12,16,20], [0,8,16,20] and [0,8,12,16]. With n blocks the endpoint in ticks is s plus the maximum of the following two quantities.

    C + 4 + floor((n-1)/4)
    A + ceil((48,719,232 + 146,050,000 × (3n + max(n-4A,0))) / 1,077,046,875)

The first term covers local drain. The second counts every store still to issue at tick A, including those on that tick. Among subsets of normalized store checks that retain the local condition and work for every grid size in the stated range, {A} is the unique least subset for a profile. Across profiles the least common subset is {4,8,12}. Removing a critical check has a concrete counterexample. These subsets concern the two endpoints. Mixed reads can change the store pattern. The simulator services those stores directly.

## What was proved

* ShortWarp, ShortStatic, ShortFront, Parallel, ShortDynamic, ShortRanks and UniformReads check the local interpreter, the order of the first requests, the possible reordering of a dependent read, and the two families of endpoint constructions.
* ShortQueues, FirstReads, GridStores, ShortProfile and ReadEnvelope check exact rational service and necessity and sufficiency of the store tests.
* AllSmall checks the compiled records. Possible proves the exact set of attainable clocks for the defined Invocation relation. SmallPanel proves the sharp comparison for the literal archive rows.
* OffsetTest and OffsetPanel prove optimality for the 54 interval diagnostics from their row lists. Each positive lower bound has a conflicting pair. Each upper bound has one offset that passes every row. The reported ranges use the earliest and latest samples or a sensitivity expansion of 32 ns at each end. The shared offset is applied after nanosecond conversion. This continuous relaxation can include values between physically attainable timings.

The Lean proofs concern this model and literal data. They do not certify the source-to-instruction projection, the observational accuracy of the inputs, equivalence of the external programs to the Lean semantics, or the physical B300 scheduler, service rates, cache behavior, latency guarantees or nominal clock. The generated inputs and repeated replays provide separate checks of the implementation. External checks and repeated runs do not establish completeness for arbitrary kernels. See build/Plan.md for the fixed scope and summary/report.json for every score.

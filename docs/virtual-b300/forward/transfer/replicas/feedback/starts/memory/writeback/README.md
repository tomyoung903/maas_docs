# Can elapsed time reveal delayed stores?

Eight virtual chips simulate the same two untimed GPU programs. A second, simpler model asks what can be learned from ideal clean fills after a controlled write. No hardware timing for these particular tests is used. No coefficient depends on an operator or a measured runtime.

## Run the checks offline

Use Python 3.11+ and Node.js 22+ in the extracted directory.

    python3 -BSu verify.py
    python3 -BSu verify.py --fresh --compile
    python3 -BSu verify.py --search
    python3 -BSu verify.py --run both --workers 2

The default verifies the digests, reconstructs the pressure tables and timing witnesses, tests the calculator, and checks the ledgers of the archived runs. The fresh check requires Lean 4.37.1 and leanchecker. Rebuilding the two WebAssembly modules uses Clang and LLD 23.1.3 for wasm32. Both binaries must match. Search and full replay require a C++17 compiler, tested with GCC 13.3. Search checks the minimum contiguous experiment twice. Full replay recomputes every run via the batched and chronological schedules, then checks every record against its digest. Use --run pre or --run precheck to request just one schedule. All comparisons are local. No CUDA device, credential, model weights or network access are needed.

## Two 12-launch forecasts

The inputs are FP16 addcmul (11,777 blocks) and BF16 fmax (16,192 blocks). See build/Writeback.md for the policy definitions, prior assumptions and reference links. See build/Sources.md for the read side. The separate stress case puts dirty lines everywhere, including after the read-only preparation. The other deferred policies start with clean lines. Policies 2 and 4 are identical here. Avoid treating the stress case as a prediction of actual dirty occupancy.

For a given program and policy, sum the four cycle counts and multiply by 125/1016 to get ns. The nominal clock is 2032 MHz. summary/pre.json records all sums and hashes. summary/pre-detail.json records each run. Its ledgers count starting dirty lines, full-line stores, dirty evictions, proactive cleans, overwrites of dirty lines, ending dirty lines, writes sent, and the most writes sent by one instruction. Each line is 128 bytes. Writes sent can include values stored before this launch.

At exactly 2032 MHz with no added delay and ±32 ns per reading, each of three groups admits one complete 24-reading record shared by all its members. The first fmax reading separates those groups. The common records are existence witnesses. Another record could identify more detail. The eight mechanisms and these forecasts are supplemental to the earlier frozen tests.

## Ideal pressure experiment

The model assumes initially clean, disjoint sets with 16 ways. A cap c between 0 and 16 preserves the c newest dirty versions among the resident lines. Clean probes use different, disjoint labels. Recreate the initial state before each probe. Assume one measurable interval equals a known clean baseline plus a common nonnegative delay, 50/2997 ns times the number of dirty victims, and ±32 ns of independent error. This charge is the nominal service time for 128 bytes at 7.67232 TB/s. It assumes every victim extends the observed interval by that amount. Overlap, hidden writes, other traffic, independent offsets, mismatched placement and clock variation can invalidate the model.

The mathematical reference counts zero victims. In a paired implementation this can be a matched run from a clean image with the same reads. The model requires the two clean costs to be known up to a common offset. The clean control must really be clean. A preparation step that changes the rest of the cache or leaves outstanding traffic can violate either condition.

One reading can always be matched by another nonnegative delay. Comparing two predictions after subtracting a shared delay costs up to four times the error bound, so the gap must exceed 128 ns. At the nominal service rate the first integer gap big enough is 7,673 lines. For a fixed mask the difference between two caps never decreases as the probe advances. A zero reference and the last depth capture everything needed for guaranteed pairwise separation. With controllable placement, exactly 7,673 sets with 16 dirty lines and 16 later clean fills in each achieve the minimum of 122,768 dirty lines and 122,768 subsequent line fills.

The earlier mixed preparation uses one read and one store packet per pair. For its eight possible images, a reference and depth 12 distinguish caps 0 through 8 and the pooled range 9 through 16. There is a single compatible 17-reading record shared by all 64 combinations of those upper caps and images. Depths 0 through 11 together can still confuse caps 0 and 1. These claims require synchronized depth in every set.

## Contiguous streams

The simple contiguous design removes the synchronized-depth condition. It assumes four fixed candidate address mappings. First store W consecutive 512-byte packets with tags starting at 2^21+1. Then load Q packets with tags starting at 1. One packet has two home lines in each half. Reads also fill the issuing half, which alternates, for two more copies. An independent mask per set is allowed. If a set receives w writes and q later clean fills, its dirty victims number max(0, min(w,c) + min(q,16) − 16). No launch timing or overlap calculation enters this count.

The objective is minimum W+Q for this order and these two starting addresses with one zero reference and a final reading. This counts bytes of the write/read arm. It excludes the reference, resetting and repeat costs. The alternative hypotheses may use different mappings. To separate 15 from 16, at least 7,673 sets must receive at least 16 writes. To separate 0 from 1, at least 7,673 must receive at least 16 fills. The four mappings require W ≥ 185,407 and Q ≥ 123,894. Two searches then find W = 186,406 and Q = 123,927. They compare 534,027 earlier pairs ordered by total, then W. Each earlier pair within the reduced domain admits a 15 versus 16 ambiguity. Python uses arrival thresholds and cumulative histograms. C++ updates dirty counts directly as it exchanges packets along each budget. Lean checks the separation tables supplied to it. The search and the assumptions about how labels map to sets are outside the Lean proofs.

This minimum leaves only 0.01134 ns beyond 128 ns. A more tolerant diagnostic uses 128 MiB of stores and 96 MiB of reads. The narrowest gap is then 35,428 lines. Actual device behavior may violate the ideal pressure law. A successful fit would still fall short of identifying hardware implementation details.

## Proof boundary

DirtLedger, PrepareMask, LimitSweep and VictimCurve prove conservation, the preparation mask update, the eight-line projection for disjoint labels and properties of prefix evictions. PressureTime, PressureRows and PressureOptimal prove the discrimination threshold and sharp resource minimum for controlled placement. ProbeBins and ProbeCases verify the specified integer witnesses against the tabulated inputs. Python regenerates the tables from the archived records. The C engine and independent C++ replay are not formalized. The tests establish properties of these stipulated virtual machines.

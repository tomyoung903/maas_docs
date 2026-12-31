# Virtual B300 · archived kernel simulator

This is a CPU experiment. It has no fitted timing factors. You do not need an NVIDIA card or a database. Execute the following commands after extracting the files to one folder.

## Run one case

Use Node.js 22 with no dependencies.

    node simulate.mjs 0
    node simulate.mjs --list
    node simulate.mjs --dump 0 > input.txt
    node simulate.mjs --from input.txt

The last command accepts a virtual machine program. It has no access to the chart selection or to the recorded durations. The other commands use index.json and a program library to reconstruct the complete anonymous schedule. The SHA-256 digest is checked before execution. The charts and recorded durations in rows.json are outside the prediction path. You can also edit a dumped file. Keep its dimensions consistent. The parser checks the structure, without certifying that the modified instructions arise from CUDA. Only use trusted files.

In a warp program the B record gives SM count, core frequency in kHz, memory interface width in bits and memory clock in kHz. K gives warps per block, grid size, path count, wave count and optionally cluster width. For each P path, the following instructions give pipe, operation kind, demand, transferred bytes and control word, with a protocol action on clustered paths. W starts one wave. Each G gives its multiplicity in SMs and an ordered list of path IDs. The optional cluster protocol uses remote deliveries. The memory pipe also handles zero-fill copies without sending payload across HBM. The simulator returns each wave to reset. It shares computations only when the entire path dictionary, wave and service rule match.

A T record gives rows, output columns, reduction length, tile height and width, SMs per cooperative operation, group size, pipeline stages, scale mode, persistence flag, reduction step, direct-store flag, transposition flag and grid size. It calls the panel machine with 148 SMs and no retained input panels. The local alternative uses its ideal pipeline span.

An A record uses a compressed description of one or two attention launches. D encodes a pair of cooperating blocks and an explicit wait loop for MLA. R selects compressed bundles of 16-warp row paths. To inspect those encodings see compressed.mjs, paired.mjs and selection.mjs. The operating point is held fixed across inputs. A larger library import can take a few seconds.

## Cross-check all 6,052 programs

    node simulate.mjs --all > output.jsonl
    python3 -BSu audit.py output.jsonl

Node executes the two clocks for all 6,052 inputs across 44 operators. The streaming clock sends every declared external request through a shared link. The local alternative uses internal service alone. Both assume the nominal 2,032 MHz core. Multiplicities, dependency assumptions and workload summaries are part of the model. This is a comparison on previously available data, including paths that depend on assumed masks and addresses. It is separate from the prospective trials.

This release includes all 255 [attention](https://tomyoung903.github.io/maas_docs/virtual-b300/attention/), 202 [MLA](https://tomyoung903.github.io/maas_docs/virtual-b300/decode/) and 201 [top-k](https://tomyoung903.github.io/maas_docs/virtual-b300/rank/) programs. The top-k shapes use replacement data because their original random inputs were lost. Their results remain separate from the main score.

The default runner uses a local, import-free WebAssembly module for eligible paths. Add --javascript to run the alternate implementation, --detail for launch-level output where available, or --shard 0/4 through --shard 3/4 to run disjoint subsets. To check a sharded run, concatenate the JSON lines and sort numerically by id first. The full default run took 34 minutes on our test CPU. CPU speed matters. The optional JavaScript-only pass can take several hours. Rebuild the accelerator with sh build_pipeline.sh rebuilt.wasm using the clang and ld.lld included with Lean 4.37.1.

PrivateReplay.lean explains one acceleration. An independent local computation can be advanced until the next event that uses the shared memory link if it changes only private state and does not make the next request earlier. Under its stated ordering, termination and determinism premises the transformation preserves the sequence of shared grants and final state. That proof concerns an abstract transition system. It does not verify a C compiler or say that actual hardware follows the same priority rule.

## Check the evidence

Use Python 3.11 or later. The second command also needs Lean 4.37.1 on PATH. Neither command requires Node.js.

    python3 -BSu audit.py
    python3 -BSu geometry_lean.py . 2

The Python check verifies file digests and regenerates the Lean statements from rows.json, including all the samples. It checks byte equality of the uncompressed programs for the collision test. The final number in the Lean command controls parallelism from 1 to 8. The proof uses ordinary kernel reduction.

rows.json is indexed from zero by id. The parameter pair t,d names the two benchmark dimensions, which have operation-dependent meanings. source is a collection batch from 0 through 7. Each row has 21, 31 or 41 positive sampled durations in integer nanoseconds sorted by time, plus the two virtual times. ng counts the kernels. For the 34 two-kernel attention graphs one duration covers the entire GPU interval. Every shape has the same weight in the reported mean absolute percentage error. The relative error divides by the observed duration. The macro average gives each operation one vote.

ArchiveTiming.lean checks a median by partition into equal lower and upper halves. It bounds sums of exact ratios by summing downward-rounded values at a scale of 100,000,000 and allowing one extra unit per row. ArchiveCombined.lean combines 67 batches. Each entry in totals.json gives row count, sample count, scaled streaming and local error sums, the lower and upper scaled sums over all integer times in the observed ranges, counts below the median, below all trials, above all trials, and within 10% of the median. The bounds describe these recorded ranges. They do not give a confidence interval for new trials.

ProgramGap.lean and GapNumbers.lean test how much information is lost when two launches have the same virtual program. A deterministic, state-free predictor must give a group of equal byte strings one clock. Even if every group can choose an arbitrary rational number, the tolerance bands for its rows must intersect. Pairwise overlap is both necessary and sufficient. We check singleton medians and an optimistic relaxation that permits any duration in each range. gap.json records numerators, denominators and every pair with disjoint ranges. The result limits that representation. We never substitute an inferred clock for a virtual time. The proof takes group membership and duration literals as premises. File comparison and extraction from the original profiler are outside Lean.

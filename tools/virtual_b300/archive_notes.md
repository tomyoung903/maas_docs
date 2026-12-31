# Virtual B300 · archived kernel simulator

This is a CPU experiment. It has no fitted timing factors. You do not need an NVIDIA card or a database. Execute the following commands after extracting the files to one folder.

## Run one case

Use Node.js 22 with no dependencies.

    node simulate.mjs 0
    node simulate.mjs --list
    node simulate.mjs --dump 0 > input.txt
    node simulate.mjs --from input.txt

The last command accepts a virtual machine program. It has no access to the chart selection or to the recorded durations. The other commands use index.json and programs.json to select and decompress one schedule. You can also edit a dumped file. Keep its dimensions consistent. The parser checks the structure, without certifying that the modified instructions arise from CUDA. Only use trusted files.

In a warp program the B record gives SM count, core frequency in kHz, memory interface width in bits and memory clock in kHz. K gives warps per block, grid size, path count, wave count and optionally cluster width. For each P path, the following instructions give pipe, operation kind, demand, transferred bytes and control word, with a protocol action on clustered paths. W starts one wave. Each G gives its multiplicity in SMs and an ordered list of path IDs. The optional cluster protocol uses remote deliveries. The memory pipe also handles zero-fill copies without sending payload across HBM. The simulator returns each wave to reset. It shares computations only when the entire path dictionary, wave and service rule match.

A T record gives rows, output columns, reduction length, tile height and width, SMs per cooperative operation, group size, pipeline stages, scale mode, persistence flag, reduction step, direct-store flag, transposition flag and grid size. It calls the panel machine with 148 SMs and no retained input panels. The local alternative uses its ideal pipeline span.

## Cross-check all lightweight programs

    node simulate.mjs --all > output.jsonl
    python3 -BSu audit.py output.jsonl

Node executes the two clocks for 5,394 inputs. The streaming clock sends every declared external request through a shared link. The local alternative uses internal service alone. Both assume the nominal 2,032 MHz core. Multiplicities, dependency assumptions and workload summaries are part of the model. This is a comparison on previously available data, including paths that depend on assumed masks and addresses. It is separate from the prospective trials.

The other 658 inputs have numeric predictions in rows.json. They use larger machines with separate packages for [attention](https://tomyoung903.github.io/maas_docs/virtual-b300/attention/), [MLA](https://tomyoung903.github.io/maas_docs/virtual-b300/decode/) and [top-k](https://tomyoung903.github.io/maas_docs/virtual-b300/rank/). The 201 archived top-k shapes use replacement data because the original random values were lost. Their comparisons are kept separate from the main score. This package checks the arithmetic of these 658 rows without resimulating them.

## Check the evidence

Use Python 3.11 or later. The second command also needs Lean 4.37.1 on PATH. Neither command requires Node.js.

    python3 -BSu audit.py
    python3 -BSu geometry_lean.py . 2

The Python check verifies file digests and regenerates the Lean statements from rows.json, including all the samples. It checks byte equality of the uncompressed programs for the collision test. The final number in the Lean command controls parallelism from 1 to 8. The proof uses ordinary kernel reduction.

rows.json is indexed from zero by id. The parameter pair t,d names the two benchmark dimensions, which have operation-dependent meanings. source is a collection batch from 0 through 7. Each row has 21, 31 or 41 positive sampled durations in integer nanoseconds sorted by time, plus the two virtual times. ng counts the kernels. For the 34 two-kernel attention graphs one duration covers the entire GPU interval. Every shape has the same weight in the reported mean absolute percentage error. The relative error divides by the observed duration. The macro average gives each operation one vote.

ArchiveTiming.lean checks a median by partition into equal lower and upper halves. It bounds sums of exact ratios by summing downward-rounded values at a scale of 100,000,000 and allowing one extra unit per row. ArchiveCombined.lean combines 67 batches. Each entry in totals.json gives row count, sample count, scaled streaming and local error sums, the lower and upper scaled sums over all integer times in the observed ranges, counts below the median, below all trials, above all trials, and within 10% of the median. The bounds describe these recorded ranges. They do not give a confidence interval for new trials.

ProgramGap.lean and GapNumbers.lean test how much information is lost when two launches have the same virtual program. A group of equal byte strings must receive one clock. Even if every group can choose an arbitrary rational number, the tolerance bands for its rows must intersect. Pairwise overlap is both necessary and sufficient. We check singleton medians and an optimistic relaxation that permits any duration in each range. gap.json records numerators, denominators and every pair with disjoint ranges. The result limits that representation. We never substitute an inferred clock for a virtual time. The proof takes group membership and duration literals as premises. File comparison and extraction from the original profiler are outside Lean.

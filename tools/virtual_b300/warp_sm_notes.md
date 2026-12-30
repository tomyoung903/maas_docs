# Do the warps separate on every SM?

Extract the archive and run Python 3.10 or newer in its directory. Only the standard library is used.

```sh
python3 -BS sm.py
python3 -BS sm.py --one A 144
python3 -BS sm.py --lean --threads 2
python3 -BS sm.py --deletions
```

The first command recomputes all results and the exact Lean input files. The second checks the proof for the weakest label on board A under the four-unit assumption. The third checks all labels, two at a time. The fourth checks the separate pooled deletion question. The last three commands need Lean 4.37.1 on the path. The full checks can take minutes. The deletion proofs are the largest. Use `--export output` with a new directory name to keep the generated Lean inputs.

## Data

Each board supplied 148 SM labels. Each label separately saw all 496 warp pairs at lengths 64, 192 and 320. Each entry records an SM number and two opening and closing clock pairs relative to the earlier opening. The readings arrays follow the original shuffled schedule. Entries unrelated to pairs are empty here. Nonempty entries are the original digest and zlib-compressed, base64-encoded little-endian signed 32-bit integers. The complete multi-warp records and CUDA program are available in the separate warp replay.

## Assumptions and test

Assume a warp ID uses a fixed resource on the SM for every repetition of the packed multiply probe. There are at most four resources. Each needs at least two issue ticks per operation. Let n be the loop length and s the outer span. Two warps on the same resource need 4n ticks in the two windows taken together. With uncertainty e per clock endpoint, the test forbids sharing if 4n−s > 2e. Longer spans do not imply sharing. The largest positive deficit at each pair, or zero if none, retains every exclusion at any nonnegative radius.

The original evaluation pooled all SMs on one board. The new analysis computes a separate graph per SM. Each assigns ID i to group i modulo 4, up to arbitrary names, as long as the surviving exclusions determine that answer. The independent analysis never transfers an edge between SMs. It first allows any group sizes, then assumes eight IDs per resource. It searches for the last integer radius with a unique answer and returns an explicit different assignment at the next tick. This sensitivity analysis followed collection. The observations are not an estimate of the actual timestamp error.

The Python program uses canonical coloring search. The Lean proof uses a separate decision tree. A clique assigns names to the four resources. Every subsequent test tries all four names. An impossible branch must exhibit a forbidden pair or a ninth member when the size constraint applies. An accepted leaf must match the proposed grouping everywhere. The program checks existence at zero, universal uniqueness at the claimed radius and an admissible different grouping at the next tick. Ten-bit fields encode the 32 × 32 matrix in a natural number. The exporter rejects values outside the encoding. The kernel checks the generated numbers with `decide +kernel`. The general implications use only standard Lean logical axioms. Measurement, extraction and the model assumptions are outside that proof.

## A separate pooled question

At fixed error 0 or 160 ticks, discard any individual pair windows. How many deletions first allow another common grouping on the board? The cost is the number of remaining contradictions for a proposed alternative before deletions. Removing every such window suffices and removing any smaller number fails. The proof distinguishes moving one ID, exchanging two IDs and changing more of the partition. Each witness is a count followed by the moved ID and destination group, or a count followed by two IDs to exchange. No uniform assignment between different boards is assumed. This question is independent of the separate-SM analysis.

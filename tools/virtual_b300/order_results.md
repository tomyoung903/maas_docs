# Which SM will receive each block?

Extract this directory, run `python3 -BSu order_check.py` from it with Python 3.11 or newer and allow about 1 GiB for the expanded records. Add `--lean` with Lean 4.37.1 on PATH to rebuild the proofs and emit 5,609,792 labels from the executable definitions. No GPU or timings are needed for these predictions. The two initial placement vectors are empirical inputs.

## Study design

This archive embeds the original ordering prediction record, including the original scoring functions, and the first experiment's input plan. See ORDER.md. The study uses the logical labels A and B where available. A supplied the earlier exploratory data. All transfer predictions for both chips are fixed by the same pair of label vectors. The trial records include the first launch after setup. All errors on that launch count. It is not a power-on experiment.

* In `residence` the 16 original competitors are scored as preregistered. The later interleaved alternative was designed after seeing A's residence records. Its comparison on those records is retrospective.
* In `order` the primary panel includes all grid sizes from 1 through 2,368 absent at any configuration from the earlier plan. The configuration is 128 threads, no dynamic shared memory. The initial 155-block control is separate. Neither an overlap failure nor a different ending SM removes any grid from a score.
* The two SM observations and two relative timer readings per block are in `<study>-<board>.xz`. After XZ decompression the four little-endian signed 32-bit integers are transposed into 16 byte columns across all blocks, in plan order. The digest in `blocks` covers interleaved bytes. The order-only gzip `.bin` stores both labels and the latest start and earliest finish per grid. It is generated from the full records during verification.
* Relative timer windows describe the two in-kernel samples, in device timer units. A common interval is evidence of overlapping measured lifetimes. These samples cannot prove simultaneous issue or identify a physical scheduling circuit.

## What the proof covers

For any integer grid size, rearranging the selected groups as specified preserves every SM count. This is a theorem about two combinatorial policies. The identification question assumes a stable policy, fixed groups and fixed seat reservation. Number the levels from zero. Insert the first short list before any long group. For level j ≥ 1 insert the next short list after u + (j − 1)d long groups if that level is full, v + (j − 1)d otherwise. All three coefficients are integers from 0 through 8, with u ≤ v + d. These limits define a class of 609 hypotheses. They do not exhaust possible hardware.

* GridBudget proves that any list of launches totaling at most 444 blocks admits a different hypothesis with the same full responses as (6,8,7). This includes the list on the target path of an adaptive experiment, since identical responses induce identical subsequent queries.
* GridEvidence proves that the three zero-based labels at 108, 236 and 404 in a 445-block launch, if all 142, force (6,8,7). GridMinimal proves that no two positions on that grid suffice. The enumeration uses Lean kernel evaluation. The witness was identified retrospectively. The 445-block launch was a control, outside the primary holdout.
* These statements identify a particular member assuming membership. They do not certify arbitrary launch history or timing. A different first response on identical inputs is evidence against a single deterministic size-only policy for all launches.

The verification code checks internal consistency and reproduces the scores and prediction hashes. A file hash protects against accidental changes. Neither a hash nor a proof about the policies establishes authenticity of the physical observations.

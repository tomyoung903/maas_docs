# Predicting the initial block assignments on two B300s

Run from this directory with Python 3.10+ and the standard library. The Lean proof option uses Lean 4.37.1 on Linux. None of these paths needs CUDA, a GPU or a timing database.

```sh
python3 -BS replay.py --predict 0 74
python3 -BS replay.py --predict 4 132
python3 -BS replay.py --predict-only
python3 -BS replay.py
python3 -BS replay.py --lean
```

Use width zero for ordinary launches. The other widths are 1, 2, 4 or 8, with that many blocks in each explicit cluster. The second argument is the number of blocks. Width one and ordinary are distinct launches. The one-dimensional probe uses 128 threads and 184,320 bytes of dynamic shared memory per block. Its entire grid fits in a single allocation. The output is the SM label at each block index. This says nothing about chronological start time.

## Evidence

1. The only device inputs used to recover the ordered groups are two earlier 148-block probes of the same binary. Both used repetition zero. One was ordinary, the other explicitly requested a one-block cluster. Each payload encodes six unsigned 32-bit little-endian fields per block, compressed with zlib then encoded with base64. In order these are two SM tags, explicit mode, cluster rank, cluster size and the arithmetic checksum. See `layout.cu`. Python checks both tags, checksum range, mode, size and rank before reading the labels.
2. The independent plan `partial-plan.json` already contained every predicted assignment in a randomized list of 418 configurations. It used the group order recovered in an earlier cluster study. That study and a 74-block exception suggested allocating ordinary blocks in pairs. This shorter recovery proof came later. The two original vectors give the exact same group order as the plan. The projection and both alternatives can be regenerated without that plan by running `--predict`.
3. `validation` contains the measured records for the sweep on two B300s. Each configuration ran twice in succession on each board. The model uses only the two original queries on A. The full B sweep tests transfer to a different chip without reading any new configuration values from it. `--predict-only` works after that entire folder has been moved away. No selection or filtering by speed occurs. The previously unseen ordinary sizes exclude 1, 8, 74 and 148. The explicit launches are a separate test. These are repeated observations on hardware, not independent draws from a population of future chips.
4. `validation/prior.json` contains the initial labels from 250 older loop trials on board A. Only the first min(grid size, 148) entries of each are included. These motivated the model and are reported separately.
5. The optional Lean check uses the original placement step, a reconstruction proof, six concrete layouts, and literal readings for all 61,612 observed labels per board. Python regenerates the literal Lean certificate independently from each board’s payload and requires both to be identical before invoking Lean once. The proof checks equality to those values. CUDA, the recording application, data extraction and the device are outside the trusted mathematical statements. The two SHA-256 manifests detect changes to the supplied files.

## Statements and limits

`Placement.run` visits groups in order, skipping those with too few remaining slots. Each successful explicit request appends the residual group at the back. Ordinary launches allocate a prefix of the two-block order and then give the selected labels to block indices in compact order. The final odd block takes one member of its pair. No retirement or further admission is modeled. This assumes stable SM labels. PTX permits SM labels to change during execution.

`Roster.recover` needs distinct labels, nonempty groups, and at least two labels in the first group. The full ordinary order lists every group consecutively. In the explicit width-one traversal, the second ordinary label must be the first label in the second round. Everything before that label is a group head. Splitting the ordinary order at those heads recovers all groups. `TwoProbe.lean` proves that the two-stage assignment preserves every selected label exactly once and proves the inverse for the pair placement rule.

For the recorded roster, the pivot is 143 at one-based position 12, after 11 group heads. `Roster.Instance.observed_unique` needs just that prefix of the second vector. `one_not_enough` constructs an alternative for each single query on this particular roster, even with the same multiset of group sizes and all floor-packing capacities. Thus the minimum number of launch vectors is two under this observation model. There is no claim of a minimum number of labels, a proof about the physical number of GPCs, or a universal scheduler.

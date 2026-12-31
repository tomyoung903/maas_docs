# Can the clock certify a replay?

This is a CPU-only check of a finite simulator. It uses one projected vLLM attention program on two simulated SMs. None of the rule choices has been identified as the real B300 scheduler. The timings used for classification are simulated ticks and their ceiling in nanoseconds at 2,032 MHz. All comparisons fix the same input and call number.

## Quick checks

Run from the unpacked directory using Python 3.12 with assertions enabled.

- `python3 -BSu verify.py` verifies file digests, reads the original run ledgers, rebuilds equality classes for each response, checks every pair and recreates the inputs to Lean. No packages are needed.
- `python3 -BSu verify.py --lean` also compiles eight Lean modules in a temporary directory. Use Lean 4.37.1 with its standard library. The finite checks use the Lean kernel. The optional `--fresh` repeats declaration checking in a new environment.
- `python3 -BSu verify.py --examples` needs a C++20 compiler. It recomputes 184 calls and checks both minimality examples against actual stream bytes. `--raw` extends that check to all 18,124 distinct calls. It generates hundreds of gigabytes of stream traffic in memory, processing one shape at a time. Allow several hours.
- `python3 -BSu verify.py --witness` uses Lean and leanc, a C++20 compiler, a POSIX shell and Node.js 22 on Linux. It repeats two inputs outside the original set. Neither contributed to the equivalence tables or theorem statements.

To recreate the native histories and independent browser traces from scratch for one of the original shapes, run both of the following.

```sh
python3 -BSu build/renew.py flight 10-1 12-1 --native --node
python3 -BSu build/renew.py landing 10-1 12-1 --native --node
```

Replace both shape keys with `all` for a long run. Each key represents an even batch and a count of 128-token tiles. Each rule starts cold, then runs a second time with cache state carried forward. The native check compares complete records from C++ and compiled Lean byte for byte. Node builds those same streams independently and compares SHA-256 digests. Full input streams are generated from the 64 compressed route templates. No installation, login, network connection, CUDA toolkit or GPU is required once the tools are installed.

## What the numbers count

We have 30 rules for memory timing in the flight study and 20 rules in the landing study. Four issue-time controls appear twice. The controls agree in all 1,576 comparisons across studies. Counting the 46 distinct rules gives 197 shapes × 2 calls × 46 rules. In each of the 394 tests there are 1,035 unordered pairs of rules.

The first four digits of a rule select fixed input, stack, shared-read and store-merge behavior. Four digits mean that the destination port is reserved at issue. A fifth digit 1 or 2 moves the reservation to a separate return port, using a whole transfer or 128-byte pieces. With 3 or 4 the destination instead shares its return port with other accesses. See `inputs/flight/Protocol.md` and `inputs/landing/Design.md` for the assumptions.

- The decision stream stores warp, program counter, issue tick, poll state and next instruction index.
- A grant stores warp, program counter, issue tick, completion tick, next eligibility, per-replica transfer volume and local completion. The model still checks resource and dependency constraints at the next grant.
- A reservation stores port, start tick, end tick, program counter, channel and warp. The end tick is excluded.

A matching signature means the recorded digest for that stream agrees. A differing digest entails different source bytes under the same deterministic encoder. The converse does not follow from a hash alone. The optional raw check regenerates bytes and requires literal equality for each additional member of a class. It uses the same C++ engine for the 46 candidates and also verifies the digests against the original studies. It keeps a representative until the last comparison. The original ledgers and the additional replay are separate evidence.

## Results and scope

The five observed fields are exact ticks, rounded nanoseconds and the three stream signatures above. Of 407,790 pairs, 8,401 match in ticks. In 7,011 of those cases the signature triples differ. Of 11,175 matches in rounded duration, 9,785 hide a signature difference.

1. To certify all three signatures on the same test for any pair, both grant and reservation signatures are necessary and together sufficient among these five fields. At 10-1 cold, 0000 and 0001 differ only in grants. At 10-1 repeat, 00001 and 00002 differ only in reservations. The first differences are in `checks/exact/10-1.json`. All record indices start at zero.
2. To identify a single rule assumed to be fixed throughout, a grant signature on 32-28 repeat distinguishes all 46. Exact ticks alone have 41 distinct response functions. The cold call on 72-9 already distinguishes all 41. Rounded times require at least two tests to reproduce this partition. The repeated call on 4-1 plus the cold call on 72-9 suffice.
3. The larger test domain can separate some pairs tied on all 394 tests. See `build/Expansion.md`, `grid/plan.json` and the independently checked 38-9 and 38-18 examples. These examples do not establish how many remaining pairs the wider domain separates.

`summary/classes.json` contains integer labels for equality, local to each field and test. The label has no numerical meaning. `summary/probes.json` lists unresolved pairs, classes and successful tests. `summary/results.json` includes counts and explicit witnesses. `build/encode.py` transposes the labels into six bit planes for each field and rule. Lean checks equality of those labels. `SignatureLaw.lean` gives the general sufficiency and necessity arguments. `SignatureMinimal.lean`, `TestSelection.lean` and `SignatureTotals.lean` instantiate them and count the ties. The proof does not verify the input extractor, digest implementation, simulation code or physical GPU. No target duration enters the transition rules.

# Can capacity alone explain the B300 timings?

This package checks two conditional questions using the same shuffled B300 run. It does not fit or change the virtual GPU. The measurements come from the [history study](https://tomyoung903.github.io/maas_docs/virtual-b300/state/). The [LayerNorm replay](https://tomyoung903.github.io/maas_docs/virtual-b300/state/reuse/) gives the frozen timing predictions, sector traces, address checks and clock code separately.

## Check the results

Extract the ZIP and run these commands in the directory that contains this file. Use Python 3.12. The first command needs only the standard library. Every invocation verifies the manifest and builds its own temporary directory. All computations are local. For the other commands have Node 22 and Lean 4.37.1 available locally.

```bash
python3 -BSu run.py
python3 -BSu run.py --node
python3 -BSu run.py --fresh --only layer
python3 -BSu run.py --fresh --only count
python3 -BSu run.py --node --fresh
```

The last line includes the earlier checks. For a single Lean build without a second kernel replay use `--proof` in place of `--fresh`. The proof builds need more time and space than the mathematical and sample checks alone.

- `inputs/activities.json` contains 14 rounds for each of 528 targets with 23 histories per round in execution order. Records give history index, two priming times, intervening time and target time in ns. The fixed protocol discards round zero and retains the following 13 without trimming. `inputs/trials.json` repeats the 12 LayerNorm targets for cross-checking. Both are deidentified.
- `inputs/rows.json` contains the parent comparison. This analysis reads the target identity and observation triples. The unmodified file also contains old model estimates. Neither feasibility calculation reads those estimates. `inputs/scenarios.json` gives the two sweep footprints and their intersection. A sweep moves equal amounts of input and output, so its total in MiB corresponds to 8,192 tags per MiB if both allocate and 4,096 if stores bypass.
- `build/raw.py` reconstructs the observed times and paired differences. `build/solve.py` searches exact capacity intervals by enumerating the pressure at which a pair stops being forced cold or becomes forced warm. `build/cert.py` and `build/clipping.py` regenerate all data-dependent Lean sources. An existing file must match byte for byte.
- `web/audit.mjs` uses a different algorithm. It rebuilds the groups at each possible change, takes the maximum lower and minimum upper endpoints per group and checks every capacity interval. It also checks 728 triples of distinct counts, 750 padding tests and 45,900 future requests against explicit LRU histories. A negative control puts foreign tags at the wrong end of the stack.
- `summary/histories.json` gives the pressure vector in read tags and the observation triples in ns. `summary/limits.json` stores the exact boundaries. The fields p and q give the numerator and denominator of a relative error. Each segment starts at its named capacity, including that integer. A null end means unbounded above.

## What the proof assumes

The model runs a fixed prime history from an empty cache. Its target tags form a fixed pool. After priming, scratch promotions are disjoint from that pool. Every future promotion must belong to the pool. The new visible machine state is common to all histories, including any queues, timeouts, clock state or metadata that can influence the computation. Prior work has drained. Software may branch on the hit bit of a read sector, vary the request order, promote sibling sectors and charge any deterministic price. No write overwrites that read sector. Other signals about the history are excluded. A halted machine can retain its answer through subsequent steps.

The state under study is a fully associative LRU over tags with validity per sector. A tag in the execution model represents 128 bytes. With capacity C, target pool size T and p distinct promoted scratch tags, set R = min(T, max(0,C−p)). The partial prefix is taken from the target's most recent tags, with the scratch tags more recent still. It is wrong to leave those scratch tags behind the target.

- `Projected.lean` proves erasure of scratch identities. `Adaptive.lean` proves that two equal R values have equal visible results through every finite step under these hypotheses. Full retention uses the all-hit theorem from the parent package.
- `Probes.lean` proves necessity for the class that can choose any single read after a common ordered prime. Different R values are distinguishable. Every integer from zero through min(C,T) is reachable. A particular LayerNorm implementation might observe fewer differences.
- `CompleteSet.lean` links the scheduler theorem to the evidence. The prime and target assumptions are hypotheses. The proof does not certify the B300 implementation, physical addresses, randomization or device timing.

## Quantifiers and sharpness

Each target and distinguishable key may receive its own nonnegative rational price. For a candidate error e/d with positive d, the decoder must admit some positive integer time inside every supplied interval within that relative error, measured against that time. This is deliberately favorable. It does not require fitting every observed repeat. It does not assert a particular true duration or a confidence interval. Prices that establish attainability are mathematical witnesses and never become forecasts.

For LayerNorm, 560 rows of 4,096 features suffice to exclude 3% for every capacity. Use zero, 56, 72 and 144 MiB. At least one pair is forced to agree. The worst relative error is at least 19/487 for the original intervals. Any three pressure values in the full study admit a common capacity and exact in-range answers for all twelve sizes. Use the middle count plus one. Equal-count intervals within a size must intersect for this construction, which the proof checks. Four is minimal for this interval test. This claim does not extend to exact medians.

`Sensitivity.lean` gives the sharp limit across all 276 LayerNorm cases. If both endpoints may move out by δ integer ns, clipping lower endpoints at 1, the best worst error is exactly the maximum of 0, (304−δ)/7,792 and (368−δ)/11,344. Thus 71 ns is the first expansion permitting 3% and 368 ns the first permitting zero error. This applies to both uniform store policies. `Witnesses.lean` also proves the lower bound with sufficient pressure gaps, including a common fractional write promotion rule rounded down for scratch. No evidence says that this is the chip's rule.

In a second test a decoder sees min(C,p) directly, even when all target tags would have been retained. Here any kernel can be tested. `Clipped.lean` checks sorted pressure groups and the endpoints of all saturated suffixes. `ClipRange`, `ClipWide` and `ClipMedian` give exact feasibility for every C and error over all 528 targets. Under the allocating convention, the original bands permit a 3% fit exactly from 786,433 tags, and the 32 ns expansion from 589,825. Medians require at least 1,919/16,513 at every capacity. A decoder that knows more about prior work can escape these bounds.

The archive certifies arithmetic and the stated transition system. Raw records, capture integrity, hardware assumptions, representativeness and generalization are outside the trusted proof. The two key families are tested retrospectively. No holdout is claimed.

# Can one set of choices explain both launches?

This archive contains the historical observations and the **outputs** of 161 model columns. It begins at those records. You can check the mathematical statements without a GPU or access to our cluster.

## Local checks

Use a Linux shell, Python 3.11 or newer and Node 20 or newer. No Python packages are required. Keep assertions enabled.

```
python3 -BSu verify.py
python3 -BSu verify.py --lean pair
python3 -BSu verify.py --lean all --fresh
```

Use Lean 4.37.1 with leanchecker on PATH for the last two commands. The full check builds 132 modules and can take considerable time. The optional --fresh pass rebuilds imported Lean declarations in a clean kernel process. Adjust the compilation concurrency with --jobs. No model search, compiler toolchain, CUDA installation or network service is required for the first command. The optional numerical comparison in build/numerical.py needs SciPy but the verifier uses exact integer and rational arithmetic.

## Scope

* inputs/earlier.json contains 126 inputs from two earlier sessions on the same chip. Each retained row has an order index and three durations in nanoseconds. We keep all 1,634 retained triples. Replaying these rows cannot validate chip identity or the instrumentation.
* build/wide.py joins the previous column to five groups of 32 complete forecast vectors. Each group has eight rules and four seeds. Sixteen columns reproduce another column exactly on this archive. The inputs/ files preserve the static counts and timings supplied to this check. No weights or timing corrections feed predictions.
* build/joint.py union verifies both sides of 862 optimization claims from summary/union.json. It checks exact feasible weights and separating inequalities for the listed cases. Adding --search runs the search too. build/groups.py rederives the generated Lean inputs. The certificate concerns the given finite columns, observed durations and explicit clock and delay allowances. It cannot exclude a different model.
* build/pairs.py computes a seven-mixture cover and a sharp exception. build/pairs.mjs independently checks all 7,875 pairs with BigInt. build/pair_data.py regenerates the six-observation data and a reduced list of 267 memberships. build/PairOnly.lean proves the equivalence for arbitrary ordered indices i ≤ j, including the diagonal. build/Margin.lean proves the minimum total extra room needed to remove the exception at 32 ns.
* repeat/summary/seal.json commits to the proposed repeat. The measurement environment's assignment check is external to this archive. repeat/build/Repeat.md describes the proposed test. The verifier connects both old inequalities and all four input records to those used by the repeat scorer. It runs a synthetic profiler and checks sensitivity to endpoint changes. This contains no new timing results.

## Reading the numbers

For each input and position, use the interval from the minimum to maximum retained duration. Compute the expected tick count using **one common mixture** of the 161 columns across the selected inputs and all their calls. Allow each position its own frequency from 1,800 to 2,400 MHz, then add the same nonnegative delay to the three calls for that input. Each input has its own delay. A pair passes if every resulting duration lies within 32 ns of its interval. We deliberately give the model this freedom as an impossibility test. The fitted explanations are never used to forecast a new observation.

IDs 45 and 54 are the only failing pair. Their best possible worst miss is 576168930508/12880746165 ns, about 44.731 ns. The least extra tolerance summed over the six intervals is 40996263307/1493526942 ns, about 27.449 ns. Those are different objectives. A change in one sample endpoint of 28 ns can remove the exception. The threshold is a diagnostic convention and carries no probability interpretation. See the accompanying page for the fixed-clock comparisons.

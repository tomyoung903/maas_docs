# Wider FP8 matrix products

This prediction package contains no GPU duration observations. All three implementations were already in the archive. The new variable is width. The largest prior K was 8,192, and the smallest here is 9,216. Each of 63 shapes appears once per implementation. N equals K/2. Methods and exclusions appear in `plan.json`. Job IDs and all predicted times are in `predictions.json`, in measurement order.

## Reproduce

Run in the extracted folder on Linux. Python 3.10 or later needs no packages. The optional native run uses the Lean 4.37.1 toolchain, including leanc. A full independent pass may take several minutes. No GPU is needed to recompute the predictions.

```sh
python3 -BS verify.py
python3 -BS verify.py --lean --cross
```

The first command checks every manifest digest except that of the external device guard, reconstructs 189 launch specifications from the nine known binary profiles, checks 35 fields of the common control against the earlier interpreter, and recomputes the projected decisions. The second compiles and runs both Lean machines and also recomputes the three capacity variants in Python. Both must agree byte for byte with the frozen CSVs. The private single-device guard, its machine identifiers, and the original 6,052-input archive are omitted. Their commitments remain in the manifests. The width grid can be regenerated using `pressure_plan.rows` without that archive.

## What the model predicts

The primary rule, `finite`, reconstructs placement groups from two prior vectors and uses one initially empty LRU of 132,644,864 bytes. A complete packet takes space when requested and can be found while its transfer is pending. Each output also reserves space and pays for external traffic. The `slots` control has the same worker limit and unlimited packet memory. The `cold` control also lets workers cross group boundaries. The `stream` control has the flat worker limit and charges every request. The Lean control machine additionally exports a local-only bound, which is outside the timing and choice scores. Nominal chip clocks are fixed across inputs. All clocks model clusters and tiles, with no fitted costs. They do not claim to reconstruct every issued instruction.

The primary rule predicts refetches on 91 inputs. Compared with `slots`, it predicts a longer time on 88 inputs and a shorter time on three. A changed completion order can affect other workers. Only two of the 63 choices change. These are predictions before the experiment.

## What a match means

For each shape, the three calls consume the same seeded FP8 integer matrices with unit scales. All are compared to a float32 matrix product rounded once to BF16. Each absolute partial sum is bounded by 49 K ≤ 1,605,632. The operands, products and sums fit exactly in float32 under ordinary FP32 arithmetic. The test also checks the full launch descriptor, including the truncated symbol digest. Only a single matching graphed kernel with a complete activity list contributes a time. Every omission is counted. The profiler discards three initial activities, then uses 21 synchronized replays and an integer-nanosecond median. End-to-end dispatch and library setup are outside this measurement.

The comparison concerns these exact unit scales and integer inputs. The three quantization layouts need not implement interchangeable functions for different payloads or scales. A best-of-three result here gives no global optimality guarantee.

The score script gives one row per board and does not pool devices. Each matched input receives equal weight. The 90th percentile uses nearest rank. A time equal to the median best is an exact choice hit. Predicted ties are broken in the order FlashInfer, vLLM axis scaling, vLLM block scaling. A choice is within 3% if its median takes at most 1.03 times the best. Only complete trios enter decision scores. No parameter or rule is selected using those scores.

`pressure_trial.py` is the immutable measurement code, run under an external guard that checks device identity, allocation and idle state. Its source dependencies are included for audit. It is separate from the CPU reproduction. To score a published observation file, use `python3 -BS pressure_score.py . observations.json`.

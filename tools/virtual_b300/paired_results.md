# The cost of one more token and one more call

Run `python3 -BS score.py` in the extracted directory. Python 3.11 or later needs only its standard library. Add `--lean` with Lean 4.37.1 to check the exact bounds. No GPU, credentials or network connection are needed. Use `decode-predictions.zip` separately to replay the original simulator. It is byte-for-byte the pre-measurement version published in [3480adf](https://github.com/tomyoung903/maas_docs/tree/3480adffa65a93452ea07d572e95c668f35f1804/docs/virtual-b300/decode).

## Original protocol

The original archive fixes the test inputs, history intervention, prediction code, predictions, measurement code, numerical checks and score code. The archived `DECODE.md` explains their scope. The prediction was made for vLLM's single-split CUTLASS MLA decoder. It assumes synchronized clusters and two different cache histories. There is no correction for kernel, shape, card or observed duration.

The observations contain the matching launch metadata, hashes of synthetic inputs and outputs, numerical summaries and all 72 ordered CUDA activities per case. Each activity is a pair of nanoseconds giving the start from the first device activity and the duration. Each triplet contains a scratch-buffer update followed by two CUDA graph replays. Remove the first three triplets. The remaining 21 first and 21 repeat activities are the samples. Host synchronization separates launches. The deliberate disturbance touches a different 256 MiB buffer. Its actual effect on cache, TLB, clock and queue state is unknown. Repeats always follow the first call. This design observes a history effect and cannot assign it to a specific physical mechanism.

`score.py` checks all input identities, grid and other launch attributes, gate summaries, numerical tolerances, activity order, timestamps, sample extraction, times and scores. It runs the original forecast verifier and scoring function. This release covers the complete 90-case runs, with no exclusions. Time and change scores are reported separately by board. A matching symbol hash and metadata are weaker than a matching binary. The public observations retain numerical summaries and digests in place of full output arrays. The hardware measurement, activity identity, successful output checks and data collection remain empirical inputs. The proof does not authenticate those inputs.

## Additional analysis after measurement

Group the medians and ask how accurately any single rational number could describe all entries within one group. We examine four types of group.

* `history` uses the same batch and sequence length and ignores call order.
* `scalar` uses the exact unrounded tick count as the only feature.
* `time` uses the predicted integer nanoseconds as the only feature.
* `batch` uses exact ticks, sequence length and call order. Matched inputs may differ in batch size.

For extremes a and b in a group, any common value has a worst relative error of at least (b−a)/(b+a). This number is attainable for every observation in that group. The largest group bound is therefore sharp for the entire collection under the stated restriction. It applies even to a nonlinear map of the available features. It is a limit on information retained in a prediction. No thresholds or corrections are fed back into that prediction.

The separate `rangeFloor` calculation gives each observation the most favorable value anywhere between its minimum and maximum sample. Within a group take a as the smallest upper endpoint and b as the largest lower endpoint. If the intervals overlap the bound is zero. Otherwise the same two-point lower bound applies. This is a descriptive sensitivity analysis, without independence or confidence claims.

The Lean files prove the group result and verify attainment for the exact lists of medians. Python rebuilds those lists and assigns groups from the original data. The measurement gates, membership of the groups, interval calculation and choice of diagnostic are outside the proof.

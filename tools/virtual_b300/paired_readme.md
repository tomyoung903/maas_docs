# A precommitted single-token and repetition challenge

The primary prediction for each of 90 inputs is a pair of nanosecond durations. The first execution starts with an empty virtual cache. The second inherits its complete replacement state. The physical test uses the same graph twice following a 256 MiB memory operation. That intervention cannot guarantee a cold start. The model makes no use of a launch duration, operator factor, fitted device parameter, or sample from either measurement panel.

## Reproduce the predictions

Use Python 3.11 or newer on Linux, with assertions enabled. The verification commands use only the standard library. Kernel replays additionally need Lean and leanc 4.37.1. No CUDA installation, GPU, API key or connection is required.

* `python3 -BS verify.py` verifies all files and checks the sealed hashes, untimed dispatch headers, relocated instruction templates, clocks and score inputs. It reconstructs the predictions from the archived execution summaries.
* `python3 -BS verify.py --lean` compiles the Lean simulator and reruns the two extreme block pairs at batch 4, length 127. Each endpoint performs both calls. The separate Python replay checks the issue rules, addresses, cache counters and timing. New rows and their full trace hashes must match.
* `python3 -BS verify.py --case 74 2049` selects another input. Large lengths may run for several minutes and use multiple GiB of RAM.
* `python3 -BS verify.py --all` repeats that check on all 180 endpoints. This is a substantial CPU job. The temporary instruction logs are released after each endpoint.

## Read the evidence

* `frozen/decode1/DECODE.md` fixes the workload, numerical gates, time measurements, exclusions, scoring rules and interpretations. `predictions.json` contains the two times, tick counts, operations, charged memory traffic and remaining dirty bytes per input. `decode_score.py` defines the comparisons in full.
* `frozen/retrospective/headers.json` contains only the operation, shape and compiled dispatch metadata of a previous sweep. Its 202 entries for this kernel use other batch sizes. The prospective test holds out shapes and execution histories. The entry point is known.
* `frozen/mla1` supplies the normalized untimed kernel, both address layouts, control and resource fields, and the Lean instruction semantics. The 30 relocation sites in `frozen/repeat90/manifest.json` are the starting interface to this replay. The checker does not recover them from raw device binaries. A comment in this inherited manifest labels the underlying program study retrospective. The six new batches and all paired forecasts are sealed separately, before hardware measurement.
* `frozen/repeat90/rows` contains the transcript hashes and summary checks for every position, layout and call. The virtual chip runs one block pair at a time with all other pairs in sync. The first pair uses layout 0 and the last pair uses layout 1. Their resource counters and clocks must agree. This comparison is a test of two endpoints, not an equivalence proof for every possible block.
* `frozen/decode1/seal.json` binds the prediction files, simulator inputs, trials and score code. The capture and audit scripts are included for inspection. They rely on a separate hardware deployment environment. Its guard and local data paths are outside the offline replay. The guard hash is retained to bind the original device action.

The archive contains predictions only. It makes no claim of physical equivalence, optimality or a universal timing law.

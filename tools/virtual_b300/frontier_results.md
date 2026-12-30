# Did immediate refill predict the effect of a larger grid?

Extract the archive and run `python3 -BSu results.py` with Python 3.11 or newer. Add `--lean` to check the interval bounds in Lean 4.37.1. Add `--forecast ../frontier-predictions.zip` to compare the trial, forecast, protocol, source hashes and scorer with the [original predictions](https://tomyoung903.github.io/maas_docs/virtual-b300/attention/frontier-predictions.zip). That download includes the independent CPU replay of every forecast.

## Observations and scoring

Each board folder contains relative timestamps and durations in nanoseconds. The 72 CUDA activities in each record are 24 repetitions of a scratch update followed by two attention calls. Only the 21 pairs after the initial three enter the score. The checker reconstructs these pairs and both median errors for every model. It verifies the launch descriptions, output checks, shared input prefixes and all digests. It cannot rerun the physical observation. Hostnames, cluster identifiers and GPU serial numbers are omitted.

The original score is the mean absolute percentage error of SWR on immediate repeats. Each shape gets one vote. SWR admits blocks to free slots. SWB uses the same initial placement and link, with a barrier after each wave. Both models are forecasts decided before the test. The first replay and timing ratios are separate comparisons. A direction score counts a predicted tie as correct only on an observed tie. A separation count compares sample ranges and is descriptive.

## Post hoc robustness test

Consider all rational times in each observed range. Compare two predictions a/d and b/d on a target p/q. Their absolute relative error difference is

`(|a q − d p| − |b q − d p|) / (d p)`.

For the 108 individual times, the first forecast is SWR. For the 24 ratios that cross a boundary, the first forecast is SWB. Each ratio is time at the longer sequence divided by time at the shorter one. Those lengths differ by eight tokens. The allocation of heads and the compiled specialization match within each pair. The pair range runs from the minimum long time divided by the maximum short time to the maximum long time divided by the minimum short time.

`frontier_bounds.py` regenerates the full tables in `FrontierA.lean` or `FrontierB.lean` from the observations and forecasts. Each row supplies a signed supporting line for the first absolute value and checks both possible signs of the second one at both endpoints. `ClockGap.lean` proves that the resulting lower bound also holds between them, then sums the signed differences with exact denominators. Divide the certified integer by the row count and by 10,000 for percentage points. Rounding down each term costs less than 0.0001 percentage point on the mean. The allowed choices are independent across rows. The recorded ranges are neither confidence intervals nor bounds on future runs.

This result compares two timing rules on one family of attention launches. A good prediction of the change can coexist with a large common underestimate. It does not establish the physical admission rule or the cause of any timing gap.

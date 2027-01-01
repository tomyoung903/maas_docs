# Discriminating the frozen cache rules

This is an additional diagnostic for an existing held-out experiment. It was designed after looking at timings in the earlier 560-case panel and the two sets of model clocks. No hardware duration in this 1,134-case panel has been used. These are selected vector programs. They are not representative of the distribution of all GPU kernels.

## Direct comparison comes first

Keep the registered D prediction, harness, admission checks, 21 timings per valid case and original scoring unchanged. Report the primary results first. Report board A and the replication on board B separately. Use the exact same admitted rows and no replacement for failed cases. Then compare D and the fixed two-partition rule on all 1,134 planned inputs and on all 81 changed inputs. Include matched and planned denominators, the counts within 3%, signed counts of improvement, the mean and 90th percentile absolute percentage error, mean absolute error, and the interval of the change in mean absolute error over the retained ranges. A gain is the error of D minus the error of the alternative. Both durations for this score still use ceil(125 × ticks / 254) ns. Do not tune either clock.

## Can an overhead term hide the difference?

In a separate stress test, generously allow each hypothesis its own signed intercept and cost per block for each operator and data type on each board. Also allow every case to have its own period in [L,L+W] ns per tick and an additional arbitrary error of at most E ns in either direction. These nuisance terms are a way to try to defeat the test. They never become forecasts. Use unrounded ticks in this diagnostic. Include timestamp quantization, non-affine overhead and all other residuals in E. No assumed range is asserted to bound this hardware.

Evaluate the nominal 2,032 MHz and three hypothetical frequency ranges, 2,000–2,400, 1,800–2,400 and 1,600–2,400 MHz. Each pair (slow, fast) gives L = 1000/fast and W = 1000/slow − L. For each, report all E in {0, 0.5, 100, 500} ns. These round stress levels have no fitted parameters. A measured range is not an error bound. The timing harness does not lock the clocks.

For FP16 addcmul, take the following three sizes in blocks. If 556957379 W ≤ 128432100 L, take 8191, 16192, 16193 and weight their timings by 1, −8002, 8001. Otherwise take 1, 8191, 16192 and weight the timings by −8001, 16191, −8190. Record the contrast for the three medians. Also compute the entire contrast interval over the Cartesian product of minimum-to-maximum retained times. For each rule separately report whether the median contrast is possible, any contrast in that interval is possible or every contrast in the interval is possible. Mark a triple incomplete if any of its three cases is missing. Report both rules or neither when applicable. Passing this test alone does not identify the physical cause.

Also report the minimum E required by each model across every observed size per variant, for medians and for the more permissive condition that one value in each retained interval is possible. Preserve incomplete groups. For each aggregate over admitted rows include the largest such minimum, a binding triple when positive and the number of admitted variants failing at each stress level. This larger comparison can reject both hypotheses, even when a three-point test cannot. It never replaces the direct score.

## Why three?

The affine terms disappear from either weighted sum. For a given tick column, multiply its positive weighted ticks by the shortest period and its negative weighted ticks by the longest, then subtract E times the sum of absolute weights. This is the lower endpoint. Reverse the two periods and add the error contribution for the upper endpoint. Lean checks that these bounds are also sufficient for that triple under the signed-affine model. Equality counts as overlap.

The two models can share a complete transcript if and only if both inequalities hold.

- 128432100 L − 435075575 W ≤ 32008 E
- 131449500 L − 323430723 W ≤ 64764 E

Even an adaptive choice among all 1,134 observations cannot separate two worlds that answer every query identically. With two queries, arbitrary affine terms can always interpolate a common pair of answers. Three suffice when either inequality fails. This is a worst-case guarantee if at least one model holds. A particular data set can reject either or both models outside this guarantee.

See Bend, Panel, Certificate, Varying, Envelope, Lines, Regions and ClockRange. The proof checks the exact integer tables and universal ordered-field statements. The association of rows with model inputs, the interpretation of events in nanoseconds, the clock restrictions and hardware behavior are external to that proof. The full-data diagnostics also have independent numerical checks.

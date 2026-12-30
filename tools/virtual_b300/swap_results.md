# Is one common delay enough?

Run `python3 -BSu results.py --synthetic` in the extracted folder using Python 3.10 or later. Add `--lean` to check the original general theorems and the new proofs. The latter require Lean 4.37.1. Review CROSSOVER.md for the sealed predictions and optional full instruction replay.

## Original experiment

The archive contains all three GPU activity durations of every recorded trial. For each shape, there are two warm-up rounds followed by 24 balanced rounds over eight conditions. The measured operations are a buffer update, a precursor call and the target call. There is a synchronization between them. The target always uses the same CUDA Graph and data for a given shape. The precursor uses a controlled subset of the target addresses.

After verifying the input digests, launches, activity structure and recorded numerical checks, the program recomputes the scores and the pairwise bounds. The score uses the target, independently of the precursor. The measurements in the logs are integer nanoseconds. The score records twice the median as an integer because we use 24 trials per condition. The field `within` counts predictions within 10% of a median. The field `before` counts predictions below the fastest recorded trial.

## Additional analysis after measurement

We test a more permissive model. The device cost can be anywhere between the maximum of the local clock and the modeled link service and their serial sum. We then allow one unknown nonnegative delay for the whole collection under consideration. The cost limits are rounded up to integer nanoseconds as in the original forecast. The overlap fraction can vary freely by example. No predictions are updated with a delay from these observations.

Write the allowed model interval as [a, b], the target interval as [x, y] and the tolerated relative error as e/d. All endpoints use half nanoseconds. A shared delay H in scaled units is possible for this row precisely when both inequalities hold.

- d x ≤ d b + H + e x
- d a + H ≤ d y + e y

The sharp lower bound is determined by a single lower model endpoint or a pair with incompatible demands on H. CommonDelay.lean proves necessity and sufficiency. The replay recomputes every pair and independently checks simultaneous feasibility at the bound. The extra table includes a two-row subset with identical grids, batch 30 and context lengths 192 and 3,072. Each uses its own immediate graph repeat. Both byte counts are zero in the modeled cache. This makes the pair independent of any per-byte charge applied to those counts. The two numerical Lean proofs for each card use both the medians and the most favorable choices within the full sample ranges.

A zero modeled byte count is a prediction of the specified cache model. The experiment did not establish that the physical device sent zero requests. The result only excludes a class of corrections that retain these clock inputs. A different cache state, scheduling rule or local execution model remains possible.

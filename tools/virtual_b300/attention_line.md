# How much can a single clock correction explain?

Run `python3 -BSu verify.py --lean --test` on Linux with Python 3.11+
and Lean 4.37.1. Python alone checks the inputs, numerical certificates and
generated statements. The Lean flag checks the generic theorems and all
twelve cases with the Lean kernel. The test flag compares the compact
calculation with direct enumeration on 2,720 synthetic datasets.

To verify the data transfer as well, download
[the original replay](https://tomyoung903.github.io/maas_docs/virtual-b300/attention/attention-replay.zip)
and add `--source /path/to/attention-replay.zip`. This step checks the
published digest and reads both integer clock totals, the shape metadata
and the original 5,975 device intervals. No CUDA installation is needed.

## Question

Take one scalar forecast x, in virtual ticks. Suppose we could assign
every tick any common nonnegative duration a, and give every input the
same nonnegative start cost b. Ask for the smallest worst absolute relative
error of ax + b. This is a diagnostic about information lost by the
simulator. The clock and the original forecasts do not change. The archive
includes constants that prove the bound attainable. They are never
used to predict another time.

The Median cases use the median retained duration for each input. The
Range cases allow the most favorable value anywhere from the fastest
through the slowest trial for each input. The range relaxation includes
times never observed. It need not be attainable if choices are restricted
to the discrete observations. It is not a statistical confidence interval.

All means all 255 shapes, including 34 with a second launch. For these
the clock is the sum of stage ticks. Width uses 48 single-launch shapes
from one run, all sharing one recorded entry signature. Edge uses 81
single-launch shapes from another run with a different signature. These
two groups were selected retrospectively to examine sensitivity to mixing
runs or entry points. The archived inputs do not control every cause of
timing variation.

## What the proof certifies

With tolerance e the allowed prediction interval is [(1−e) lo, (1+e) hi].
For each of these datasets three observations exactly determine the
threshold. Ordered by forecast, the middle one would need a time above
the straight line joining the largest allowed endpoint times. At the
threshold there is a common line that reaches all intervals.
The certificate checks that line against every input.

`ClockEnvelope.lean` proves a general weighted inequality. A nonnegative
line cannot reverse a pair of weighted sums ordered both by total weight
and weighted x. Apply it to a point and the two endpoints whose weighted
mean x equals that point. The lower and upper time limits then give the
error floor. The argument holds over the reals as well. The machine-checked
statement uses nonnegative rationals with explicit common denominators.
Its matching witness is rational.

`PairClock.lean` provides a second check, independent of a search for
triples. For observations ordered by x, a pair admits such a line when
its intervals overlap or the increase between them fits a line with
nonnegative intercept. The scan keeps the largest earlier lower endpoint
and the smallest upper endpoint divided by x. It proves every pair has a
line at a smaller tolerance. Pairs may choose different lines. This makes
three observations minimal for the stated threshold in each case.

`AttentionLine.lean` proves the lower bound and attainability for each
complete set and its three-row subset. It checks the smaller tolerance for
all pairs. `clock_envelope.py` and `clock_report.py` generate the
certificates using integer arithmetic. Upper and lower convex hulls find
candidate triples quickly. The Lean check does not trust the hull
algorithm. The measurements, archived tick counts and record extraction
remain external premises.

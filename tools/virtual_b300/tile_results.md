# Two observations and the copy clock

Run `python3 -BSu results.py --synthetic` inside this directory. Add `--lean` to verify the original five proof files and the new deductions using Lean 4.37.1. The replay uses Python 3.10 or later and the standard library. It has no GPU dependency. TILE.md and the original seal describe the precommitted test. The reduction to two constraints and the comparison of history errors were made after data collection.

## What the observations impose

At every step a single lane requests 8,192 plus 16,384 bytes. The ordered model takes at least c SM ticks of service per step. It waits at least f ticks before the first service on a slot or its reuse. Each observation allows arbitrary additional waits and its own schedule. The two nonnegative integer parameters remain common across all observations on a board. None of the resulting limits goes back into the predictor.

For a given depth and step count, a shorter measured interval is a stronger requirement. The program reads every retained block interval on each card. It identifies the fastest value, launch, repeat and block for each of twelve depth and length combinations. The code checks the values used in the Lean statements against those minima. It also checks that no retained interval reported an SM change and that every launch used distinct SM IDs for its blocks.

TileCardA.lean or TileCardB.lean gives a result conditional on these checks. Its Evidence structure asks for coverage and two attained observations. The theorem boundary proves that the constraints from those two suffice for the entire sample. The theorem minimal proves that no one observed interval suffices. It gives a choice of two positive counterexamples, at least one admitted by each individual interval. The independent Python check enumerates service times and applies the original step recurrence both at and just past every largest compatible gap.

## One service and gap for both boards

TileBoth.lean asks what follows if service and gap must be the same across both runs. The 24-step observation at depth one on board B and the 96-step observation at depth four on board B impose c + f ≤ 552 and 96c + f ≤ 20,548. They suffice for all 707,200 retained block intervals, and no single observation from either board suffices. The first inequality on A allows c + f up to 583. Its second inequality is identical. Every pair compatible with B therefore works for A. For example, c = 192 and f = 361 works only for A. Python enumerates both feasible sets independently from their twelve minima, including all nonnegative integer pairs. It finds 95,124 common pairs or 94,571 if service must be positive. This checks consistency with elapsed intervals under the extra-wait assumption. It gives no assurance that the hardware implements this recurrence.

The rate calculation is separate. If a local byte limit applies over the measured interval, that limit must be at least the requested bytes divided by elapsed ticks. The rounded result constrains integer ceilings. It establishes neither the available physical bandwidth nor a cost per memory instruction.

## What a single prediction loses

The local statistic is the largest block-local duration of each launch. This is different from the span measured on the global timer. Each configuration has thirteen first calls and thirteen repeats. The two calls share a program, data and launch parameters. A model that cannot distinguish them must return the same number for both. When the medians are p and q with p greater than q, at least one relative error is at least (p − q)/(p + q). The same bound holds with the nearest observed endpoints if the sample ranges are disjoint. TileHistory.lean covers any choices inside those ranges. The values identify limitations of that rule and do not establish which unobserved hardware state changed.

A run record contains all sixteen pairs including the three discarded pairs. The fields in each block record are the SM indices at entry and exit, start and end on the common timer relative to the first start in that launch, and elapsed local ticks. A block finishes its copy loop and drain before checking the final live contents. The checker does not observe overwritten intermediate contents. The clock interpretation and physical execution of the program remain empirical premises.

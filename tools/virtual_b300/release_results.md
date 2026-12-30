# Independent block refill

Run `python3 -BSu results.py --synthetic --lean` with Python 3.10+ and Lean 4.37.1 on Linux. For the timestamp and forecast checks alone omit both flags. See RELEASE.md for the prospective design and restrictions. Each device record includes relative timers, local clock counts, block identities and two SM samples. No GPU or account is needed for replay.

For each block the recorded integers are the SM at the start, SM at the end, start and end on the global timer relative to the first mark of this launch, elapsed SM ticks, rounds and block index. Times from different launches are never compared by absolute value. The program checks the earlier reader, full score, controls and all original predictions. It repeats the early-set test directly from the records and reconstructs the Lean tables independently of the stored scores.

## What do the new proofs say?

Among the ten balanced directed probes with 222 blocks, a one in a column gives an SM short work. The SM in any other column with a zero is still busy. On the five passes, the reader reconstructs the latest successor start on a short SM and the earliest end of any long initial block. It does the same for the 148 singleton probes with 149 blocks. The two numbers in each pair refer to one launch. The timestamp assumptions are deliberately asymmetric. Earlier actual starts or later actual ends can only strengthen the result.

Lean proves a tight error bound for preserving every one of these within-launch inequalities simultaneously. It suffices that twice the maximum absolute error of each reading be strictly below the smallest observed gap. This does not bound actual hardware clock skew. A failure of this sufficient test for an individual dependency need not mean the dependency is possible. Another record may still refute it.

Any fixed extra requirement that slot i wait for slot j is contradicted in each pass, conditional on the assignment, timestamp, occupancy and no-migration premises. For a fixed monotone gate using only the subset of returned slots, the singleton launches identify permission on every input under the additional premise that each observed grant was allowed and a slot cannot be used before its own return. No converse from a delayed grant is needed. State, resource pressure, queue depth, block type and scheduling history can all invalidate the fixed-gate premise. There is no upper bound on future waiting time.

The affine check uses every clock range and asks only for an integer slope and integer intercept that select one possible value per trip count. It is a retrospective impossibility test. The two initial ranges permit just one integer slope. The successor range disallows every common slope and intercept allowed by the initial pair. The original clock prediction remains fixed. A shared fractional slope, history-specific model or arbitrary program has different constraints.

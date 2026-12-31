# How few tests can identify the warp groups?

Unzip this file and run `python3 -BSu verify_design.py` with Python 3.11+ and Lean 4.37.1. To compare the two mask lists with the original prediction archive, pass `../triple-predictions.zip` as the only argument. The runner uses a fresh Lean output directory, regenerates the finite certificate from scratch and checks all theorems. The two minimality theorems use only propext, Classical.choice and Quot.sound.

## Observation and scope

A row is a set of active warp positions from 0 through 11. The target has four groups. Position i belongs to group i modulo four. The evidence allowed here consists of positive observations alone. Each observation says the members of a row must all use different fixed services. A slow test does not certify that two positions use the same service.

For the proposed experiment each active warp reads 16,384 logical bytes per round at width 32. Even allowing for two of 256 rounds outside the window, each warp must receive at least 4,161,536 bytes if the delivery assumptions hold. Let T be the inclusive duration in ticks and K a proposed per-service rate bound in bytes per tick. If T times K is strictly less than twice this volume, two active warps cannot share one such service. The assignment must stay fixed across the tests. This is a conditional deduction. These theorems do not certify a physical rate limit, clock measurements or B300 wiring.

## Six positive observations with at most four services

Triple.lean proves sufficiency by eliminating alternative labels, including assignments of unequal sizes. TripleFive.lean proves no list of five or fewer positive observations that is compatible with the proposed grouping singles it out. Here is the argument.

1. Complete each observed row to a transversal by adding one representative of every missing group. Add rows until there are five. This can only rule out additional assignments.
2. View the result as a table of five rows and four columns. Each entry picks one of three positions. An untested position could be reassigned freely. If all appear then each column has a position that appears only once. Two such positions in one row could swap service labels without affecting any other row.
3. So if the design identifies the grouping, four different rows can be chosen for these four single occurrences. Relabel the rows so those occurrences are on the diagonal. Call the fifth row the base.
4. In each column the diagonal position never appears elsewhere. Each of the other three non-base cells either matches the base position or uses the remaining position. There are just twelve binary decisions.
5. For each of the 4,096 binary tables, TripleTable.lean checks an explicit alternative labeling. It keeps the base labels and changes at least one other label while giving every row four different labels. TripleChange.lean transports this contradiction back to the original table. The Python search that chose the witnesses is outside the proof.

## Nine positive observations with no service-count limit

The goal now is to exclude every collision across the proposed groups. Positions inside one group could still use different services. There are 54 unordered pairs across groups. One positive observation covers at most six pairs. Any uncovered pair can be assigned one shared service while all remaining positions get individual services. TripleNine.lean verifies that the nine rows cover every pair exactly once, proves the counterexample for any missing pair and counts both orientations.

TripleSeal.lean proves the decimal masks in the two designs and the test for the sharp rate cutoff. The numerical evidence, when available, is separate from the test-count proofs. Neither optimum counts observations giving extra timing information beyond separation.

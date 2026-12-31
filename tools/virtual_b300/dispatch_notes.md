# Dispatch before the first completion

The prediction uses 148 identical streaming multiprocessors. The page uses two other archives, capacity-designs.zip and capacity-results.zip. Keep those intact. Extract dispatch.zip and run the following from inside the extracted folder, adjusting the paths if needed.

    python3 -BSu audit.py ../capacity-designs.zip ../capacity-results.zip
    python3 -BSu audit.py ../capacity-designs.zip ../capacity-results.zip --lean

The first command uses only Python 3.11 or later. The second needs Lean 4.37.1 and an operating system with sufficient stack and memory. Neither command uses a GPU or network. The audit checks both external archives against the recorded digests, rebuilds the start histograms from relative global timer values, regenerates the inputs for Lean, and tests the second experiment's scoring logic. The separate results.py command in capacity-results.zip also checks the single-SM overlap claims.

## The conditional rule

Order the global start markers from the first to the last. At each start before the first end, if there are unreported blocks and fewer reported starts than slots, another start or the first end must follow within d global timer units. This promise includes all delays before the marker. We do not assume a time from launch to the first start or a limit after the first end.

Suppose there are m starts before the first end. The stored profiles have a further start at or after that end. Let a be the largest consecutive difference within the first m starts and g the interval from start m to the first end. If exactly m slots are hypothesized, the least permitted d is a. If more than m are hypothesized, it is max(a,g). DispatchGap.lean proves equivalence given a valid profile. It is essential that the hypothetical limit is no smaller than m. Here we use only the 90 laws compatible with an independently witnessed 32-block overlap. Every one of them is at least as permissive as the proposed rule on every legal input.

DispatchThreshold.lean takes the maximum over launches. The generated Fill files prove the threshold for the proposed rule, the first competing threshold and a competitor attaining it. The clock interval is a condition on the interpretation of the experiments, never an estimate inserted into the timing engine. Python checks the raw-to-profile step and enumerates all 90 thresholds. Lean checks the reduction and the two decisive values over the profile table. The timers themselves and the progress promise remain hardware assumptions.

## Timing uncertainty

DispatchNoise.lean treats the sorted starts and first end of each launch as uncertain. If every marker is within q of its true value on one common origin per launch, Dilation.ranked shows that each rank is within q even when the order changes. The comparison can be made before subtracting the first start. All the dispatch conditions use differences, so a common additive time shift cancels.

For each set of records let a be the smallest wait for rule 967, and b the first competing wait. In every perturbed record compatible with the error allowance, rule 967 meets the progress condition whenever a + 2q ≤ d. A rival meeting the same condition would have met the original one with budget d + 2q. This contradicts the original threshold if d + 2q < b. The proof does not assume that the number of starts before the first end stays unchanged. It treats repeated summary rows as separate trials. The input family of 90 remains fixed by independent overlap evidence.

Each generated stable theorem gives this sufficient test for all nonnegative integer q and d. The allowance theorem gives the largest q for which these two inequalities have a solution. We have no guarantee about the physical error or the progress bound. Empty intervals mean this test is inconclusive.

A profile lists board, protocol, zero-based condition and launch, [warps, registers, dynamic shared bytes, barriers], m, start m, first end, start m+1, g and a. The corresponding starts list contains the grid size, histogram of starts through m, minimum and maximum counts by represented SM, and the number of represented SMs. The limits give the least d for each surviving rule. The calculations compare only markers from one launch on the same clock. Global timer units are left unconverted.

## Separate prospective test

The intervention folder preserves a second design and its scoring rules. It varies only a loop count after each start, holding compiled code, launch grid and register demand fixed. Read intervention/dilation.md. Dilation.lean proves a sufficient condition for both predictions, stability to timer errors and the implication for a capacity bound under the stated hypothesis. DilationChoice.lean proves that the three additional inputs suffice within the family. This archive contains the test plan, without outcomes for that second experiment. The deployment guard and binary are outside this CPU verification package. Their digests are preserved in the design record.

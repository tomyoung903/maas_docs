# A limit on combining simulated durations

This package tests one question about vLLM CUTLASS MLA on two B300s. Could one common rule convert the 104 existing simulated durations into times within 3% of all the device records? The answer is no within the class defined below. It also tests whether adding one simulated miss count removes that particular obstacle.

## Reproduce

Use Python 3.12. The default check needs only the standard library.

```sh
python3 -BSu reproduce.py
python3 -BSu reproduce.py --lean --node
```

The second command also runs Lean 4.37.1 and Node.js 22. It rechecks all the proofs from source in a temporary directory. No GPU or network connection is needed with the tools already installed. Run in the unzipped directory without Python optimization flags.

The checker hashes its inputs, recomputes the table, checks its exact rational values, regenerates the Lean input declarations and unpacks them a second way. The JavaScript calculation independently checks the minima, the 3% tests with additional signals and the sensitivity to time rounding. Errors in the captured data, simulators, extraction or device labeling remain possible. The proof does not assume that a real B300 implements any simulated transition.

## Where the numbers come from

- Source files include five sealed prediction tables, plus the anonymous timing records from the [routes package](https://tomyoung903.github.io/maas_docs/virtual-b300/routes/). This archive starts at those tables. It does not recompile the kernels or rerun the physical or virtual GPUs.
- There are 90 shapes on each card. Batches are 4, 12, 44, 68, 72 and 74. There are 15 lengths, one below, at and above each of 128, 256, 384, 1,024 and 2,048. Each first launch and repeat has 21 timings per board. The same-data repeat uses the history with mask 15 where an explicit mask applies. A and B are two boards.
- Select the two unrounded SM tick fields in each of 30 latency, 20 copy destination, 18 replica, 12 read-window and 24 two-queue rules. The 104 columns include controls. Only 76 have distinct values over these inputs. The first constant coordinate permits a shared nonnegative offset. It is included in every test.
- The program key uses batch and the number of 128-token tiles. There are 48 keys and 96 distinct first or repeat vectors. The proof uses all 180 records. Rows are sorted by numeric batch, length and phase. The source tables also contain results outside this 90-shape subset.
- For the extra physical signal, take one plus the simulated number of read misses in the prior two-queue rule 113. Adding one ensures a strictly positive coordinate even with no misses. This is a modeled counter. We have no hardware miss counter for these timings.

## Test

Let Xᵢ be the positive vector for call i. A readout F is coordinatewise nondecreasing and positively homogeneous of degree one. Scaling every input, including the constant, by the same positive factor scales the output by that factor. The same F must process all calls being compared. Nonnegative sums, maximum, minimum and compositions obey the rule. This rules out negative coefficients, arbitrary branching on kernel identity and some nonlinear transformations. Nothing requires the 104 columns to be independent.

A compatible readout has F(Xᵢ) between Lᵢ and Uᵢ. For an error budget e/d we use (d−e)Lᵢ and (d+e)Uᵢ in a time unit scaled by d. Clamp the lower value to zero above 100%. The range target allows every point from the smallest to the largest of 21 samples. These intervals are descriptive, not confidence bounds. The median target fixes both ends to the middle observation. The shared target takes the larger lower end and smaller upper end across cards. If these cross, the scaled constraints may still overlap at positive tolerance.

For every ordered pair i,j, at least one coordinate k must satisfy

    (d−e) Lᵢ Xⱼₖ ≤ (d+e) Uⱼ Xᵢₖ.

Indeed F(Xⱼ) is at least minₖ (Xⱼₖ / Xᵢₖ) times F(Xᵢ). The same argument works for nonnegative real-valued readouts. Conversely, if every pair passes, the maximum over i of the minimum over k of (d−e) Lᵢ xₖ / Xᵢₖ interpolates the intervals in the scaled unit. The i term reaches its lower bound at Xᵢ. Every term at Xⱼ is bounded by its upper limit, using the passing coordinate. This construction uses the observations and serves only to prove sharpness. It is never used as a forecast.

For the best coordinate of a pair set P = Lᵢ Xⱼₖ, Q = Uⱼ Xᵢₖ. The pair requires at least max(0,P−Q)/(P+Q) relative error. Take the maximum over ordered pairs. This is a worst-case floor in a generous function class, not expected error.

## What one additional signal must do

If all old coordinates fail at 3%, a passing extended vector must have some new positive coordinate z with zᵢ / zⱼ ≥ 97 Lᵢ / (103 Uⱼ). At least one new coordinate must span the largest such ratio, even when adding many. All conflicts here run from a first launch to a repeat. A two-valued phase signal at the exact required span suffices. So does the single simulated miss coordinate. This establishes compatibility only. A fitted interpolant could exploit many other coordinates, and these results do not identify a memory mechanism.

The sharp shared range threshold is 2356777/37976781. The minimum necessary span for one added signal at 3% is 1067/790. For medians these become 55196799/810411071 and 18430/13493. The threshold and span can have different witness pairs.

## Proof map

- DurationOrder and DurationComplete define the law over natural vectors with a common positive rational output denominator. They prove both directions and closure under the stated operations.
- DurationSharp proves the sharp tolerance test and the two-row obstruction for valid intervals. A single valid interval can always be met. This minimality statement applies to a finite timing test.
- DurationSignal proves necessity for any finite extension, and sufficiency of one coordinate when every failed pair is rescued.
- DurationTable checks a compact witness per ordered pair and every coordinate of the two critical pairs. DurationRows includes measured endpoints and the clock vectors as packed integers. Its words are 20-bit values, least significant first. Hints use eight bits. No best-coordinate assumption enters Lean.
- DurationA through DurationBothMedian verify the six numerical results. DurationSix combines them. Only propext, Classical.choice and Quot.sound are used by the combined theorem. The Python generator is untrusted for its proposed witnesses. The mapping from measurements and simulation results to formal inputs is checked outside Lean.
- Checks of other signals, counts of conflicts, the separate-law-per-pair experiment and sensitivity to timing uncertainty are numerical cross-checks in Python and JavaScript. The six sharp boundaries, 3% failures, necessary signal spans, phase sufficiency and miss-coordinate sufficiency are proved in Lean for the supplied integer rows.

All comparisons are retrospective. The miss signal may tell us that duration-only compression discarded useful state. It does not give the cost of a miss. Inferring a time per miss from these observations would defeat the purpose of this experiment.

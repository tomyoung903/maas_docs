# Can a fixed cost per miss explain B300 decode time?

No, within the shared timing model below. Four calls suffice to expose a contradiction on each of two cards. On each card separately, every set of at most three calls from the same table is compatible. The three-call models can differ. The four-call obstruction does not assume that the cards share a rule.

These are retrospective tests on vLLM CUTLASS MLA. The simulator never uses the fees, the existence witnesses, or the recorded times as inputs. A failure identifies a missing distinction. Passing would only establish compatibility with these data.

## Reproduce

Run from the unzipped directory using Python 3.12 with its standard library. The second command also uses Lean 4.37.1 and Node.js 22. Use the tools without Python optimization flags.

```sh
python3 -BSu reproduce.py
python3 -BSu reproduce.py --lean --node
```

The package includes six source tables, two JavaScript checks, 24 Lean modules and the Python extraction and verification code. It requires no GPU or network connection with these tools installed. The checker reads the manifest, regenerates the clock and count tables from their sources, unpacks the Lean inputs a second way and checks the proofs in a temporary directory. The archive records unrounded simulator ticks and the observed times in integer ns. It starts from these records and does not rerun the device. Durations.md covers the exact duration-only result.

## Data and assumptions

The observations cover 90 shapes with a first and a repeated launch. Each row has 21 timings on each board. For each board independently, a row with minimum a and maximum b permits any prediction from 0.97a to 1.03b inclusive. This deliberately gives the rule the full span of the samples, including gaps. We also test adding a further ±100 ns before computing the 3% allowance. Observed ranges are neither confidence intervals nor guarantees about future samples.

For row i, X_i contains 104 simulated durations plus a constant 1. Each coordinate is positive. A common function F maps these vectors to nonnegative values. Increasing a coordinate cannot decrease F. Scaling all coordinates, including the constant, by an integer scales F by that integer. The model class has predictions

```
(F(X_i) + z m_i) / (100 D) ns
```

where z is a nonnegative integer, D is a positive integer and m_i counts simulated read misses of 32-byte sectors under pipeline variant 113. The fee in ns per simulated miss is z/(100 D). The rule, z and D are shared across the rows being tested. A constant term, maxima, minima and nonnegative sums are allowed. The Lean equivalence is for these integer functions with a common denominator. The impossibility inequalities also hold for nonnegative real homogeneous rules and real nonnegative fees by the same multiplication and addition arguments.

The fixed fee sits outside F. If a count can participate inside a minimum or maximum, or if an event can change later issue times, this restriction no longer applies. A miss is a simulator event. None of these numbers measures the hardware latency of a miss.

## One contradiction with simple arithmetic

Use rows 16, 17, 89 and 119 in this order, starting with index zero. Their miss counts are 92,165, 0, 0 and 5,640,237. Every clock, including the constant, satisfies 27 X_16 ≤ 28 X_17 and X_89 ≤ X_119. The base predictions obey the same two inequalities. At 3% the first comparison places a lower limit on the fee and the second an upper limit.

| Board | Lower limit in ps | Upper limit in ps | Extra padding at which the combined inequality reaches equality |
| --- | ---: | ---: | ---: |
| A | 4.764808 | 1.732693 | 124.408531 ns |
| B | 4.026000 | 1.556995 | 100.439229 ns |

For a stronger test, include a separate nonnegative coefficient on each of 756 count columns. The same coefficients must apply to the four calls. Every retained column C satisfies

```
54 C_16 + C_89 ≤ 56 C_17 + C_119.
```

This list includes all 24 variants of the miss, HBM-sector and HBM-stall counters. Some columns are identical. The rule inherits the inequality for any sum of charges on that list. Even giving each row an additional ±100 ns before the 3% allowance cannot satisfy it. The list was selected using the inequality, so this is a statement about those columns, with no claim about the remaining 156. See PriceLedger.lean.

## Why four calls are sufficient for a single fee

For any ordered pair i,j, choose a coordinate k maximizing X_ik / X_jk. Write l_i = 97 a_i and h_i = 103 b_i. A candidate price c = z/D must be nonnegative, must satisfy c m_i ≤ h_i on each row, and must satisfy

```
l_i X_jk - h_j X_ik ≤ c (m_i X_jk - m_j X_ik).
```

Subtracting the fee reduces the question to the duration-only theorem. Clip negative residual lower limits at zero. Once the upper limits are nonnegative, the inequality above is exactly the pair test for the residuals. All these constraints are closed intervals or half-lines in one variable. Two incompatible intervals suffice to expose failure, and their endpoints involve at most four calls. Conversely, if all groups of four pass, each pair of intervals intersects. A finite family of such intervals has a common point. The duration-only construction then supplies one base law on all rows. Lean clears the denominators and proves this for finite nonempty domains, allowing repetitions in the groups of four. See PriceIntervals.lean and PriceComplete.lean.

This is a bound on the size of a counterexample. Testing four arbitrary rows cannot certify success on the whole table. Nor does the theorem cover an unrestricted set of extra fees or arbitrary silicon transitions.

## Why three calls are insufficient here

The witness generator supplies one auxiliary integer per row on a card. For every ordered pair, Lean checks that both endpoint integers satisfy the pair's interval constraints. For any triple, the median of its three integers falls between the endpoints of every edge, so that one fee works throughout the triple. The extension theorem constructs a common base rule. These integers certify existence only. No model uses a different fee for each row. PriceLocal.lean, PriceProofA.lean and PriceProofB.lean check this argument, which covers 955,860 distinct triples per card. The result does not carry over to a rule required to serve both cards at once.

PriceMatch.lean also checks twelve designs using two complete shapes. Each uses the first launch and repeat of batch 4 at length 385, and the first launch and repeat of one other shape. All twelve fail on both cards independently. They are retrospective examples selected from the data.

The Python and JavaScript scans count distinct rejecting groups of four. Each lower constraint is compared with smaller upper constraints, counting a set of row IDs only once. Python starts from directed inequalities. JavaScript first combines the two directions of each unordered pair. Both check that no conflicting pair of constraints covers fewer than four IDs. The scans agree on all 2,685 groups for A and 2,020 for B out of 42,296,805 possible groups. The 391 common groups include twelve with only two shapes. The counts come from executable enumeration, separate from Lean's minimality and example proofs.

## A separate convexity test

For this test the shared rule may take additional counters inside the rule, but must preserve every two-term convex upper bound between input rows. All nonnegative weighted sums and maxima of such rules qualify. A minimum need not qualify. This covers a maximum over fixed paths with nonnegative per-event costs. Changes of path structure with the input can escape the test.

Use a menu of 105 base columns and 38 counters from each of 24 pipeline variants. The resulting 1,017 columns have 272 distinct value vectors over the observed table. Every pair of calls can meet 3% under a suitable rule from each reduced menu in PriceTriples.lean. Yet for 987 inputs the inequality 15 X_8 ≤ 14 X_9 + X_104 holds and the observations violate it on both cards. For card B a different comparison, 9 X_2 ≤ 8 X_3 + X_98, holds for 1,012 inputs. A successful rule in that class must use at least one of the five remaining total-wait columns or introduce new information. The test does not show that any retained column is a physical primitive or sufficient to predict runtime.

## Scope of verification

Lean checks algebra and the integer evidence supplied to it. The checks do not certify the measurement apparatus, labeling, counter semantics, device identity or the fidelity of any simulator to silicon. The exact integer tables and the hashes are included so these assumptions can be audited. All model comparisons here use previously observed data. Held-out scores belong to the separate benchmark report.

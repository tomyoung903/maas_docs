# How much information survives in a B300 timing trace?

This audit concerns the measurement side of Virtual B300. It asks what the recorded timestamps can resolve before using those timestamps to judge an instruction rule. The records are retrospective. No measured time, period, phase or per-operation adjustment enters the prediction path.

## Reproduce

Unpack the ZIP in a new directory and run the commands from its root. Use Python 3.10 or later, Node.js 22 and Lean 4.37.1. All three checks work on a CPU. No Python packages, GPU drivers or network calls are required once the tools are available.

    python3 -BSu run.py
    python3 -BSu run.py --node
    python3 -BSu run.py --fresh --resume

The first command regenerates 210 Lean data files and five result files from inputs/events.json, and checks byte identity. The second also runs a separate interval search and an independent optimization. The third builds 224 Lean modules and rechecks them with leanchecker --fresh. This is a substantial CPU job. Use --lean to compile without the final independent pass. With --resume the script checks the compiler version, source, dependency and compiled file hashes before reusing modules from checked/. For a clean build, omit --resume. Verify the ZIP against the SHA-256 on the publication page. The internal file hashes check consistency.

## What was recorded?

Board A and board B each contributed 35 BF16 operators at 16 input shapes. The 24 activities in each trace have reported start times and durations measured in integer nanoseconds. Only start times relative to the first start are distributed. Each end is the reported start plus the reported duration. The numerical precision of a file format is distinct from the resolution of an event measurement.

We analyze all 48 endpoints and repeat after dropping the first three warmup activities and resetting the time origin. The second panel therefore uses 42 endpoints per trace and matches the 21 durations retained for the benchmark. build/Recording.md describes the source and the retrospective choice of questions.

## Exact question

For a given period P, is there one phase and a set of integer labels k_i with

    |timestamp_i − phase − k_i × P| ≤ 1 ns for every i?

Periods are positive rationals, phases may be any signed rational, and labels have no upper bound. A common translation lets labels start at a nonnegative integer. Each trace has its own phase. In the main test each trace may also have its own period. The 1 ns allowance concerns the representation of a recorded endpoint. It places no limit on how far the record might be from the physical event.

The coarsest possible period H has an alias H/2 obtained by doubling all labels. Lean checks H and exactly which periods above H/2 are possible, with no supplied frequency range. With all 24 activities there is one closed interval for each trace. With only the scored activities four traces have a second interval above H/2, around 16.02 ns. These have zero-based indices 431, 463, 527 and 988 in inputs/events.json. At periods of 17 ns or more every allowed representation has the same differences between consecutive labels. All feasible periods in this range lie between 31.997 and 32.004 ns.

### Independent searches

For fixed labels, every pair of endpoints whose times differ by d and whose labels differ by n gives the interval [(d−2)/n, (d+2)/n]. Intersecting these intervals is sufficient as well as necessary because the allowed phase intervals have a common point exactly when they intersect pairwise.

The Python search proposes a labelling, then certifies the whole domain above H/2. A gap must lie within 2 ns of an integer multiple of P. A difference between two gaps must lie within 4 ns of an integer multiple. These inequalities exclude ranges of periods under any labelling. Witnesses at the boundaries and interpolation cover the remaining closed intervals. Lean verifies the witnesses, the interpolation and every exclusion.

The browser instead enumerates every possible label increment for the shortest adjacent gap at P ≥ 15 ns. It intersects those intervals with each other adjacent constraint. Each surviving interval determines one set of increments, since two distinct multiples of P cannot both come within 2 ns of a fixed gap. The final pass uses all endpoint pairs. This also shows periods below H/2. There is one extra interval around 15.9774 ns for trace 428 after dropping warmups. It lies below H/2 and is outside the Lean completeness claim. Every trace also admits the entire main interval divided by two.

### How close can any line get?

With P ≥ 17 ns, minimize the maximum absolute endpoint error. For three ordered endpoints, let a and b be successive time gaps and i and j the matching label gaps. Any line through the labels with maximum error e must satisfy

    |a × j − b × i| ≤ 2 × (i + j) × e.

The slopes cancel exactly. A specific triple gives a lower bound and a line gives an equal upper bound for every trace. The label uniqueness theorem makes that lower bound hold even when labels are free. If the proposed error exceeds 1 ns, the lower bound already holds because every supplied witness fits within 1 ns. The JavaScript implementation solves the same optimization separately from the upper and lower envelopes of the residuals.

| Sample | Traces | P = 32 ns at 1 ns | Best error ≤ 0.5 ns | Zero error | Error sufficient and necessary for all |
| --- | ---: | ---: | ---: | ---: | ---: |
| A, all | 560 | 200 | 135 | 18 | 11171/12934 ns |
| B, all | 560 | 158 | 110 | 19 | 13995/18064 ns |
| A, scored | 560 | 234 | 164 | 25 | 7803/9334 ns |
| B, scored | 560 | 187 | 145 | 25 | 6533/8842 ns |

Only the first numeric test fixes the period at 32 ns. The other tests allow a different P ≥ 17 ns for each trace. A single period in that range fails on both boards even when each trace keeps its own phase. On A, the largest period for trunc at 1472 × 4096 is below the smallest period for fmax at 128 × 4096. The same holds on B for sinh at 2048 × 4096 and lerp at 16 × 4096. Both conflicts survive removing warmups.

## A conditional implication for kernel times

Suppose a physical event of duration X in counter ticks begins at unknown phase p in [0,1), with the start and end rounded down separately. Its observed duration code K equals floor(X + p). For rational X, some p works exactly when |X − K| < 1. With a freely varying phase at every launch, one common duration can explain all 21 codes exactly when their range is at most one. If the range R is at least two, the underlying durations must differ by strictly more than R − 2 counter ticks between the two extreme observations.

On each board 270 of 560 scored traces exclude a constant duration under this assumption. On A, 135 require more than one tick of variation. On B, 138 do. The small-grid subset consists of 37, 147 and 148 × 1024 elements, and 16 × 4096 elements. Here 27 of 140 traces on A and 31 of 140 on B exclude constancy. None of these small cases force more than one tick. The two samples are different boards running the same operator panel.

The counter interpretation is an additional assumption. A timestamp that lies near a 32 ns lattice does not establish a 32 ns physical counter, unbiased activity boundaries or the value of an instruction latency. NVIDIA describes interpolation of GPU activity timestamps onto a CPU timeline in the [CUPTI Activity API](https://docs.nvidia.com/cupti/api/group__CUPTI__ACTIVITY__API.html). Clock conversion, tracing, and real execution variability remain possible explanations. The result motivates independent clock measurements with controlled instruction sequences.

## Evidence map

* ClockModel, ClockInterval, ClockGap, ClockRange and ClockBands prove the interval description and exclusion chains. Series checks the relationship between the two panels.
* UniqueCodes and Precision prove label uniqueness and sharp endpoint tolerances. Censored checks the separate counter hypothesis.
* Capture, Retained and LedgerPart modules contain the finite inputs and certificates. Ledger, Book, BoardA, BoardB and StampResults combine them and prove the reported thresholds and conflicts.
* web/stamps.mjs runs the independent search. web/audit.mjs compares both reconstructions and checks the additional islands and the phase calculation.

Lean starts from the supplied data. Extraction from the profiler, hardware correspondence, and the Python and browser implementations are outside the proof. The 81-operation blind panel remains separate.

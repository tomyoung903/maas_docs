# Width extrapolation on one GPU at a time

This package adds observations to the original prediction files. Read README.md for the evaluation protocol. The program set and scores were committed in maas_docs revision 4d9c5fab4bf2281210ea8c688a5298a5c21b36e0. All timing observations came later. A case refers to a zero-based row of predictions.json.

## Reproduce

Run `python3 -BS width_checks.py --lean --retime` on Linux with Lean 4.37.1. Omit both flags for the Python-only score check. The checker verifies file hashes, launch profiles, the single-program requirement, activity lists and all retained samples. Each complete observation file contains the original 24 activity intervals per launch in ns, the 21 retained durations, output check counts, input fingerprints and clock snapshots. The graph symbol and profiler name can have different text encodings. We check the full launch descriptor and the one-to-one mapping between compiled profiles and profiler-name hashes. The lean input files are rebuilt from these records. Numeric checks on device are documented in pressure_trial.py. Rerunning the score does not reproduce the GPU measurement.

Run `python3 -BS verify.py --lean --cross` to regenerate the original prediction tables with both the Lean machine and the independent Python simulator. This takes longer. No GPU is needed for either command.

## Decisions under independent variation

For each of 63 shapes there are three estimates and three sets of 21 observations. The primary score uses medians. The additional interval test allows each of the three times to vary independently from its minimum to its maximum. The hardest case for a choice is its own maximum against both rivals at their minima. The easiest is the reverse. WidthChoice proves these endpoints suffice, including ties, for arbitrary nonnegative relative tolerances expressed in percent. WidthResultsA checks how many shapes meet 0% and 3% for all, median and some times. All 189 medians and observed endpoints are supplied by the Python parser. These are deterministic comparisons on the observed ranges. They give no statistical confidence level about future runs.

## A ceiling that survives cache changes

The model executes the 64 by 128 block-scaled profile in a single wave for cases 130 and 134. There is one tile per worker. A K section loads two panels of 8,448 and 16,416 bytes. Each tile writes 16,384 bytes. At K = 10,240, 80 workers each run 80 sections. The grid requests 160,440,320 bytes including every repeat. At K = 9,216 the corresponding counts are 72, 72 and 130,074,624.

WidthClock takes an arbitrary service meter. Work is nondecreasing and it increases at most by one tick's worth per tick. A request may complete at once. While waiting for a packet the link must remain busy until within one tick of the reply, allowing rounding. The proof subtracts busy time from every timestamp. Under the remaining clock a reply adds at most one tick, hidden by the local port. The slot reused by the next iteration must be available by the preceding matrix completion. This includes the eight-entry ring. Induction bounds the remaining time by 195 ticks per section plus 656 ticks, including both output stages. Add the whole grid's allowed service time back once. The argument is independent of replacement, cache capacity and service order under these conditions.

WidthWitness checks the nominal ceilings, the serialized 96-step local chain and a second contradiction. Allow a common nonnegative startup, any common time per tick and any common time per byte, all as nonnegative rational numbers. Keep the tile dependencies, local tick counts and packet sizes fixed. Require one cold read per unique input and a charged write for each output on the vLLM axis case. Permit every request to miss on the vLLM block case. A solution within 3.48% on all three cases would satisfy the following necessary inequalities in ns, with costs s, x and y respectively.

* Case 23 gives 10,000 (s + 56,204 x) ≤ 10,348 × 30,176.
* Case 47 gives 10,000 (s + 78,668,288 y) ≤ 10,348 × 12,096.
* Case 130 gives 9,652 × 35,809 ≤ 10,000 (s + 16,256 x + 160,440,320 y + 1).

Lean proves they are inconsistent, even with the extra nanosecond of upward rounding. The sample bounds use the largest times for the first two and the smallest for the third. The three cases were identified after measurement. No parameter inferred from their times is used for prediction.

This rules out a specific class of model repairs. The recorded kernels may start with warm data. Startup, intermediate memory traffic, delivery or return latency, dependency timing and local throughput on the chip may differ from the assumptions. The measurement protocol does not establish an exact hardware clock or these service guarantees.

## Why some extra reads shorten a forecast

On three inputs the finite model finishes earlier than the unlimited model. pressure_retime.py freezes worker assignments and transfer priority from the finite run, then removes repeated transfers. With those decisions fixed, all three relaxed runs finish earlier still. This diagnostic does not rerun the ordinary first-come-first-served policy or predict a physical benefit from misses. Full details appear in retime.json.

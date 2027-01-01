# What resolution can the saved activity records support?

This is a retrospective audit of the timing instrument. It does not change the prediction model. We noticed durations clustered around multiples of 32 ns before constructing these tests. There is no claim of an independent discovery sample. No clock rate, phase, grouping or error inferred from a trace becomes an input to the simulator.

## Data

For each of 35 BF16 operators and 16 inputs, the two boards each supplied one synchronized graph replay trace. Each trace contains 24 kernel activities, one per isolated replay. The earlier benchmark discarded the first three durations for scoring. Here all 24 activities are available for an analysis of the recording process. Retain their order. Each pair in inputs/events.json gives a start time relative to the first start and a duration, both in integer nanoseconds. The second endpoint of the record is defined by start plus duration. It need not have been independently rounded. The 21 scored durations must match the saved benchmark exactly.

PyTorch 2.14.0+cu132 reported the activity start and device time in microseconds. The recorder saved each rounded to three decimal places. An independent audit matched the kernel symbol, launch, and all 21 retained durations on each input. The resulting 1,120 traces have 53,760 endpoints. Removing the first three activities gives a separate check on 47,040 endpoints.

## Model for reported times

For each trace ask whether all integer endpoints can be represented within an absolute allowance of one nanosecond by a common lattice. Its period P is an arbitrary positive rational number of nanoseconds. Its phase is an arbitrary signed rational number. Every observed endpoint t must have some nonnegative integer label k satisfying

    |t − phase − k P| ≤ 1 ns.

Phase and integer labels are local to the trace. Adding or removing a common integer origin does not affect this property. The allowance describes proximity of the *reported* endpoints to a lattice. It is not a bound on the distance from the corresponding physical events. The underlying duration could differ by much more.

Find the largest feasible P and its entire feasible interval down to half that maximum. At half the maximum an alias always exists by doubling every label. A smaller period remains possible. A coarsest consistent representation alone cannot identify an actual physical clock or prove a quantization mechanism.

An idealized first check rounds successive gaps to the nearest multiple of 32 ns for a candidate labelling. Only the candidate search uses this hint. A proof must both exhibit a representation at each claimed feasible period and quantify over *all* other labellings, phases and positive denominators when excluding periods. For example, a difference of two observed gaps with magnitude D must be within 4 ns of some integer multiple of P. A single gap has allowance 2 ns. These constraints can exclude whole ranges of periods with no assumed frequency.

For a full trace, also ask whether one period can work across traces, whether half a nanosecond per endpoint suffices in the coarsest interval, and which differences between the retained duration codes are unavoidable. Separate mathematical statements about this representation from additional hypotheses about how a profiler might round actual event times.

# Moving the synchronization point

## Hypothesis

A warp arrives at a CTA-wide deferred barrier. In the reference simulator it must wait for all other warps before its next issue. Our alternative lets the warp keep issuing a fixed list of arithmetic instructions in program order. Maintain all compiler dependencies, the same stall counts, issue ports and service calendars. A wait mask can prevent issue even if the operation passes the pending-barrier check.

The alternative is inspired by [Wang and colleagues, Table I](https://arxiv.org/pdf/2611.24437#page=3). Their microbenchmarks on other chips motivate an experiment. They do not establish this classification on B300. Our earlier two-warp B300 probes observed an early clock reading. They did not classify arbitrary operations or measure the cost in library kernels. The compiler metadata captured on the two boards ends at bit 121. We assume no special scheduling marks in bits 122 through 124. A separate inspection of public builds tests the plausibility of that assumption. A matching 17-bit schedule cannot certify the missing bits on the device.

## Protocol

Use every one of the 2,153 eligible noncluster launches from 20 operators in the archived address reconstruction. Rebuild each packet schedule exactly and require byte equality with the frozen input before appending the permission bit. Preserve every original occurrence and its repetition count. Score the ordinary streaming clock as primary. Also report the local clock with no external service. Compare against the original hard wait for both. This is retrospective. The recorded device durations, class labels, kernel names and held-out membership play no role in the two issue rules.

An arrival adds one warp to the pending set. No second barrier or exit can pass that set. For the whole CTA the pending interval ends at the start of the tick immediately after the last arrival. A permitted arithmetic issue on the tick of that last arrival counts as early for a warp that has already arrived. The final arriving warp cannot issue again that tick. The model has one reusable barrier slot and requires the same number of unpredicated full-CTA arrivals along each warp path. An operation with an empty memory predicate retains its original blocked instruction class. The simulator does not promote it to an arithmetic operation.

Count the issues between the barrier and the first blocked operation as opportunities. Separately count grants while the barrier remains pending. A candidate can neither bypass an older ineligible instruction nor force the scheduler to choose it. Removing one wait is allowed to increase duration through changes in resource order. Measure signed changes, direction, unchanged runs, median absolute percentage error, percent within ten percent and errors by operator. Report these for the entire cohort and separately for cases with opportunities. Compare the two engines over every represented grant and require the original hard-wait clocks to reproduce the archived results before loading any timing data.

A passing check establishes consistency of these two implementations and the conditional properties proved in Lean. It cannot prove scheduler equivalence with silicon. The operations available in the benchmark and the assumption of no marked exemptions limit the experiment.

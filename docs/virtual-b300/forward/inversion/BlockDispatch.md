# Finite block and warp admission

This is a retrospective transfer study. The test uses the same vector program descriptions and old GPU observations as Vector.md. All timing results are excluded from the interpreter. Two prior facts motivate the comparison. The earlier interpreter gave every initial block free admission at tick zero. A separate marker experiment shows that a single aggregate limit of one block every two ticks cannot cover some replacement intervals under the stated occupancy, timing and clock assumptions. It does not tell us which front end is present.

## Fixed candidates

The paper [Dissecting NVIDIA Blackwell, section 2](https://arxiv.org/pdf/2612.19167#page=2) describes a two-die device. NVIDIA forum replies on [wave launch rates](https://forums.developer.nvidia.com/t/the-latency-of-wave-launch/337324/2) and [warp startup](https://forums.developer.nvidia.com/t/why-doesn-t-the-smsp-cycles-active-max-of-a-null-kernel-equal-zero/343742/4) motivate separate initial and busy rates and single-warp startup. The replies discuss related GPU families. They do not specify a B300 admission rule. No documented die-to-SM map, clock guarantee, prior kernel duration, measured marker separation or label enters these rates.

Principal hypothesis D. Model two independent distributors. Assign alternating abstract SM numbers to them. Each starts up to two blocks per tick for the first resident set, then starts at most one replacement every two ticks. Stage one warp per tick on each SM. D uses the memory, instruction and service rules W from Vector.md. DS combines the same distributor with S, which uses only peak HBM service and no latency floor. These are extrapolations. A measurement can refute them. Neither a good error nor agreement with a lower bound would identify the silicon.

For every run, report all of the following.

- W and S reproduce the two earlier models without any startup constraint.
- U adds local warp staging only to W.
- I adds finite initial distribution to U, with no refill limit after the initial assignments.
- R adds two independent refill limits to U, with all first assignments at tick zero.
- D combines I and R. DS uses the same setup on S.
- G uses one global front of four blocks per tick with one replacement per tick.
- A uses two consecutive regions of 74 SMs in place of alternating regions.
- H allows three blocks per distributor per initial tick and retains one replacement per two ticks.
- O uses a single distributor at two initially and one per two ticks thereafter. This is a diagnostic, including the slower rate that failed the aggregate arrival test.

## Transition

Initial reservations retain round-robin assignment up to the unchanged occupancy limit or exhaustion of the grid. In each region number these assignments from zero. Assignment j gets a handoff at floor(j / initial width), with unbounded width mapping to zero. On any later slot release the earliest free slot reserves the next CTA, breaking ties by SM and then slot. Give a replacement the later of its slot release and its region's preceding handoff plus the busy interval. This includes the transition from the last initial handoff. Busy service is in reservation order within a region. A region cannot use unused bandwidth on its neighbor.

The local staging clock starts a block at the later of its handoff and completion of previous local staging. The four warps in order become eligible at start plus 0, 1, 2 and 3 ticks, with the next block free to stage at plus 4. Initial age is the eligibility tick. For cases without staging use zero spacing throughout. Once active the warp follows the original scoreboards, arbitration and occupancy rules. Retirement still waits for the last dependent completion. A slot reserved for a handoff cannot accept another block while it waits. Distinct initial and replacement reservations do not assume a global drain.

## Checks

Verify both untimed controls against their independent frozen vector runs including issue signatures. For every input verify time, counts, lower service bounds, per-region totals, warp staging and admission clocks. Compare the per-SM batching implementation with full ordering on a predetermined sample, including every size. Join GPU timings only after the complete prediction ledger is sealed. Report raw error and within-10% coverage for both cards separately, changes per instruction path and shape, losses as well as wins, and sensitivity to membership and initial versus busy throughput. Do not select a winner for prediction using the observed results.

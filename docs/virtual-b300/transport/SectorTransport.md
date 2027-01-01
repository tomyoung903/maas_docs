# Transport across the noncluster corpus

These tests transfer two memory hypotheses to every noncluster, address-expanded operator in the frozen archive. We previously saw the device results for these programs and the errors of coarser models, plus partial simulation results for the common queue. The comparisons are retrospective. Existing timing samples do not enter any simulation. The plans for changed rules are recorded before scoring the five existing sector clocks or these new simulations.

## Frozen domain

Use exactly the 2,153 programs of the sector study from 20 operators. Preserve the two checked address expansions, per-SM issue and scoreboard rules, CTA cohorts, waves, 128-byte tags and 32-byte validity bits. A read touches the least-recently-used order. A miss allocates immediately. A store invalidates its sector without promoting the tag. Use 1,036,288 tags. Suppressed references cost no service. The absolute addresses are a normalized reconstruction. Exact physical routing is unknown.

## A two by two test

The two axes are the number of service queues (one or 240) and the minimum delay of a read (none or the independent B300 values). Both calls use the same setting. The first starts empty. Retain the tag and validity state on the repeat. All outstanding responses and service credits have drained when a wave ends.

The primary test uses 240 queues and no latency floors, denoted R0. This is a transfer of the service-only routing rule used for MLA. It tests whether local contention alone explains the difference. It partitions the nominal 7,680-bit interface into 240 hypothetical 32-bit service lanes. A queue accepts 1/240 of the aggregate rate. Map the normalized sector index s to (s XOR s>>8 XOR s>>16 XOR s>>24 XOR s>>32) modulo 240. This is a routing hypothesis. No part of the comparison assumes NVIDIA uses it. With one queue the same clock reduces to the earlier bandwidth-only rule C0. Both C0 calls must exactly reproduce every earlier summary field. Recompute those outputs and require exact equality before scoring the new results.

The sensitivity tests C1 and R1 add lower limits of 294 ticks on an input read hit and 434 ticks on a miss, rounding up the L2 and device observations of Table 3 in [the independent B300 study](https://arxiv.org/pdf/2612.19167#page=9). A hit on a pending fill also waits until the original data are available. A new fill waits for the later of its queue completion and issue plus 434. The same hypotheses apply to all global reads. This experiment makes no private stack or shared load change. It cannot measure whether that read actually goes to device memory. A store still incurs only the service price.

Each lane advances in integer credit units. For w lanes at issue tick t, service stops at max(old, t × rate) + 32 × clock × w in its own lane, where rate = 2 × 3996000 × 960 and clock = 2032000. The ceiling in ticks applies only to completion. There is no extra launch fee. Record requests per lane to check total traffic and the busiest lane. Every predicted wave must cover the exact service work of its busiest lane and its latest scheduled response.

## Scoring

Give every program equal weight. Use the original measured median and full sample range. Report mean and median absolute percentage error, signed bias, within 10%, range hits, all 20 operator breakdowns and equal-weight operator means. Keep each first, repeat and prior sensitivity separate. The ordinary device measurements did not explicitly reset the cache. Repeat and first are sensitivity comparisons with that same target, not observed cold and warm timings. Do not rank or select any new per-program rule using the results.

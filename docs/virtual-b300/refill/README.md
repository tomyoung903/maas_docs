# How fast must a B300 admit blocks?

At an assumed 2.032 GHz, admitting one block every two ticks across the entire GPU is too slow for some of the recorded refills. An upper limit on admissions to resident SM slots is a different quantity from an average launch rate at an upstream distributor. The distinction matters if blocks can wait in queues.

This is a retrospective test. We reused the two B300s' ordinary unclustered launches from [the block capacity study](https://tomyoung903.github.io/maas_docs/virtual-b300/capacity/). We never use the observed rates to generate a kernel-time forecast.

## Reproduction

Run these commands from the extracted directory with Python 3.11 or later. No GPU, Python packages or network are required.

    python3 -BSu reproduce.py
    python3 -BSu reproduce.py --lean --node

The optional switches use Lean 4.37.1 and Node.js 22. The first command checks the 884 histograms and the four complete normalized marker logs behind the numerical proofs. To rebuild the histograms from the [original capacity-results.zip](https://raw.githubusercontent.com/tomyoung903/maas_docs/f1a268ccfea6b55b859b3f94c58648a009cbb87b/tools/virtual_b300/packages/capacity-ab-d3313f8bcee851b9/capacity-results.zip), download it separately and run

    python3 -BSu reproduce.py --archive /path/to/capacity-results.zip

The archive's SHA-256 digest is d3313f8bcee851b9a0df980a2f523495f6572a4c10299d2f9ba14597bc9608ee.

Each six-word record has two reported SM IDs, two global timer readings in ns and two local cycle readings. All words are unsigned 64-bit, little-endian. The first pair of times has a common offset subtracted per launch. The cycle pair has a separate offset per SM. This test uses only the global timer for elapsed times. The sampler reads it inside the block, once near entry and once near exit. It writes the results after both reads. The assembly for the central example contains two reads of SR_GLOBALTIMERLO around the work loop. Only one thread per block provides the values.

## Assumptions for the inference

- Each admitted block reserves one occupancy slot through its end marker. There is no preemption or migration that frees that slot in between. For the central case each of the 148 SMs has room for at most 16 such blocks at once. The occupancy API returned 16 on each GPU. Identical reported SM IDs at the two markers support this assumption without establishing continuous residence.
- A common shift of the entire timeline has no effect. Each reading can be off by at most e ns relative to that timeline. For the reference calculation e is 32 ns, also the observed granularity of the stored times. Granularity does not prove an error bound. If comparisons across SMs have larger skew, use the sensitivity calculation.
- The clock cannot exceed the assumed F MHz in the window. We start with 2,032 MHz. The rate is a ceiling on arrivals into slots in **every closed time interval**, with a free burst B at the left boundary. It is neither a guaranteed service speed nor an average over the whole computation. One arrival every two cycles implies B = 1 and rate = 1/2.
- We allow any nonnegative delay between entering a slot and sampling the start marker, and between the last marker and release. There is no CTA index order assumption. Times in Lean use any positive integral number of subunits per nanosecond and an arbitrary origin.

NVIDIA describes the [PTX global timer](https://docs.nvidia.com/cuda/parallel-thread-execution/#special-registers-globaltimer-globaltimer-lo-globaltimer-hi) as target-dependent. The [discussion of wave launches](https://forums.developer.nvidia.com/t/the-latency-of-wave-launch/337324/2) gives a typical busy launch rate for context. It provides no guarantee about B300 slot admissions. We test a precise interpretation as a hypothesis. A queue that has already issued work can supply blocks in a burst even if an earlier stage is slower.

## Derivation

For two marker cutoffs u ≤ v let A(v) count start markers at or before v, and let E(u) count end markers strictly before u. Let C be total capacity. Consider how a block in A(v) could have entered the machine.

1. Its end marker was recorded before u.
2. It was in a slot just before u − e and had not released it.
3. It acquired a slot within the closed interval [u − e, v + e].

These sets can overlap. They cover all A(v) blocks. The first two groups account for at most E(u) + C, so at least N = max(0, A(v) − E(u) − C) admissions occur in that interval. This argument uses no launch-to-marker lag estimate. A rate ceiling p/q with a burst allowance B therefore requires

    1000 q max(0, N − B) ≤ (v − u + 2e) F p.

The main test takes u to be the earliest recorded end marker. Then E(u) = 0, even with ties. It evaluates every distinct start-marker value v at or after u. Between two such values the count cannot rise and time only increases. There are two useful maxima. The largest necessary **rate** maximizes (N − 1) / (v − u + 2e). The largest necessary **clock error** at a fixed rate maximizes 2000 (N − 1) − F (v − u). They can use different v.

## The two boards

The main kernel has one warp per block, four barrier IDs, no dynamic shared memory and 22 registers per thread. A grid has 4,884 CTAs. Both cards have exactly 2,368 start markers before any end marker. The starts precede the earliest end by more than twice the reference allowance. Under these assumptions all slots were in use at once. The ordering of all blocks within a window can be arbitrary.

In recorded launch 296 on card A, the earliest end marker occurs at 129,280 ns. At 130,400 ns there are 4,045 start markers. At least 1,677 admissions fit into at most 1,184 ns after tolerance. The rate must reach at least 52,375/75,184 blocks per tick. Card B has 4,516 start markers by 130,688 ns after an earliest end marker at 129,248 ns. At least 2,148 admissions in 1,504 ns require 268,375/382,016 blocks per tick. Under a half-block rate, the maximum counts allowed are 1,203 and 1,529. These are conditional lower bounds on performance required from a model, with each board checked independently.

In the same two windows, keeping the half-block ceiling while relaxing one assumption at a time would require at least 2,832 and 2,856 MHz, a free burst of 475 and 620 blocks, or 20 and 21 slots per SM. Using the later cutoff for the error test requires at least 295 and 353 ns of error allowance per endpoint. None of these changes is claimed to suffice. The other repetition, launch 334, also rejects the half-block ceiling on both cards.

## How often the bound fails

With e = 32 ns and F = 2,032 MHz, the ceiling fails on 9 of 336 launches per card in the original allocation test and 4 of 106 on A and 3 of 106 on B in the separate confirmation set. Across all 884 launches, 25 reject it. Four still reject at 256 ns, two on each card. At 512 ns none rejects. Absence of a contradiction does not identify an admission rate. Every count refers to the first-end cut, even if a different interval would be stronger.

## What Lean checks

BurstAdmission.lean proves the interval inequality for arbitrary lists of blocks, with explicit hypotheses about markers, rate and capacity. BurstCert.lean joins count certificates. Each BurstA or BurstB module checks 4,884 global marker pairs and the numerical rate, clock, burst, capacity and error bounds. All six modules compile without placeholders or a native decision oracle. Reproduction ties every pair to the corresponding field in the compressed input. Python and JavaScript separately find the extrema. The remaining launch histograms have arithmetic checks, without individual Lean certificates. The hardware hypotheses and the fidelity of the timestamp recorder remain empirical.

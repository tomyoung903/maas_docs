# Finite read bursts with whole-tick grants

The model takes a total number of outstanding 512-byte reads and a positive burst length. It computes the earliest time when the entire burst can be ready, subject to the queuing and grant rules below. This is an optimum over legal calendars that always have enough independent work to issue. An application with dependencies, cache hits, stores, other activity or a limited supply of instructions can have different performance. No target timing appears in this package.

## Run

Extract the folder. These commands are relative to its root. The calculator only requires Node.js 22+. Checks use Python 3.11+ with assertions enabled. No GPU or network access is needed.

    node build/calculate.mjs 7337 7368
    node build/calculate.mjs 7337 7369
    node build/calculate.mjs 7337 1000000000000000000000000000000
    python3 -BSu verify.py
    python3 -BSu verify.py --queues
    python3 -BSu verify.py --fresh --queues

The first argument is total capacity k. The second is the packet count N. Packet indices start at zero. The last index n is N−1. In the first example, 7,368 packets take 1,994 ticks. Unlimited slots would take 1,993. Adding one packet leaves the completion time at 1,994 and increases the unlimited result to 1,994. Equal clock readings can therefore hide link idle time.

The default check uses 39,635 questions, including 165 larger cases sampled for exact integer agreement. It also compares two recurrences for 1,600,000 positions. The inputs file has three space-separated columns. They are k, N and the independently determined scaled service start, with a dash for the large cases. The output file digest is included in verify.py. The queue option regenerates the input file with Python. It tests selected short bursts for every capacity from 1 through 7,339 and replays 4,300,043 transitions using the two original queues. The last command also requires Lean 4.37.1 and leanchecker. It compiles 31 modules from source, runs Query.lean on the same questions, demands identical text outputs and replays the proof in a fresh environment. It can take several minutes.

## Exact model

A cycle has 14,985 reduced service units. Take a 2,032 MHz clock, a faster first service queue at 23 TB/s, a second at 7.67232 TB/s and a delay of 994 cycles. For the numerical basis and the limitations of those rates see [the locality study](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/transfer/replicas/feedback/starts/memory/locality/). Each packet is an independent read missing every cache. Both queues are FIFO, with a common ordering for simultaneous admissions. The service start X is the raw completion of both queues less the packet’s own service at each. A slot remains occupied until ceil(X/14985)+994, measured from the start of the run. A new packet can use a slot at its release tick. Number the slots 0 through k−1. Slot s belongs to streaming multiprocessor s modulo 148. Grants at one SM must be at least four ticks apart. The stream starts at tick zero and both queues start empty.

For every k>0 and n≥0 the optimal service time obeys

    X[0] = 0
    X[i] = max(X[i−1] + 2032, 14985 × (994 + ceil(X[i−k] / 14985)))

Omit the second term when i<k. The earliest completion of N reads is ceil(X[N−1]/14985)+994. The maximizing path reported by the calculator starts at index zero. Each occurrence of offset b advances k+b packets and contributes 994+ceil(2032 b/14985) full cycles. Every unused advance contributes 2032 reduced units. This path is a lower bound. The proof also constructs a matching legal grant at floor(X[i]/14985) with a permutation of the slot numbers.

## What Lean checks

* SourceTime through Striped establish the queue conversion and the underlying timing and slot rules. Trajectory and Finite prove an optimum for every prefix, including the SM spacing condition. A competing prefix need not extend to an infinite path.
* Bursts through Ticks convert the exact result into scalar max-plus recurrences. The baseline is the unlimited-slot time. Each additional term is the same output at a fixed positive index shift plus a fixed nonnegative weight. ShortRange through ClockMinimal establish two lower bounds for this representation using k=5,920 (40 per SM). Exact service requires eight terms in the worst case. Observing only whole ticks needs five. The lower bounds allow alternative shifts and weights. They do not apply to arbitrary data structures or programs.
* FirstLoss through Horizon prove the first length with a visible penalty and the last length without one for every k. In particular 7,337 slots lose their first tick at length 7,368 and their last tie occurs at length 88,709. The theorem uses zero-based indices, so these lengths are 7,367 and 88,708 inside the proof.
* Profiles, BuildBurst and Upgrade optimize all paths containing a fixed number of jumps. Slide, Regions and TailBands show how changing that number by one or by a whole period changes the result. ThirtyTwo and ExactBurst prove that 32 arithmetic candidates suffice for every input, independent of the burst length. It is an upper bound on candidate count. Integer arithmetic still scales with number length. ExactBurst includes a closed theorem for a burst of 10³⁰ reads.

The browser code constructs the best path by distributing upgrades across jumps. The Lean function uses closed integer formulas. Agreement between the implementations on a finite sample is a software test. The universally quantified exact result is for the Lean model. Physical B300 capacity, grant behavior and the workload assumptions still require independent evidence.

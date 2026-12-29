# FlashInfer softmax on two and four blocks

Run the CPU replay with Lean 4.37.1, leanc and Python 3.10+ on Linux. No CUDA, GPU or Python packages are required.

    python3 -BS exchange_replay.py
    python3 -BS exchange_replay.py --lanes --sweep

The first run builds the scheduler, checks theorems, and performs an independent per-tick verification of both memory rules. The extended run verifies all warp routes and lane addresses twice, checks each release at six predeclared transport delays, and can take several minutes. Timing reference data are read only by the checker and final comparison. The input programs contain neither empirical latencies nor operator identities for the scheduler.

## Evidence chain

* The archive starts after static instruction extraction. The control inputs contain the integer calculation for each branch. The two alternatives represent success at the first test and a miss followed by success. Both issue the sleep, recheck and branch once. Repeated retries, the wake-up latency and an actual upper bound on waiting are unknown.
* SoftRun checks an address projection of the binary against the row and peer formulas used by the upstream kernel. The barrier encoding, word permutation, single elected lane and uniform initialization are explicit assumptions. The aliased temperature array is disabled. The four-block launch has 1,024 active elements in its final 2,048-element chunk. The transfer accounting covers all reads and writes. It does not check floating-point output values.
* SoftStep adds the cluster exchange to Fabric. The model uses static cyclic placement and groups identical SMs. A warp can send one 128-byte packet split between two recipients. Each peer has two independent 16-bank receive ports shared by all its resident blocks. A packet occupies one port for one tick. Receipts queue in grant order. In the primary model no transport delay is added. The other delays are hypothetical, with no selection or fitting to data.
* SoftLaw proves the mapping is bijective for every even cluster size, each receipt can be posted only once, and the gate cannot release before every sender and the local arrival. This result is conditional on correct extraction and the meaning of a completed receipt. It is not a silicon progress theorem.
* soft_cross.py issues instructions by scanning all eligible warps on every tick, reconstructs each byte at the destination, and compares the whole trace including gate times. The final medians use 21 retrospective isolated B300 activations per shape.

Source for the layout and protocol

https://github.com/flashinfer-ai/flashinfer/blob/63fc08d161e2e1fc0627d95c28ddc8fcd6ff60bd/csrc/cake_blackwell_softmax_cached_cluster.cu

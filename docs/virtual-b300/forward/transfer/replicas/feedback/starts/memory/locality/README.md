# A complete supply law for a cold read path

There are two checks in this directory. The first proves a capacity and rate theorem about a specified FIFO model. The second runs a virtual chip on two untimed numerical programs. It supplies eight conditional forecasts per program. No B300 observations of these particular tests are included. The published measurements motivating the choices are listed in `build/Sources.md`. Keep the unadjusted predictions separate from the supply bound.

## Run on a CPU

Use Python 3.11+ and Node.js 22+. Run from the extracted root with assertions enabled.

    python3 -BSu verify.py
    python3 -BSu verify.py --fresh
    python3 -BSu verify.py --compile
    python3 -BSu verify.py --run both --workers 2

The first command checks digests, recomputes the arithmetic, tests the JavaScript implementation and validates both sets of 64 simulation records. The second also requires Lean 4.37.1 and leanchecker. It checks the nine Lean modules and replays the imports. The third requires Clang and LLD 23.1.3 with wasm32 support and demands byte-identical modules. The last also needs a C++17 compiler (tested with GCC 13.3). It takes longer. It runs both the batched and chronological schedules in temporary directories and checks the recorded output hashes. Use `--run pre` or `--run precheck` to run only the batched or chronological check. No CUDA, access token or network connection is needed.

## Read the proof

Index independent 512-byte read packets by grant order, with ties broken by index. A slot lasts until the packet is ready. A simultaneous release and grant can use the same slot. Each slot belongs to one of 148 SMs according to the slot number modulo 148. Grants on that SM are at least four ticks apart. There is no issue dependency, instruction supply limit, cache reuse, write, interference or limit on the number of ready independent requests.

* SourceTime.lean reduces the two FIFO recurrence to one service start. The shared L2 service is faster than the HBM stage. Every read is a full miss. If the next integer grant time is t and the previous service started at s in units of 1/14,985 tick, this start is max(14,985 t, s + 2,032). The response arrives 994 ticks after that start rounded up. The path floor includes its own transfer service.
* Pacing.lean proves that ticket reassignment cannot beat the delay between ordered reads i and i+k for k slots. A finite startup allowance is arbitrary and independent of the length of the prefix. A rate q/p means q packets every p ticks in this bounded-lag sense.
* Clocking.lean uses grant times floor(i p/q) and cyclic tickets. It proves that one constraint for every nonnegative integer b is necessary and sufficient. The condition is (994 + ceil(2032 b / 14985)) q ≤ (k+b) p. Here i+k+b is the first request constrained by the packet b positions after i when k later grants can exhaust the tickets.
* Vertices.lean and FiveCuts.lean show that b = 0, 1, 15 and 59 plus the HBM bound suffice. FourCuts.lean drops b = 59 when k is a multiple of 148. Striped.lean gives a constructive schedule for every positive integer capacity, respecting each SM's grant spacing. To keep a short final group from colliding with the first SM of the next rotation, insert it halfway through the preceding group.
* Obstacles.lean and MinRate.lean prove minimum cardinality within the stated class of constraints. At a fixed denominator of one million ticks, every individual rejected region must be closed under exact integer midpoints. This covers affine inequalities. Each listed bad point is impossible. Every midpoint of two different listed points is possible. No such constraint can reject two of the points and accept all feasible inputs. The same lower bound therefore applies to any such representation valid over every positive rational rate. We make no assertion about the length of an arbitrary logical formula or a complete model of GPU kernels.

## The vector test

Input `69df9f834739c46b` is BF16 fmax on 16,192 blocks. Input `5c15092cac1861a9` is FP16 addcmul on 11,777 blocks. Each is repeated twelve times with no intervening target work. Each run starts with all target lines absent. There are eight hypotheses (numbered 0 to 7) and four fixed seeds (0 to 3). Rule 4 was designated before the replay. Each value in `summary/pre.json` under `sum4` is the sum of four unrounded cycle counts. Divide by 8,128 to obtain the mean in µs. `summary/pre-detail.json` preserves each seed. Its five source counts per launch refer to local hits, local misses, copy hits, remote home hits and remote home misses. Peaks count outstanding 512-byte reads on the busiest SM.

The proofs abstract one kind of traffic in rule 4. Coverage of the numerical engine by the C++ and WebAssembly checks is separate. The address map, copy behavior, 994-tick response path, available SM credits and transfer of the published timing data to these workloads remain hypotheses. A capacity necessary for an ideal read stream does not predict a kernel's execution time by itself.

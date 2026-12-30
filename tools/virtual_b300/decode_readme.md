# Virtual B300 decode replay

One paired-CTA program for BF16 latent-attention decode. Sixteen sequences, 8,192 tokens each, 128 query heads, a 576-component key, a 512-component value, contiguous 64-token pages and one split. One representative pair of blocks is synchronized with 15 copies. The archive contains neither hardware durations nor fitted constants.

## Running on Linux

Use Python 3.11 or newer with its standard library and Node.js 22. Lean checks require lean and leanc 4.37.1 on PATH. The separate traversal uses a C++17 compiler. Extract the ZIP and run these commands in its directory.

* `python3 -BS verify.py` checks the hashes, the browser engine at selected capacities and its first disagreement with each full virtual rerun.
* `python3 -BS verify.py --lean --all` adds the whole-domain Lean and C++ checks. On one CPU the native Lean check can take a minute or two after compilation.
* `python3 -BS verify.py --kernel` reconstructs the input packet log from the virtual program. This runs all 1,107,811 warp grants in Lean and a second implementation of the clock logic in Python. Allow a few minutes and several GiB of free RAM.
* `python3 -BS verify.py --reruns` repeats the full execution at every size in margins.json. This takes substantially longer. Combine flags to run all checks.

The pack contains the normalized, untimed program, the per-instruction resource descriptors, two synthetic address layouts and the 30 relocation sites. The public source revision is https://github.com/vllm-project/vllm/tree/5443de9e975463966b139b7d0432f074b3f0cfc2/csrc/attention/mla . No cubin is required. The replay uses the already lowered program and checks the trace. It does not redo the original disassembly or establish that a hardware launch used an identical binary.

## What is being checked

The observer sees memory instructions in reference issue order. An entry has an instruction index, issue time, end of the local service, an expected completion to test and a list of packet requests. The local service is derived from the untimed instruction fields. Each packet has a dense identity, a two-bit class and the mask of 32-bit words written. The expected completion is consulted only after servicing the grant. The first different completion stops a branch. Up to that point the controller has received the same timing replies. The replacement store and its link credit remain private to the memory engine. Whenever a complete rerun is shown, the full warp machine proceeds beyond the first divergence using its actual new state.

The reference cache is fully associative with 132,644,864 bytes. Packets aggregate corresponding 32-byte sectors across synchronized copies of the program. A sequence-length packet weighs 64 bytes, a page-table packet 256 and other packets 512. First contributing lane orders packets. Updating one makes it the newest. Allocate on a write without a prior read and mark its word mask. Reject an incomplete dirty victim or an attempted read before its full overwrite. A dirty eviction waits for its service and contends for the same transfer link as a fill. Outstanding fills are merged. The model assumes 2,032,000 kHz for the SM, 3,996,000 kHz for double-rate memory, a 7,680-bit bus and a 2.25 PFLOP/s dense BF16 peak. These are resource assumptions, not measured instructions per tick.

## Evidence and limits

* Victim.lean proves the interval criterion for a fixed eviction sequence, including adaptive controllers. CacheSpan.lean proves a lower bound on the next possible threshold for the listed batch sizes. MlaGeometry.lean and MlaSectors.lean treat tile coverage and traffic.
* AllCapacity.lean proves a general checker correct for any pure machine that can ask whether a threshold fits. Its result can depend on all previous answers. DecodePartition.lean instantiates it with the packet cache. The theorem is conditional on the executable returning true. A native run obtains the Boolean from the specified input. The large calculation is not a kernel reduction in the theorem prover.
* decode_partition.cpp uses mutable links and rollback instead of the Lean persistent maps. A zero maximum means the unbounded last interval. The columns record inclusive endpoints, the verdict, number of prior agreeing grants, instruction index, expected and computed finish, and packet, eviction and traffic counters up to that instruction. Verdict 0 means the full schedule matched. Verdict 1 means a different completion. Other codes indicate failure and are rejected.
* A matching reference event stream is a stronger requirement than an equal final clock. The checker does not classify all capacities by the final clock. Numerical agreement between implementations is evidence for these executions. It is not a theorem about the B300's physical cache, arbitration, issue rate, clock, or numerical output.

A second test of the resource assumptions requires independent hardware runs. This package contains synthetic addresses and timing projections only.

# Two small vLLM matrix products

Run this archive on a Linux CPU with Lean 4.37.1, leanc and Python 3.10 or newer. Allow several minutes and 2 GB of temporary space.

    python3 -BSu thin_replay.py

No GPU, downloads after installing the tools or Python packages are needed. Extract to a writable directory. The program builds in a new subdirectory, removes it on exit, and checks the output before comparing with the B300 medians. Each input has 21 readings, stored in observations.json. No reading is an instruction cost.

## What runs

* The starting point is a pair of lowered, anonymous instruction sequences, with register and predicate dependencies, a grid, and a statically assigned resource class per instruction. Two virtual address layouts stand in for allocation. The harness supplies shape, grouping, tile and clock parameters. The compiler, numerical matrix products, and conversion to this format are outside the replay.
* Program 8 runs all eight clusters together. Each cluster has four blocks in one row. Each pair of blocks works on a 128 × 64 output tile with 32 of the 64 columns outside the transposed problem. The checker reconstructs all 65,536 output elements from store regions and audits the descriptors, grants, barrier phases, byte totals and cancellation attempts. Tested combinations are two layouts, three memory rules and two poll policies.
* Program 25 replays each of its 32 blocks with a private copy of the machine, then takes the maximum time. Its physical overlap is an assumption. The independent checker reconstructs both operand tiles, scale words and all scalar stores from their coordinates. It compares grants under two layouts, two memory rules and two poll policies. The instruction identities, issue and completion times, lane masks, barrier fields and port timing agree under the recorded projection for the 64 cases of each policy pair.
* The service model uses 148 SMs, a 2.032 GHz virtual clock and an external link of 7,680 bits at twice 3.996 GHz. It assumes peak service, a particular arbitration order, bookkeeping for outstanding copies and an idealized polling protocol. Streaming charges all requests. Resident drops external charges. Cold coalesces repeated requests for the same tile, including outstanding requests. These rules describe alternatives. They do not identify the physical policy.
* Receive.lean proves sharp bounds on a pair of synchronized destination queues with both ports free at the start and all requests already granted. The proof is independent of the kernel. The Python witness checks those preconditions on both virtual layouts, the 40 remaining packets and the later kernel milestones. The assertion that one machine order saves 128 ticks is conditional on this execution model.

## Two senders

ShufflePorts.lean checks the 70 labelled orders that preserve both instruction sequences. Each sender makes two private transfers of 8,192 bytes and then two multicasts of 2,048 bytes. Both receivers serve 128 bytes per tick. Of the 70 orders, 36 take 192 ticks, 24 take 256 and 10 take 320. The first multicast removes all slack between the two port positions. Only the other sender can have private packets left to send, so every remaining packet uses that port. The same counting rule extends to other sizes through the first_shared theorem. No assumption of equally likely orders is needed.

## Reading the checks

op.cost contains the unit number, work, width and static instruction-control bits. The scheduler reads code0.txt or code1.txt and op.cost. Only the verifier compares generated logs with checks.json and witness.json. Only the final comparison needs observed durations. Nothing here proves that a B300 implements the same transition relation, that this is an exhaustive search over GPU schedules, or that the generated kernel has optimal runtime.

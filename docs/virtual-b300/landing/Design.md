# When does an asynchronous copy write shared memory?

The issue of a copy, the return of the read and the write at its destination are separate events. In the earlier routing model the destination port was reserved immediately, even if the data returned much later. It still waited for the read before marking the copy complete. The new experiment changes which cycles are reserved and what makes the copy complete. It does not change the static instructions, occupancy, launch price, per-sector queue work or input addresses.

NVIDIA describes the ordering obligations in the [PTX asynchronous copy and wait instructions](https://docs.nvidia.com/cuda/parallel-thread-execution/#data-movement-and-conversion-instructions-cp-async) and the [CUDA best practices guide](https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#asynchronous-copy-from-global-memory-to-shared-memory). The asynchronous instruction lets the issuer proceed before all destination data is ready. The grouping and waits carried by the instruction trace still apply. These documents do not specify which cycles the device uses for individual writes, arbitration with a tensor read, or the capacity of the return path.

## Fixed controls

Use all 197 keys from the latency experiment. They represent 202 earlier inputs, 90 shapes previously tested on two devices, and 60 length settings for a single-graph intervention. These are 347 unique shapes represented by 352 labels. No timing from these kernels is an input to execution. Repeat all cases with the following four existing memory rules.

- 0000 uses the original issue and bandwidth costs only. It is the primary comparison.
- 1210 applies the fixed read hypotheses from the independent B300 experiment in [Table 3](https://arxiv.org/pdf/2612.19167#page=9), private stack and shared read delay. It is a separate sensitivity test.
- 1211 additionally merges eight partial output writes.
- 4210 tests charging the input miss delay after queue admission.

Test each rule with each of the following five policies, recording a pair of complete calls. The declared primary change is 0000 with policy 3. Keep 1210 with policy 3 as the comparison with external latency hypotheses. Preserve every other combination. No choice will be made by fitting or ranking errors.

0. Retain the original shared port booking at issue. Check every common field and decision comparison against the earlier runs.
1. Put the entire destination write on a separate per-SM port after all its sectors return. This port is private to asynchronous writes and accepts at most 128 bytes per tick.
2. Use the separate port with four 128-byte pieces for a full 512-byte transfer. Each piece waits only for its own data. The remaining transfers take one slot.
3. Place the whole destination on the same per-SM port that serves shared loads, stores, remote writes and tensor reads. Wait for every sector before starting the first transfer tick.
4. Share the port as in policy 3 but split the transfers as in policy 2.

For policies 1 through 4, a transfer must start strictly after its issue. The latest arrival time of all replicas and sectors of the piece is its other lower bound. When no global sector is requested, the destination is still written. Reserve the first free interval at or after the bound. Reserve in issue order, then in increasing source-tag order inside the instruction. Later reservations can still fill earlier holes. All booked work occupies integral ticks. The LSU retains its previous issue interval. The copy finishes at the later of local processing and the end of every destination reservation. The first and second invocations have separate port calendars. Cache state crosses the call boundary. Every change is local to the copy instruction or the resulting resource contention. These are five models, and no physical scheduling law is implied.

## Evaluation

Before scoring, save the complete timing tables. Compare both clocks and grant sequences with the old rules. Compare the error in first-call time on 202 original inputs. Report both absolute call errors on the 90 shapes on each board. Report change in paired ratio, sign and coverage of the original trial ranges. Prior results on the two devices are known. These are retrospective comparisons. Keep the single-graph forecasts separate until tested. A miss in the timing prediction cannot justify changing a constant.

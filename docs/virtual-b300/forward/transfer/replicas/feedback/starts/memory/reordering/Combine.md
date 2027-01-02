# Can two stores share an external transfer?

## Evidence and scope

This follows the 408-input schedule study. All timing labels have already been seen. A 6,048-row RMSNorm with static quantization issues eight partial stores to each distinct 32-byte sector. Billing one synchronous external transfer per store-sector request would require 198,180,864 bytes. Even an 8,000 byte/ns link sustained over the largest warm timing plus 32 ns can cover only 189,952,000 bytes. This contradiction concerns the billing rule. It does not prove hardware write combining, a particular bandwidth, or the state of the cache.

Use exactly the 408 inputs from the schedule study. They have distinct read and write sets, and fit in the virtual tag capacity. Keep all 12 LayerNorm controls. Treat the 12 RMSNorm static quantization inputs as discovery. Treat the remaining 384 as the comparison group. Report every group, every operator and the earlier 396 transfer cases together. Subdivide by whether the store count exceeds the number of distinct stored sectors, using only the input trace. Keep all 23 scratch conditions in the original order, the 13 retained rounds and the same scoring rules. No fit, timing correction, operator-specific lookup, or selection of a better rule per target.

## Hypotheses

Keep all R1A rules including the 240 lanes, memory rate, 2,032 MHz, 294 and 434 tick floors, fixed issue discipline, scoreboards, allocation and full wave drains. Keep all local store issue costs and the invalidation of partial writes unchanged.

* Separate is the published R1A rule. Every request pays for a new external transfer.
* Waiting is the primary alternative. When a store reaches its lane, test the most recently reserved store for the same sector. If its service has **strictly not started**, combine the new store with that reservation and return its completion time. Otherwise enqueue a new transfer. Each new sector reservation remains available for merging until its service starts. Equal start and arrival times always pay. No lookahead, additional time constant or change in cache history is allowed.
* Warp is the same mechanism with the added restriction that the latest reserved store came from this same logical warp. No other reservations are inspected.

Stores to different bytes of a sector are modeled as potentially eligible to share a transfer. The experiment tests timing only. It provides no memory-correctness claim or visibility rule. The hardware may instead retain dirty sectors through kernel completion or use an entirely different service path.

## Invariants and metrics

Require reserved plus merged writes to match the reconstructed request count exactly. Every distinct output sector needs at least one reservation. Require a merged store to wait for the original exact queue completion. Verify zero merge count if the write stream is injective. In that case equality with the separate policy follows by induction on issue events, and the earlier clocks can be reused. Rerun the unchanged comparator on every repeated-write case and a control from every remaining operator. Include a check with exact ties at the service boundary, multiple requests within a reservation, and a change of issuing warp. Check selected time lines independently.

Evaluate the mean absolute error in the 22 changes versus no sweep, the mean absolute percentage error of the 23 absolute timings, and the 320 MiB minus no-sweep change separately. The primary question is whether Waiting improves absolute timing on RMSNorm without raising the change error on the 384 comparison inputs. Publish failures and ties. Keep the earlier predictions and measured data intact.

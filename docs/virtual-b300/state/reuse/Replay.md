# Repeated sectors across two prime calls and an intervening sweep

This is a retrospective diagnosis. The 38-operator comparison exposed an especially large error on LayerNorm. Resolve the error there first, then use the same code unchanged on the rest of the address-qualified programs. This is a conditional replay of recovered control paths under two synthetic relocations. The underlying timings are already known. Freeze each prediction set before calculating its scores. No application times, residuals or operator-specific prices enter the new clocks.

## Evidence

For the initial test, require the original 32 × 4 block on all twelve grids. Each block owns one 4,096-wide row. A 32-row untimed trace and the transferred catalog must agree instruction by instruction. Check both relocations on all rows in Lean and C++. Independently regenerate the compact sector stream from the checked warp template and require byte equality with C++. Keep the assumptions that the binary and paths are unchanged, counts are exact, status exceptions are clear and the tensors are disjoint and aligned. This does not identify physical addresses.

## Rules

The primary rule R1A extends the previous transport simulation. After two calls, insert the distinct scratch read and write tags, then run the target again. Maintain full associativity with 1,036,288 tags, true LRU on loads and stores, sectors of 32 bytes, tags of 128 bytes and four validity and response timestamps per tag. On a store, pay service, touch the tag and invalidate only that sector. All loads to a pending fill wait for its completion. All queues drain at each wave boundary. Charge no work for elapsed idle time. Only the last replay is timed. A change of footprint has no explicit price. Entrance state alone mediates it.

Use the exact existing per-SM issue order and scoreboard and 240 service lanes with the same synthetic hash. The independent pointer walk gives the same latency assumptions of 294 ticks for hits and 434 ticks for misses as the transport study. Neither number is a proved hardware guarantee. The service rate is 7,672.32 bytes/ns and the clock is 2,032 MHz. No added launch constant. At zero sweep and full eviction, compare against repeating the exact clock, with the full-eviction time equal to a first call. With a disjoint complete footprint fitting in capacity, the second call must have zero misses. Also verify the tighter within-call bound derived for LayerNorm.

## Controls

A allocates tags on write. N bypasses tag promotion and allocation on stores, invalidates the written sector if present and inserts only read tags for scratch. D and M apply the same two policies with floor(2 × 1,036,288 / 3) tag slots under the balanced replication hypothesis. C uses the shared queue, R uses 240. A zero in position two turns off both latency floors. Run R1A, R1N, R1D, R1M, R0A, C1A, C1D and C0A. Publish each result separately. Use the same clock on all sizes. No selection by shape.

A scratch intervention can be represented by distinct fresh tags in order of last use. After the two primes, all target entries are older. Every distinct scratch access displaces the oldest target if necessary, until no targets remain. Only the number of distinct scratch tags matters for this disjoint intervention in a fully associative LRU. Cap the inserted count at capacity. For an entire footprint fitting with the scratch tags we can omit them, as they cause no eviction and no later access can refer to them. Audit with explicit, uncompressed insertions.

## Score and transfer

Use all 23 conditions and 13 shuffled rounds after the discarded round. Compare the median response with the baseline under the identical target, excluding only the reference when computing change error. Report mean absolute error of changes, signed bias, percentage error of absolute durations, fraction within 10%, all individual sizes, all paired interventions and the 320 MiB endpoint. Keep the prior union, copies, always-cold, always-hot and zero-change results unchanged. The primary question is whether the change error falls against both prior union and zero change. Show the effects on absolute error even if they disagree. Include every supported additional operator in the transfer report. Report coverage and all exclusions. No board activity is caused by this replay.

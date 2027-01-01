# Which read slots matter?

These are conditional optimization results on one projected FP16 cosh program. All times are simulated ticks. No hardware measurements of this kernel enter the calculations. The 2,367 and 2,368 block grids belong to the [second held-out panel](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/). These sensitivity experiments leave its original predictions unchanged.

## Replay on CPU

Use Python 3.12 on Linux. The independent replay uses Node 22. The proofs use Lean 4.37.1 with the core library. There is no GPU, Python package, external optimization solver or other data download required once the archive and these tools are installed. Use a writable directory. From the extracted folder run any of the following commands.

```sh
python3 -BSu run.py
python3 -BSu run.py --node
python3 -BSu run.py --events
python3 -BSu run.py --fresh
```

The first command checks the archive against the manifest, matches the 151 projected instructions to InversionInput.lean and regenerates 22 Lean source files from the numerical certificates. The second independently verifies the minimal row sets, all strict examples, both service queues and a sample of full warp schedules. The third checks all 48 reference placements, using both event orders for 96 full simulations comprising 137,277,120 warp issues. The fourth compiles all 195 local Lean modules and runs leanchecker with --fresh. This can take several hours. Use --lean to omit the second kernel pass. With --resume the script reuses local compiled modules if available and if their source, dependencies, Lean version and output hashes match.

In build, Minimum.lean imports both main results. Placement.lean gives sharp extrema, minimax bounds, first-is-worst examples and a single assignment that attains all four fixed-quota optima. StoreFormula.lean removes the remaining queue variables from the time test on this exact program. Minimum.lean then establishes the unique smallest subset of a specific finite list of inequalities. Read those three files first. For direct integer checks, see tails.mjs, prove.mjs, limits.mjs and dual.mjs. check.mjs compares every memory event with the separate warp-by-warp implementation in mixed.mjs. The inputs are anonymous. summary/tails.json contains the smaller certificates and witness assignments. The optimizer used to discover candidate assignments is outside the proof. Approximate search diagnostics in extremes.json play no role in any theorem.

## The machine

Each grid fits in a single resident set. The first block on abstract SM j gets its first warp at floor(j/4). Further blocks on that SM start every 37 ticks. Each has four warps, each with a read of 512 bytes, arithmetic, a full 512-byte store and exit. The arithmetic control and dependency instructions are fixed. The interpreter has 21 or 22 whole outstanding read positions per SM. Each position requires sixteen 32-byte sectors. An assignment chooses the 148 capacities before scheduling and keeps them for the launch.

At 294 ticks the read must hit the first memory queue. At 434 ticks each read can stay there or also visit the second queue. Every store uses both. Both the data dependency and the read position are released at the stated delay or service completion, whichever is later. The proof checks that the chosen service deadlines always hold, so the local schedules can be generated independently and combined. The global service order may permute commands at each tick and every allowed read destination is possible. The proof does not allow reordering across ticks or a different per-SM scheduler.

The queue service durations are L/D and H/D ticks with D = 1,077,046,875, L = 48,719,232 and H = 146,050,000. These model 23 TB/s and 7.67232 TB/s for a 512-byte command at 2,032 MHz. The two delays, instruction rules and server assumptions are inherited from the [earlier study](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/inversion/README.md). They are shared hypotheses. The actual response times for this kernel on the B300 remain unknown.

## Sharp results

| Blocks | Delay | All assignments | Exactly 93 larger SMs | First 93 | One fixed choice of 93 | One fixed choice of 84 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2,367 | 294 | 3,739–3,766 | 3,742–3,752 | 3,752 | 3,742 | 3,742 |
| 2,367 | 434 | 3,568–3,598 | 3,568–3,576 | 3,576 | 3,568 | 3,570 |
| 2,368 | 294 | 3,741–3,769 | 3,745–3,754 | 3,754 | 3,745 | 3,744 |
| 2,368 | 434 | 3,570–3,600 | 3,571–3,579 | 3,579 | 3,571 | 3,572 |

Every displayed endpoint is attained. There is no assertion that every integer between endpoints occurs. For the same grid size, even the fastest result at 294 is at least 141 ticks slower than the slowest at 434, with independent placements permitted. Under the fixed count of 93 the difference is at least 166. This model can produce the inversion while keeping every read on the first queue in both settings.

In a separate model of pre-supplied independent reads, at least 3,201 read positions are necessary and sufficient to sustain the nominal second-server rate indefinitely with bounded startup lag. Since 148 × 21 = 3,108, at least 93 positions must be added. The sector budget 148 × 347 = 51,356 permits at most 101 additions. The kernel contains other work and cannot be identified with that independent stream. A placement that satisfies the supply theorem can still be the worst of its class on the kernel.

Regret is measured against the best of all 21/22 assignments separately for each of the four scenarios. A single assignment within the sector budget can keep worst regret at three ticks. Two ticks are impossible, even without the budget. A witness uses 84 larger SMs. Requiring the independent-read supply guarantee as well changes the exact optimum to four ticks. A single 93-SM witness meets it. The 84 count describes one successful assignment, without claiming it is the only possible count.

## A minimal exact time test

Write W(t) for the number of stores issued at or after tick t. The deadline T passes if and only if every t from 0 through 3,407 satisfies

```
t D + L + H W(t) ≤ T D.
```

Every remaining store must clear the slower server. For the reverse implication, a conservative upper bound counts every remaining command on both servers. Before tick 961 there are at most 18,944 commands left. From tick 961 through 1,380 there are at most 12,136. These upper bounds finish by ticks 3,529 and 3,026 respectively. Every schedule has a store lower bound of at least 3,559 ticks. After tick 1,380 no new read remains, so the store-only test is exact. This reasoning also checks that the local work drains in time. Read timing still matters because it determines the store issue times.

| Blocks | Delay | Exact retained ticks, inclusive | Count |
| ---: | ---: | --- | ---: |
| 2,367 | 294 | 2,951–3,039 | 89 |
| 2,368 | 294 | 2,951–3,039 | 89 |
| 2,367 | 434 | 2,947–2,981 and 3,160–3,184 | 60 |
| 2,368 | 434 | 2,948–2,981 and 3,160–3,184 | 59 |

For a common test across all four, take the union, 2,947 through 3,039 and 3,160 through 3,184. This is 118 of the 3,408 original conditions. Each of the 297 case-specific retained conditions has a concrete assignment where that test alone rejects a deadline one tick below the actual finish. All other 3,407 conditions accept it. Any deletion would therefore change at least one answer. In the other direction, nonnegative combinations of retained inequalities and bounds on the maximum difference across all 148 local choices suffice to discharge the discarded conditions. A few rows need the fact that deadlines and counts are integers. The Lean proof checks all cases using integer arithmetic.

The mask in each witness is hexadecimal. Its least significant bit corresponds to SM 0 and a one selects 22 positions. The order of bits has no physical topology interpretation. The exact minimality concerns subsets of these particular store tests, with a separate assignment per launch and the stated issue rules. Different algorithms for computing time may use fewer operations. The proof does not identify the physical read limits, show that users can set them or prove an optimal execution on silicon.

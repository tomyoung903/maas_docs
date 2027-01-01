# Which part of a read goes to HBM?

This package compares two timing rules, replays their cache states and constructs tests to distinguish them. All inputs are numerical instruction paths or static geometry. No measured durations enter the simulator. The experiments use full-width vector kernels with disjoint arrays. The model's applicability to the B300 remains an empirical question.

## Running it

Extract **experiment.zip**. Use Node.js 22 for the simulator, Python 3.10 or later for verification, Lean 4.37.1 for the proofs, and a C++17 compiler named `g++` for the independent tag replay.

```sh
node replay.mjs fmax 16192 --launches 5
node replay.mjs f16-addcmul 11777 --layout contiguous
node distinguish.mjs 4 7 "[2,3,7,8]" "[2,6,7,8]"
python3 -BSu verify.py --cli
python3 -BSu verify.py --fresh
python3 -BSu verify.py --run both
```

The last command performs the longer numerical checks. It regenerates the 15 controls from the original hit and miss schedules. It then runs both chronological and accelerated schedulers against a separate cache simulation. Both check every input against the supplied record of that run. Results are local. No GPU, package download or network access is needed once the tools are installed. See [Simulator.md](Simulator.md) for the path format, service assumptions and compiler commands. Run the checks inside the extracted directory.

## What was compared

Both models assign half of a 512-byte memory packet to each partition, with an additional local copy of the remote half on reads. A home pair holds two adjacent 128-byte tags. A local copy occupies space but does not serve a home miss. Both charge identical L2 service to every packet, and full HBM service for writes. If one half is missing, the whole rule sends 512 bytes to the HBM server. The split rule sends 256. Both impose the same 434-tick lower bound for a miss. The cache persists between identical launches. Other state resets. Each launch runs to completion before the next begins.

The original 15 controls come from five paths at three sizes each. Every input has two layouts and two transfer rules. Execute up to 12 launches, starting with empty caches. Stop only on a match of every resident key in recency order or at the limit. A launch after recurrence uses periodic continuation of the exact state. Across the 60 sequences there were 310 explicitly simulated launches. A state recurred in 43 sequences. The remaining 17 give no conclusion about later convergence. Each scheduler processed 2,352,736,920 modeled grants. Their reported ledgers, packet traces and checksums agreed. A grant is one warp instruction issued by the model.

The native verification program reconstructs each cache as a queue of individual tags with last-access timestamps. The compiled model uses linked lists of pairs. The checker verifies the complete post-state and the home hit mask on each transaction, plus final L2 and HBM clocks. The evidence covers 38,764,568 read packets and 20,782,776 stores per schedule implementation. These are simulated events.

For the controls, see `review/halves/boundary/feedback/summary/controls.json`. Its four series for each job are whole alternating, split alternating, whole contiguous and split contiguous. The two SM groupings use even and odd IDs or the first and last 74. Both preserve the same block admission rule. The grouping assumption for each candidate is constant through the panel.

## Which timings matter

Treat an observation as a simulated tick count multiplied by a period within [L, L+W], plus an unknown nonnegative shift and a signed error of magnitude at most E. Periods may vary independently. Let L be 1,000 divided by the highest MHz and L+W be 1,000 divided by the lowest MHz. Use ns for time. Each explanation may choose its own layout and its own constant shift for each kernel and grid. The shifts model uncertainty in a discrimination test. The simulator makes absolute forecasts without any shift.

The two hypotheses can explain a common set of observations exactly when the corresponding inequality below holds. Equality allows ambiguity. A strict violation guarantees separation if one of the specified models and all nuisance bounds are correct. Actual timings can also reject both.

| Allowed observations | Best test | Common observations possible |
|---|---|---|
| All 180, first launch included | BF16 fmax, 16,192 blocks, launches 1, 2, 5 | 9,824 L ≤ 43,010 W + 4 E |
| Best pair including first | Same input, 1, 2 | 9,712 L ≤ 43,122 W + 4 E |
| All 165 after launch one | FP16 addcmul, 11,777 blocks, launches 2, 3, 12 | 1,467 L ≤ 43,602 W + 4 E |
| Best pair after launch one | Same input, 3, 12 | 1,371 L ≤ 43,698 W + 4 E |

These are worst-case design results over the specified menu. A larger experiment can still reject an incorrect model on particular observations. At 2,032 MHz the first and third thresholds for E are approximately 1,208.661 and 180.487 ns. Both designs require a verified empty start. In the first test run five consecutive launches and record durations for the selected indices. In the other test run twelve, and exclude the first from scoring. Use identical addresses and no intervening cache traffic. If the initial state, timing method or clock range cannot be checked, the guarantee has no direct hardware interpretation.

## Proof boundary

The 24 modules in `proof/` include the exact LRU state characterization, a shortest separating word, the whole-transfer shortcut, cycle extension, the interval test and all four bounds. For each pair of explanations, overlapping timing intervals give constraints on a single difference of shifts per job. Intersecting them reduces to comparing every pair of endpoints. The data module checks integer inequalities at the extreme clock ratios. `Stronger.lean` extends them to all positive periods and nonnegative spreads. `TransferTest.lean` states the results. `Adapt.lean` also addresses adaptive choice of the second launch index in a fixed job.

The 180 tabulated tick vectors inherit the numerical replay as an input assumption. Regenerating the table checks that link. Lean does not verify the compiler, map a physical SM to a partition, certify an empty initial state or measure kernel duration. The simulator and the primary blind forecasts are separate. These 15 inputs are additional synthetic grids.

# Placement, cache space and external traffic

The inputs are 546 archived FP8 products. Their durations were available when we proposed the variants, so this comparison is retrospective. No duration is an argument to either clock. The predictions were frozen before the score join. See `CAPACITY.md` for the pre-score specification. The larger-width experiment has its own public prediction archive.

## Reproduction

On Linux with Python 3.10+ and no extra Python packages, extract all files together. The native pass also needs the Lean 4.37.1 toolchain including leanc.

```sh
python3 -BS verify.py
python3 -BS verify.py --lean --cross
```

The first command verifies digests, reads all 13,326 retained durations, recalculates the accuracy tables and regenerates the Lean data statements. The second checks the proofs, executes the Lean machines and separately reconstructs the event clocks and packet reuse in Python. The full check can take several minutes. No GPU is needed.

## Interpretation

Each simulated worker runs a sequence of output tiles. A request can find an input transfer already in progress. The finite model uses one initially empty, fully associative byte budget for inputs and outputs. The program supplies the exact packet sizes. It makes no claim about physical sector layout, compression, interleaving, writeback policy or the distribution of L2 across dies. The two placement vectors and the nominal chip specification are the same across kernels.

`LRUStack.lean` proves the following statement for requests of fixed size per key. For any deterministic program responding to earlier hit bits, the complete hit sequence is preserved precisely when capacity covers the greatest inclusive byte depth of any reuse on the unlimited run. Exact timestamps, queues and overlap may be part of the program state if they respond to the same hit bits in the same way. The theorem concerns the abstract list machine. A Python Fenwick tree computes a witness for each program. An executable Lean priority queue then simulates each program at that threshold and one byte below it. The correspondence of the optimized code and list definitions is tested. No general refinement theorem for those implementations is claimed.

`PanelDemand.lean` reasons about traffic from logical FP8 input panels only. One full multicast within each cluster is already allowed. Ignore all scales, output and transaction overhead. If the external link is granted 8,192 bytes per nanosecond during the recorded interval, how many input bytes must avoid that link or interval? The answer is the positive part of demand minus the grant. Even this generous cap is a hypothesis. The rule does not identify which data were cached or why they did not cross that link. `PanelObserved.lean` checks the conditional census using every integer-nanosecond duration. The proof covers the reported data and assumptions. Actual launches, frequency, timestamps and packet semantics remain empirical premises.

The errors use the median GPU duration per input. Every input counts once. The integer score in Lean floors each individual absolute error ratio after multiplying by 100,000,000. The displayed MAPE uses unrounded ratios in Python. The 10% count uses exact integer comparisons in Lean.

# What can one mixture predict?

This data supplement covers seven operator families, 126 inputs and 1,634 observed triples. The range objective asks for the smallest uniform expansion of all observed intervals that admits a single blend of 65 forecast columns. The median objectives use the same clock intervals and nonnegative offsets. A paired comparison uses the median of second minus third times computed within each trial. All observations are in nanoseconds.

## Reproduce

From the extracted directory, use Python 3.11 or newer with assertions enabled. The first command uses only the standard library. The second also requires the Lean 4.37.1 release with leanchecker, with both executables on PATH. The temporary build directory is removed on exit.

    python3 -BSu verify.py
    python3 -BSu verify.py --lean --jobs 2

The first command reconstructs the 65 columns, checks all rational bounds against both witnesses, recomputes the subsets, and regenerates the Lean files byte for byte in memory. The second compiles all 125 modules from source and replays the entire import closure in a fresh Lean environment. Reduce --jobs to 1 for less memory. There is no GPU, optimizer, model training or network call in either check. The independent browser evaluator can also be run in Node 22 with the separate browser files from the page.

## Scope

* inputs/earlier.json contains the archived trials. Each row contains a trial index and three consecutive launch times. Each input has 12 or 13 usable trials. Five ATen families form the primary group. FlashInfer SwiGLU and vLLM MoE reduction form the diagnostic group. These observations predate this analysis. They must not be counted as fresh, blind tests.
* inputs/union.json column 0 is the earlier time series. Columns 1 to 32 are eight memory rules with four initial states each. Columns 33 to 64 are eight read origin rules with four states each. Four controls are intentionally repeated, so 65 is a column count. See the conflicts and origins pages for the underlying simulations.
* A single nonnegative rational distribution with positive total weight applies to all selected positions. At fixed frequency time is ticks times 1,000 divided by MHz, in ns. The flexible profiles give each position a separate continuous choice between the two endpoint times of the blend. This is a permissive diagnostic. The optimization can see the observations. Its best result is a lower bound on error for this class, and is ineligible as a forward forecast.
* direct uses 2,032 MHz with zero offset. common adds one nonnegative offset. flex also permits 1,800 to 2,400 MHz. input permits one offset per input at 2,032 MHz. free also lets the frequency vary. The differences objective uses direct only. Offsets are common to the three positions within a triple.
* summary/union.json has sparse mixture and lower-bound certificates, with zero-based indices. summary/proofs.json maps the 861 optima to their Lean modules. Each result theorem is an if-and-only-if for a rational budget. A feasible mixture proves one direction. A signed linear combination of the inequalities proves the other. Foundational assumptions are printed by Lean.
* Each launch row uses an integer time scale of 18,288 units per ns. Its tick data use 18-bit fields, least significant column first, with a bias of 131,072. The Lean kernel checks exact optimization of those encoded instances. Python checks their construction against the supplied files. Faithfulness of the measurements, CUDA execution, simulated ticks and data extraction are outside the Lean proof.
* TimingGap.lean isolates the two constraints for 6,144-row GELU and 256-row SwiGLU using a 72-unit time scale. The first and third positions respectively use [29,504, 29,920] and [1,888, 1,920] ns. The lower error bound of 111,547 / 36 ns holds under a shared offset even with independent clocks. A new integer prediction keeping SwiGLU at or above 1,854 ticks needs at least 50,927 GELU ticks to enter the 32 ns tolerance. This necessary condition is insufficient for the other 376 positions.

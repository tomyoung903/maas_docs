# How much clock variation would the earlier B300 model need?

These are tests of existing forecasts. The elapsed times and the fitted nuisance variables never enter the instruction simulator. No new GPU time is required.

## Quick start

Run the following commands in the extracted directory.

    python3 -BSu verify.py
    node build/ask.mjs all range 32
    node build/ask.mjs at_gelu median 0

The first command verifies file hashes, checks the projection from earlier records, reproduces all instance files and example results, and cross-checks Python with a separate JavaScript algorithm. Use Python 3.11 or later and Node.js 22 or later. Run in a directory where the files in the archive are unchanged.

The following checks are optional and take longer.

    python3 -BSu verify.py --fresh
    python3 -BSu build/audit.py 24000
    python3 -Bu build/audit.py 24000 --lp

The first command requires Lean 4.37.1 and leanchecker on PATH. It builds all 22 modules in an empty temporary directory. It checks for warnings and unproved goals, prints axiom lists and replays the last entry point with leanchecker --fresh. The random audit repeats the exact offset enumeration. The --lp option additionally needs SciPy. It compares two numerical LP algorithms on 4,800 of the random tests and all 374 archive settings.

## What the experiment can say

For an archived B300 launch keep the earlier model's cycle count fixed. Give each position its own positive rate in cycles/ns. All positions receive one common nonnegative offset measured in ns. Each rate may be chosen independently, as long as the fastest divided by the slowest does not exceed the ratio under test. Ask for the smallest feasible ratio, even allowing the entire frequency band to move. This intentionally generous test asks how far a clock explanation could go. The answers are not measured chip clocks or calibrated performance predictions.

The complete panel covers 126 inputs with three positions each. At each position take the minimum and maximum over the 12 or 13 measured trials and extend each end by 32 ns. Require an intersection with each interval. One speed does not have to explain the entire trial range. The archive contains 1,634 triples, comprising the first target launch after the largest preparation followed by two further calls on the same tensors. The different preparations and input selections are preserved. The five original ATen operators provide 90 inputs. FlashInfer SwiGLU and vLLM MoE sum contribute 36 further inputs. All of these observations were already known.

The minimum across 378 positions is 30,871/11,451. The exact solution uses a fastest rate of 2,333/1,056 cycles/ns and an offset of 2,078,304/2,333 ns. Three distinct boxes force the answer, and no pair of boxes from the archive suffices. Each of the 7 operators on its own also needs a ratio above 4/3. This does not exclude changes to modeled work, overlap, memory traffic or queue dynamics as clocks change.

## Proof scope

The arithmetic in Lean is over rationals. The physical formulation in TimeModel.lean uses the elapsed amount d with C ≤ d f ≤ C r, fastest rate f, ratio r, and a common offset t. Thus each readout can use a rate between f/r and f. Multiplying the interval overlap conditions by f gives a common variable y = t f. Eliminating y yields affine inequalities in f and r. Projection.lean and Characterize.lean eliminate f. Minimum.lean proves attainment. AnyThree.lean and WitnessSize.lean prove that for every finite nonempty panel with positive work and upper endpoints, a fixed subpanel of at most three readings decides every ratio. The result is specific to this timing rule.

The entry point ClockEvidence.lean proves the result for the full panel and the seven operator tests. ObservedAll.lean contains the generated numeric evidence. In particular, it checks three additional solutions after removing each necessary box in turn. Calls two and three of MoE sum at 560 rows have identical work and range, so both copies must be removed to drop that box. GeluPair.lean checks a separate example with a fixed 1,800–2,400 MHz band. The numerator 208,261 in units of 1/72 ns is the total worst deviation from the original observed ranges. The website also reports how much remains after a selected allowance.

Input capture and the mapping from records to Lean numerals are outside the proof. The included derivation code checks every identifier, shape, launch count and timing endpoint. inputs/earlier.json contains the fixed cycles and the timing triples in ns. Each trial starts with its recorded position index. source/jobs.json gives the untimed work manifest. The earlier archive and three-launch studies document how the samples and cycle forecasts were collected.

## Independent arithmetic

ratio.py finds the breakpoints of the permitted overhead by taking upper and lower envelopes of affine functions. clocks.mjs adds violated constraints on the rate and ratio and solves the resulting smaller problem with BigInt. The JavaScript comparison uses 2,500 random inputs, 154 archived settings and 459 removal tests. The archive also includes the six original GELU ranges in queries.py.

Exact arithmetic determines the conclusions. One unscaled LP using the default dual tolerance of SciPy 1.11.4 stopped at 3.0188971185 on the median panel with 16 ns allowance. The exact value is 178525/59136, about 3.0188886634. The numerical audit normalizes each inequality by the work and expresses y in thousands of cycles, with feasibility tolerance 1e-9. The rational bounds and exact tests do not depend on either floating-point solver.

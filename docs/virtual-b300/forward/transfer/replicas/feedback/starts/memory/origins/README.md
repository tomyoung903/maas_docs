# Read location and queue delay on seven B300 operators

This archive tests eight mechanisms against existing hardware measurements. The simulator runs locally on a CPU. It uses instruction paths, input dimensions, fixed rules and four fixed address seeds. It has no operator-specific timing parameters. The historical measurements were visible during model development, so this is a retrospective comparison.

## Verify from a clean directory

Unzip into a writable directory. In that directory run

    python3 -BSu verify.py

This checks file hashes, reconstructs the original three-launch baseline and 1,634 timing triples, verifies the 4,032 run files and 256 ordered controls, and regenerates the score tables and exact certificates. The JavaScript reader checks the results with a separate implementation. File hashes are checked again at the end. Keep Python assertions enabled. The tested environment uses Python 3.12.3, Node.js 22.21.1 and Linux with no additional Python or Node packages.

    python3 -BSu verify.py --fresh --compile

This also rebuilds the seven Lean modules in a temporary directory, replays their dependencies with leanchecker --fresh, and requires byte-identical WebAssembly from the bundled C sources. Use Lean 4.37.1 with its standard library, Clang and LLD 23.1.3. An LLVM build change can change the binary even if the results agree.

    python3 -BSu verify.py --run ordered --workers 2
    python3 -BSu verify.py --run remaining --workers 2

These optional commands regenerate traces and require identical output file hashes. They use the bundled WebAssembly by default. Add --compile to rebuild first. The ordered subset covers eight small controls, one per instruction path. The remaining mode covers all 126 cases, including those controls. Each rerun uses a separate C++17 checker for memory decisions and counters. We tested g++ 13.3.0. The full simulation is CPU intensive and can take hours. Use --run both to run both schedules.

## What counts as a prediction

The model changes which copy serves each part of a read, the associated response time, the number of open requests and the effect of queue waiting. The first rule is the partial LRU control from the separate replacement study. Rule 4 is the primary hypothesis, as defined in the protocol. Two remote-hit choices, interleaved placement and an extra service charge for cross-partition traffic test sensitivity.

For each of the eight alternatives, average the four cycle counts before dividing by 2,032 MHz. Give each case equal weight within its panel. The first panel contains 90 inputs across five ATen operators. The diagnostic panel contains 36 inputs across FlashInfer SwiGLU and vLLM MoE sum. Each input has three consecutive launches after the largest disjoint preparation. Each has 12 or 13 complete recorded triples. For a change from one launch to the next take the median of differences within a trial. Subtracting the two separate medians can give a different answer. Positive means the later call ran faster.

The primary study protocol is in build/Sources.md. Two separate 12-launch forecasts in the task list are excluded from every score here. Keep those prospective tests separate. The common plan in build/Family.md and clarification in build/Scope.md also describe joint tests across cases. The certificates in this archive allow each input its own distribution.

## What is proved

For each case take all 32 simulated three-launch vectors. Permit any convex combination with one weight per vector shared across the three calls. Allow one additional nonnegative delay common to those calls. Test fixed 2,032 MHz and, separately, independent conversions in 1,800–2,400 MHz. Check both the position medians and the full measured ranges. The error is the smallest extra time allowance needed on each side of every target. Zero means the allowed model can hit all three intervals. Rejection at 32 ns means that every allowed combination misses at least one interval by more than 32 ns.

The Lean files check a feasible construction and a matching lower bound for these 504 exact optimizations. The Python and JavaScript readers also check 3,268 trial-level optimizations. The construction deliberately grants more freedom than the predictions use. It is a diagnostic for model failure. It never supplies cycle counts for a scored forecast. Lean checks the rational statements about the supplied observations and simulated counts. Hardware provenance, the simulator implementation and the mapping from files to these statements need independent checks.

## Files

- earlier/ contains the archived times and earlier model runs.
- inputs/work.json contains the simulator task descriptions. source/ retains the inputs used to reconstruct them.
- results/ and verify/ contain the simulated launches and the repeated ordered controls.
- summary/earlier.json contains the observed triples in ns and earlier predictions in cycles.
- summary/mapping.json contains the model outputs by rule, seed and position.
- summary/assessed.json contains the original errors, per-seed sensitivity and auxiliary relaxations.
- summary/simplex.json contains exact primal and dual certificates, including the per-trial tests. The e field is a numerator and denominator in ns.
- build/ contains protocols, sources, two independent score readers and Lean proofs. web/ contains the CPU executables and their wrappers.

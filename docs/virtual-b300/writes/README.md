# What the vLLM MLA measurements can exclude

Run in the extracted directory with Python 3.12. The larger checks use Lean 4.37.1 and its leanc tool. No GPU, model weights or external data files are required.

    python3 -BSu recheck.py
    python3 -BSu recheck.py --lean
    python3 -BSu recheck.py --paths --python

The first pass hashes the inputs, reconstructs 64 sets of store issue cuts, compares every one- and two-transfer score and checks the browser's 81 count combinations directly against all 20,102 timings. It also regenerates the proofs for the numeric counts. The second command checks the Lean theorems, including the recorded sample lists. The final command recompiles the native Lean reader and independently rebuilds the bounds in Python. It may take several minutes and needs a writable copy of the directory. Use any combination of switches.

- partial/build/PartialStores.md describes the original question and limits.
- client/assets contains the 64 compressed, untimed instruction templates. They describe the modeled paths and memory addresses. Their extraction from the original kernel is outside the proofs.
- partial/plan.json records the historical comparison. partial/input contains independent counts by store position. partial/bounds.json contains 2,368 × 18 conditional time bounds. Times are rational nanoseconds. A bound records issue tick, update count, numerator and denominator.
- partial/summary/groups.json contains every interval as an integer in ns. The archive has one series for each of 202 shapes. The first and repeat sets cover 90 inputs on A and B. The crossover sets use the target launch after eight histories for 20 inputs on both boards. Shapes can recur. These are 882 groups of timings of one kernel family.
- counts.json is keyed by extra allowance in ns. Each entry gives rate in bytes per microsecond, sector transfers, issue restriction, groups with every observation below the floor and individual observations below it. Three transfers were tested after examining the one- and two-transfer results. The 8 TB/s primary historical test had zero added allowance. Its stricter two-transfer timing variants were also unable to exclude two transfers.
- cuts.json gives pairs of the earliest allowed issue tick and the number of word updates at or after that tick within a single replica. For a batch b and sector cost c, take the maximum over pairs (t, n) of t × 1000/2032 + n × b × 32 × c × 1000 / rate. Use zero delay for the main comparison. Extra issue restrictions are hypotheses.

Passing a test means there is enough time for this quantity of traffic when other demands are ignored. It does not identify the traffic or prove a GPU rule. See the separate scatter experiment for an independent intervention.

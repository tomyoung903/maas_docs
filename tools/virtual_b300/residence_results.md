# Two readings of the same placement sequence

Use CPython 3.10 or later. No accelerator, third-party Python packages or network connection needed for the checks. The optional proof check uses Lean 4.37.1.

    python3 -BS residence_results.py
    python3 -BS residence_results.py --lean

The original sixteen forecasts, inputs and scores are reproduced from the first experiment. Board B repeated the board A protocol with the same marker and grid order. All 1,558 launches on each board had a positive intersection of all measured block intervals. The two SM samples in each block agreed. This does not exclude a switch between reads.

## What is in the records

A.json and B.json hold [start SM, end SM, relative start timer, relative end timer] for each block in increasing index order. The timer origin is the earliest start in that grid. Only the labels agree across boards. Using the same tensor sizes and data does not fix clock, temperature, time of issue or cache state. The reference output digest is for the one-block warm-up. Each run compared 75,708,672 computed values with the warm-up result.

The first 155-block job used 128 threads and 98,304 dynamic shared bytes. Six later jobs with those same settings placed blocks 88 through 153 differently. The active multiset did not change. Every other repeated input gave just one vector. The first job is the first recorded job after setup and the warm-up, not a power-on observation.

## Which parts are predictions

The original seal fixes 16 candidates and a two-label test. All 16 failed on the first recorded job. The 6,8,7 insertion rule and the first-job variant are later hypotheses. Board A informed both. The first-job variant substitutes position five for eight on the first partial second wave. That variant and the order of board B tests were fixed before board B data collection. The separate experiment varying launch history tests its scope. A lookup based on launch ordinal could also explain these fixed sequences. No extra bit of physical storage is inferred.

## Proof boundary

The verifier reconstructs the three streams of label pairs independently from both observations and the insertion rule, then regenerates the exact Lean source. It packs each grid as a natural number with a high 1 and two bytes per block, least significant byte first. Lean proves this packing is injective, checks equality of all three literal streams, and proves the lengths and distance properties of the two 155-block vectors. Input collection, Python serialization and the mapping from the physical device into these records are outside the theorem. A matching run cannot prove that future grids follow this rule.

Any single fixed 155-label answer makes at least 66 mistakes across the seven jobs and at least 33 on one of them. The ordinary placement reaches the first bound. An unrestricted mix reaches the second. It might be an illegal placement. A predictor that can use an additional binary input separating the two contexts can match both. The state lower bound is for deterministic predictors observing only the same grid and launch configuration.

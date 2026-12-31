# Two counters per block

Download the original capacity-designs.zip beside this directory. Extract capacity-results.zip, enter the extracted directory and run

    python3 -BSu results.py --forecast ../capacity-designs.zip
    python3 -BSu results.py --forecast ../capacity-designs.zip --lean

Use Python 3.11 or later. Lean 4.37.1 is needed only for the second command. All checks run on the CPU. The verifier authenticates the design archive against a fixed digest before importing its scorer. It checks the two prediction records, replays the adaptive driver path, reconstructs every interval, recalculates the largest common intersections and regenerates the witness lists checked by Lean. The checks establish internal consistency. They cannot authenticate the original device, its counters or its scheduler.

## What each file means

The fixed plan has 153 descriptors and a 10-query identification prefix. The second has 42 descriptors, a four-query confirmation prefix and a separate adaptive path. A descriptor can occur in both. A folder ending in `1` is board A. A folder ending in `1b` is board B. Each folder contains an observation file, the complete score and one compressed file per launch.

Decompress any trace with Python's zlib.decompress. It is an array of little-endian records of six unsigned 64-bit words. Row number, starting at zero, gives the block index. Columns give first SM, last SM, global start, global end, SM clock start and SM clock end. Global timer readings are relative to the launch's earliest reading. SM clock readings are relative to the earliest reading for the particular SM in this launch. No clock is aligned across launches. The relative origins cancel from comparisons.

## Testing the overlap claim

Each block runs an integer chain enclosed by barriers. Thread zero samples both timers within the block. A change of SM or a nonpositive interval excludes the launch from overlap calculations. A valid witness uses the same blocks on one SM for both projections. A half-open interval [a,b) contains a tick t exactly when a ≤ t < b. Touching endpoints alone never count.

Any set with a common tick is live at the largest of its start ticks. For each timer the scorer checks every distinct start, taking departures before arrivals at a tie. It discards a live set only when a retained superset covers it. Taking the largest intersection of a global and a local live set thus gives the largest common witness on that SM. The separate timer peaks and the whole-device peak can use different blocks.

The Python audit rebuilds the search and checks a retained maximum from every usable launch. BlockOverlap.lean checks distinct block IDs, bounds, labels and both positive intersections. BlockCapacity.lean connects those checks to the resource model, and the generated Overlap files check the selected rows. This proof checks the lower witness. Maximality of the search is checked by recomputation. No startup or service latency is inferred.

For a common interval of width d ticks, the greatest integer error per endpoint that still leaves strict order under independent perturbations is floor((d−1)/2). These radii measure slack in the recorded numbers. They do not assert the actual errors of either hardware timer.

To infer simultaneous residence we assume that blocks stayed on the indicated SM between the relevant reads and that strict order on both counters, beyond the stated uncertainty, implies the corresponding order of physical events. In particular there can be no hidden removal and return during the interval. Equality with the predicted limit establishes tightness only with the separate premise that all simultaneously resident sets obey the six accounting constraints. The observations alone permit larger capacities. The experiments have no independent virtual-resource demand.


## The three remaining upper bounds

BothPlans.lean shows that all the lower witnesses, taken together, leave exactly 90 of the proposed 972 laws. In this family, any legal upper-bound test that preserves the target can be strengthened to the target's own response. Even granting that strongest possible answer at each selected input, BlockLimits.lean proves that three additional inputs are necessary. At 32 threads per block, use (84 registers, 0 bytes, 1 barrier), (22 registers, 14,465 bytes, 1 barrier) and (22 registers, 0 bytes, 3 barriers). Upper bounds of 20, 14 and 21 respectively are sufficient. The driver supplies these answers. Treating them as physical upper bounds is an extra assumption.

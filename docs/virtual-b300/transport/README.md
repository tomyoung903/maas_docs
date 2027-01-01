# Which memory rule changes the forecast?

These scripts replay 2,153 noncluster programs from 20 operators on a virtual B300. The instruction paths and sector requests were reconstructed from the launch and code. Schedules and durations are outputs. These programs have recorded hardware times. This is a retrospective comparison.

## Run

Use a little-endian Linux machine and Python 3.11 or later with assertions enabled. Only the replay commands require a C++20 compiler, Node 22 or Lean 4.37.1. No GPU or installed Python packages are required.

```sh
python3 -BSu verify.py
python3 -BSu verify.py --quick
python3 -BSu verify.py --case 2106 1127
python3 -BSu verify.py --inputs
python3 -BSu verify.py --lean --jobs 2
python3 -BSu verify.py --cpp-all
python3 -BSu verify.py --js-all
```

- The first command checks file hashes, the 2,153 simulation receipts and all sample summaries. It recomputes the paired error bounds, the traffic contradictions and the two packet layouts.
- The quick command executes cases 31 and 138, each in C++ and JavaScript. Both must match all saved fields. Use any IDs from `transport.csv` with `--case`. Each engine runs four configurations and both calls in each. A full run executes 160,320,469,728 instruction grants. It can take days on a single core.
- The input command uses Node to decode all 38 packs. It verifies the three original byte streams in each frame and the address and path accounting. Use `python3 -BS frames.py 2106 folder` to extract one program into a new folder. The three files in order are the launch, sectors and packet stream. The C++ executable takes these filenames followed by any of C0, C1, R0 or R1 as arguments.
- The Lean command runs the general proofs and regenerates the numeric certificates from `proof-data.json` in a temporary folder. See the last section for scope.

## Machine

Read `SectorTransport.md` for the plan written before the full transport score. R0a is the primary comparison. No elapsed kernel time sets a parameter. C and R stand for one pooled queue and 240 equal-rate queues respectively. The suffix 0 sets no minimum response time beyond readiness and service. The suffix 1 also gives a minimum time of 294 ticks for a hit and 434 for a miss. Read delays use the ceilings of 293.1 L2 cycles and 433.6 DRAM cycles on the B300 in [Table 3](https://arxiv.org/pdf/2612.19167#page=9). The latter used a sequential walk. Both are hypotheses when applied to arbitrary kernel instructions. The thresholds are not vendor guarantees.

A lower-case a is a simulated first call with an empty cache. A lower-case b repeats the call with the surviving tags and valid bits. One clock tick is 125/254 ns. Hardware comparisons use each final simulation time rounded up to whole nanoseconds. The device samples are isolated CUDA graph activity durations after warm-up with synchronization between replays. They do not distinguish an empty cache from a particular repeat state. Both simulated calls are compared separately to the same observation. A better match is evidence about the prediction, not identification of the physical state.

Each result in `results.json` is bound by `clock.json` and the original plan. C++ executable hashes in the plan identify the machine used to generate those results. Different compilers can produce different executables. Use `hashes.json` to check the package. Inputs and program metadata are separate from the sorted hardware samples in `device.json`. None of the simulators reads those samples. The compressed frames describe normalized address identities. They do not recover the GPU's physical hash.

## Score and sensitivity

Each row contributes equally. Fractions in `summary.json` use 1 for 100%. The field `early` counts forecasts strictly below the median. The field `below` counts forecasts below the smallest sample. The fields `above` and `inside` use the largest sample and the closed interval, respectively. For a pair p,q an improvement is the absolute percentage error of p minus that of q. The same target is used for both. Each target may vary independently inside its recorded range. These are deterministic sensitivity intervals, with no probability interpretation.

At positive target y the signed gain is (|p−y|−|q−y|)/y. To find a minimum it suffices to check the two endpoints and p when it lies inside. For the maximum use the endpoints and q. The displayed certificate sums individual bounds rounded outward to 1/100,000,000 of the target. Divide each signed total by 2,153,000,000 to obtain percentage points. The three final counts test the nominal budget with all writes, the nominal read-only budget, and then a read-only budget at 8 TB/s allowing 32 extra ns beyond each maximum.

## What the proofs establish

- `TimingGain.lean` proves the paired test. `GainSum.lean` proves a bound for any selection of positive integer durations, using each case's own denominator. `GainRecords.lean` and the generated `TransportTable.lean` instantiate the result on the aligned inputs for C0a to R0a and R0a to R1a. Each input row contains its ID, observed endpoints, three forecasts, distinct input sectors and modeled store requests. Lean checks the aggregate arithmetic. The link to data files is checked by Python.
- `Traffic.lean` proves the exact number of 32-byte sector charges that must be absent from a capped interval, even with arbitrary ordering and duplicates. Sufficiency here refers to that single capacity constraint. `TrafficExamples.lean` proves the input footprints of two layouts. `packets.py` checks each formula against every encoded packet. An omitted charge could reflect cache residency, prior service, compression, deferred writes, a wrong span or bandwidth assumption, or a mismatch in the trace. It is not a measured cache hit.
- `ServiceCut.lean` and `LaneSlack.lean` characterize service deadlines on a fixed trace. `LaneExample.lean` gives a 360-sector counterexample. Pooling can improve the time the final transfer finishes and delay a dependent operation. The policy, cache state, mapping, issue timing and progress of the physical GPU are outside these proofs.

# Longer Tensor Memory reads · results

Run `python3 -BSu results.py --synthetic --lean` with Python 3.11 or newer and Lean 4.37.1. Omit `--lean` for a quick check. Add `--forecast ../stride-predictions.zip` to compare every original file against the separately published archive.

## What the tests establish

STRIDE.md documents the primary plan. Each width uses the same executable for every length and warp mask. The raw data includes the eight-warp launch metadata, separate start and end readings for active warps, and two labels per endpoint. Times are relative to the earliest start. We take one inclusive window per launch, require a common SM and distinct stable warp labels, and check the grouping separately. Each active warp requests 16,384 logical bytes per iteration. For the aggregate bound count every active warp. For the conditional bound on one proposed service unit, count the largest group sharing a residue modulo four.

TrafficWindow and TrafficTable prove a volume inequality and a finite test of adjacent integer limits. StrideA or StrideB contains all 6,375 window summaries per board. Lean checks which rates pass for every allowed number of omitted rounds between the two exact thresholds. At most the claimed number of whole iterations per active warp may be omitted. The numerical threshold is conditional on the stated accounting model and does not establish exact capacity or physical wiring.

## Extra diagnostic

Read LOOPCHECK.md and replication.json for the separate test fixed after the measurements on board B. For each width and activation mask, ask for an integer period and one signed offset placing the five durations from 256 to 65,536 rounds within their own sample ranges. LoopPeriod proves uniqueness from two endpoints and existence by checking every interval with a witness. PeriodA or PeriodB covers only successful series. The output reports the number included. A period or offset extracted this way is evidence about the data. Neither is used by the simulator.

The slot and wait flags in stride_period.py use the simulator's interpretation of the instruction control field. These fields come from disassembly. Correlation with a period cannot establish a causal dependency. Clock ordering, register delivery, compilation and the extraction of counters remain outside Lean. The trial only checks the final written data. It does not time every internal read separately.

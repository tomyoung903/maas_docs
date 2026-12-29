# Four FP8 matrix programs on one virtual B300

Requirements are Python 3.10 or newer, Lean 4.37.1 and leanc on Linux. No GPU or Python packages are needed. Run from the extracted directory.

    python3 -BS matrix_replay.py --case 37
    python3 -BS matrix_replay.py --jobs 2
    python3 -BS matrix_replay.py --all --cross --jobs 2

The first command runs the smallest program. The second runs all four primary predictions. The last checks three memory rules on two layouts and asks a second implementation to verify the instruction trace. A fresh build and an exhaustive replay can take several minutes or longer. All temporary files stay under this directory and are removed on exit.

The scheduler consumes anonymous numeric program files. A .cost row gives an instruction's unit, service in ticks, transfer width and encoded dependency controls. These properties come from a common instruction classification and compiler control bits. There is no timing table, per-shape delay or fitted multiplier in the simulation. Reference results are checked after the clocks have finished. Each GPU time is a median of 21 isolated activity durations, used only for comparison. All four evaluations are retrospective.

## What the inputs mean

* 37 and 52 are axis-scaled vLLM FP8 matrix products with 128 and 512 rows, 2,048 reduction terms and 1,024 output columns. Each has eight clusters. A cluster has two or four blocks respectively.
* 54 and 55 use block scales. At 592 rows, 4,096 terms and 2,048 columns the model advances 80 single blocks together. One full-block schedule sets local service. The link accounts for active rows only. At 2,432 rows, 2,048 terms and 1,024 columns, 80 two-block clusters use up to 74 pairs of SMs. An available worker that successfully claims another tile receives the next unissued coordinate in x-major order.
* The device parameters are 148 SMs, 2,032 MHz, 3,996 MHz and a 7,680-bit bus. Dense FP8 uses a nominal peak of 4.5 PFLOP/s per GPU. The model charges instruction and transfer work, resource occupancy, waits and barriers. It assumes fixed clocks and adds no dispatch cost.
* Stream charges the full external traffic. Resident removes the external link. Cold shares repeated input panels under the rule in the corresponding machine. The cache in this scenario is an abstraction. Programs include inferred fields in assumed.json. The address scenarios do not establish the real device layout.

Lean checks the finite-grid identities, conditional accounting and scheduler properties. None of them establish that silicon follows the chosen scheduling, memory or progress rules. This archive begins after instruction extraction.

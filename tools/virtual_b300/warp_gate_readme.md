# When does a warp start the work after a barrier?

The predictions were fixed before collecting timing data for either board. Read `GATES.md` for the design, all rival timing models and the distinction between memory ordering and issue timing. A result for this fixed pair of microprograms cannot establish a scheduling law for arbitrary code.

* Run `python3 -BS verify.py` with Python 3.11 or later to recheck file identities, the compiled instruction census, encoded issue gaps and four rival forecasts. It uses only the Python standard library.
* Run `python3 -BS verify.py --lean` to check the timing lemmas and regenerate both PTX files with Lean 4.37.1. This test needs neither CUDA nor a GPU. It checks the archived SASS listing and both binary hashes. It does not certify the assembler.
* Run `python3 -B gate_synthetic.py` with NumPy installed to exercise packing, arithmetic, changed lane contents, wraparound and small exhaustive timing tests. The standard validator compares each lane's packed products to a separate binary32 calculation.
* The normalized JSON arrays use nanosecond-independent tick units. `gate-plan.json` lists the grid and each test as [program, variant, lower warp ID, higher warp ID, delayed warp ID]. The sentinel 32 means no extra delay. Programs 0 and 1 exchange thread IDs and encoded arrival times respectively. `forecasts.json` follows this shuffled order. For each model the three entries predict the earliest opening, earliest close and last close, all relative to the first arrival-clock read in that block.
* `gate_trial.py` documents the capture harness. It is not invoked by any of the offline checks. The two cubins and listings are included for byte verification. The separate hardware allocation guard is represented only by its digest and is unnecessary for replay.

The arithmetic on clock differences uses integers. The smallest permitted error in the six-timestamp diagnostic is exact for freely varying endpoints in that model. It does not estimate a real clock's error.

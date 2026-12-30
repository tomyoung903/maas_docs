# Two independent grid tests

Unpack the archive. Use Python 3.11 or later with assertions enabled.

```sh
python3 -BSu verify.py
python3 -BSu verify.py --lean
```

The check hashes the files, reconstructs each forecast from its original plan and scores the exact SM-label arrays. The optional Lean command checks the axis-identification theorems. These theorems concern the finite family of candidate schedulers. The physical observations are empirical.

Each plan has its own subdirectory, seal and original source. A measurements file has one record per launch in plan order. Each block reports the SM label before and after the work, then two device counter readings relative to the first block to start. Common overlap requires the latest block start to precede the earliest end. This is an interval overlap test. It does not certify simultaneous instruction execution. No GPU addresses or raw device IDs are required.

The 155-block control runs with 96 KiB of dynamic shared memory per block. The multi-axis probes admit up to 16 resident blocks per SM. The history test holds target occupancy at two. Each trial includes setup and arithmetic checks. Its first target follows an initialization sequence, including a single-block warm-up.

See AXES.md and PRIMER.md inside their respective directories for the complete preregistered hypotheses and their limits.

FirstPlacement.lean checks the two observed 155-entry arrays and proves that any fixed answer must miss at least 33 block labels on one of the two launches. There is a 155-entry list with exactly 33 differences on each side and the correct counts per SM. It shows the bound is sharp for arbitrary fixed count-preserving predictions. It is not a proposed hardware schedule. The replay compares the actual controls on every included board with both Lean literals.

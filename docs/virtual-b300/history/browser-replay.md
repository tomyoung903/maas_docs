# Check the history simulator offline

The browser uses the two ES modules in `flight/history/browser`. The archived run exercised those modules under Node.js on a little-endian CPU. There are 20 launch inputs, 30 memory rules, 16 allocation histories and two launches per pair. All 19,200 simulated calls were checked against archived C++ results. This is an implementation check within the specified models.

Use Python 3.11+ and the standard library. To regenerate the simulations, also use Node.js 22. No GPU or network access is required. Start in the extracted folder.

- `python3 -BSu check.py` verifies file digests, counts, and the grouping of repeat timings, scheduler decisions, bookings and grants across all inputs. It checks saved digests. It does not recompute the simulation.
- `python3 -BSu check.py --run 30-2` runs 960 simulations on one input and compares all recorded outputs and digests with the saved run.
- `python3 -BSu check.py --run all -j 2` repeats all 19,200 simulations. Allow several hours on two cores.

The first entry in each pair starts from an empty cache. The second preserves the specified groups of allocations from the first. Repeats were compared both by tick count and by equivalence across the 16 address histories. Agreement on which histories are equivalent does not prove a match of every individual grant with the C++ simulator. The checks on grants use the three digests produced by the JavaScript implementation. The raw C++ simulations, hardware observations, and proofs are available in the separate history replay archive.

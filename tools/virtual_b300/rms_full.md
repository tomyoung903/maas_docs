# RMSNorm with individual memory returns

The two kernels share a memory link. Each simulated SM can use its own response as soon as it is ready. This kit checks every simulation record used to form the four-column table in `IndividualRows.lean`. It uses the original input programs, C++ records and Lean sources from [the four-launch study](https://tomyoung903.github.io/maas_docs/virtual-b300/delay-replay.zip). The separate archive includes the proof of how that table bounds the other store policies and all longer delays.

## Reproduction

Unpack this folder on Linux. The default comparison uses Python 3.10+ and the standard library. For a fresh run use Lean and leanc 4.37.1, g++ with C++17, or both. No GPU or network access is needed.

```sh
python3 -BSu verify.py
python3 -BSu verify.py --smoke
python3 -BSu verify.py --cpp --jobs 4
python3 -BSu verify.py --lean --jobs 6
```

The first command checks the checksums and compares the two sets by input, then rebuilds all 8,192 rows of four bounds. The second also builds both programs and runs a small check. The last two regenerate all inputs in a temporary folder. Allow hours for the full Lean replay. The default does not invoke either simulator.

## What the comparison includes

* Each key is an input number, a seven-bit mask controlling early store requests, and a whole-tick read delay. The other 15 columns include the final tick, the first store, the last read, byte counts, transfer credits, the local finish and the counts of issued warp instructions.
* The base sweep has three programs per delay, the two extreme short masks and the single-send long one. Five short cases need all 128 masks. For those delays the short input file ends just before the long program. The 29 remaining critical delays test seven one-bit masks on both inputs. This gives 24,576 + 640 + 406 rows. Ten keys occur twice. The two copies have to agree before removing duplicates.
* Each `native-*.csv` is a sorted transcription of output rows from compiled Lean. `independent1` has the C++ outputs in their original chunks. Comparison uses all 18 columns parsed as integers. The digest is over the same column names and lexicographically sorted numeric keys with LF line endings. The compiled programs are independent implementations of the scheduler and share the same inputs and rules.
* The simulation count comes from adding the reported grant counts once per distinct key. A matching count does not establish that every internal grant occurred in the same order. Executing the Lean program differs from a kernel-checked proof of implementation equivalence. Matching the table cannot certify that this is how a physical B300 schedules returns.

# Virtual B300

The default article runs a typed instruction interpreter and a restricted SM 10.3 assembly interpreter. `warp.mjs` receives the unsigned input words and program text. It has no parameters derived from timings. `step.mjs` renders the traces and separately loads 60 cases for the hardware validation table. The source of truth is the reference Lean project in `lean-b300.zip`.

## Check the Lean project and the browser port

Run from the repository root with Lean 4.37.1, Python 3.12, Node 22 and a POSIX shell. This works without a GPU.

```sh
pages=docs/virtual-b300
tools=tools/virtual_b300
scratch=$(mktemp -d)
unzip -q "$pages/lean-b300.zip" -d "$scratch/clean"
python3 -BS "$scratch/clean/replay.py" --web "$scratch/reference"
cp "$scratch/clean/evidence/"{samples,delays}.csv "$scratch/reference/"
python3 -BS "$tools/step_export.py" export "$scratch/reference"
node "$tools/check-step.mjs" "$scratch/reference"
node "$tools/check-ports.mjs" "$scratch/reference"
python3 -BS "$tools/step_export.py" pack "$scratch/clean"
git diff --exit-code -- "$pages"/{instructions.json,comparisons.json,ports.json,lean-b300.zip}
```

The clean replay verifies the source and reference tables, emits PTX again, checks the disassembly, and regenerates the proof inputs and delay expressions. The port check compares all 4,408 steps including 66,112 typed lane values, decoded register dependencies, issued sectors, and 9,934 delay evaluations. It also changes operands and checks wraparound. The independent GPU sample is never read by the interpreter.

For the shared issue port, `ports.json` contains the two instruction control streams and the initial schedules that Lean checked. The web demonstration recomputes all dispatches using the selected hypothetical delays. Compare each grant and issue tick against `PortWeb.lean` with `check-ports.mjs`. The test includes 171,360 events in 320 schedules, independent checks for chronological order and earlier signals, and malformed input tests. `SharpPort.lean` proves the threshold for arbitrary schedules, `Rebind.lean` links it to the assembly, and `TileBranch.lean` covers a separate library dispatch pattern. The step model uses no timing calibration.

## Earlier empirical study

The historical article is `timing.html`. Its direct five-queue schedule is an approximation built using hardware probes. The fitted estimator also uses a separate calibration and reference timings for each implementation. Its results concern familiar kernels at new sizes. Neither supplies costs to the new machine.

The earlier study under `docs/virtual-b300/timing.html` is hand-maintained. The forecasting code lives in `engine.mjs` and the interface lives in `article.mjs`. All model code and data are local to the pack. The observations file supplies comparisons only. The parent site supplies the standard local annotation layer.

### Recheck the historical browser port

Run from the repository root with Python 3.12, Node 22 and a POSIX shell. Use a clean directory for the unzipped CPU kit and the separate experiment tables.

```sh
pages=docs/virtual-b300
tools=tools/virtual_b300
scratch=$(mktemp -d)
unzip -q "$pages/virtual-b300.zip" -d "$scratch/cpu"
unzip -q "$pages/evidence.zip" -d "$scratch/evidence"
(cd "$scratch/cpu" && python3 -BS check_kit.py && python3 -BS test_domain.py && python3 -BS check_extra.py)
python3 -BS "$tools/oracle.py" "$scratch/cpu" "$scratch/warm.csv"
python3 -BS "$tools/rank_oracle.py" "$scratch/cpu" "$scratch/order.json"
node "$tools/parity.mjs" "$scratch/warm.csv"
node "$tools/check-extras.mjs" "$scratch/cpu" "$scratch/order.json"
python3 -BS "$tools/export.py" "$scratch/cpu" "$scratch/evidence/tables"
git diff --exit-code -- "$pages"/*.json
```

The first oracle computes 95,046 predictions independently on a CPU. The other checks cover 15,312 memory predictions and 780 row schedules. Agreement tests the implementation. For hardware accuracy see the disjoint test rows in `tables/blockstudy.csv`. Primary scores exclude `fi_softmax`.

### Rebuild historical downloads

Use the same scratch directory. For new measurements, first review the updated sources and rerun all checks including the independent held-out protocol. `packages.py` accepts only the listed input files. Every generated archive has its own digest manifest.

```sh
mkdir "$scratch/bundle"
cp "$scratch/evidence/"*.lean "$scratch/bundle/"
cp -R "$scratch/evidence/tables" "$scratch/bundle/results"
python3 -BS "$tools/packages.py" "$scratch/cpu" "$scratch/bundle"
git diff --exit-code -- "$pages"/*.zip
(cd "$scratch/evidence" && python3 -BS verify.py)
```

The Lean checks require 4.37.1. All other checks are independent of Lean. Serve the docs directory over HTTP to try the browser UI. No remote simulation endpoint is used.

## Full launches and controlled histories

The default comparison has 57 launch shapes spanning 26 original and 11 additional operators. The first 56 are in the operator archive. The top-8 archive adds the 57th. The page retains the 49-launch baseline as a selectable snapshot. The paired attention panel applies five tensor-capacity scenarios to the same two launched programs. Its service rates come from issue limits and declared fractions of NVIDIA’s published dense peak. The default score always uses the full peak. The alternative branch applies to two of those shapes. The old 30-launch variants remain available for direct comparison on their original subset. A Web Worker runs only the anonymous machine programs. The UI joins individual durations after the scheduler returns. The history experiment uses the wave tables for prediction before loading its own observation file. Neither path fits durations.

From the repository root, the public checks run without a GPU.

```sh
scratch=$(mktemp -d)
pages=docs/virtual-b300
unzip -q "$pages/radix-replay.zip" -d "$scratch/radix"
unzip -q "$pages/operator-replay.zip" -d "$scratch/operators"
unzip -q "$pages/joint-replay.zip" -d "$scratch/joint"
unzip -q "$pages/history.zip" -d "$scratch/history"
node tools/virtual_b300/check-radix.mjs "$scratch/radix"
node tools/virtual_b300/check-radix-clock.mjs "$scratch/radix"
python3 -BS "$scratch/radix/radix_replay.py"
node tools/virtual_b300/check-operators.mjs "$scratch/operators"
node tools/virtual_b300/check-joint.mjs "$scratch/joint"
node tools/virtual_b300/check-history.mjs "$scratch/history"
python3 -BS "$scratch/operators/operator_replay.py" --score-only
python3 -BS "$scratch/joint/joint_replay.py" --score-only
python3 -BS "$scratch/history/history_replay.py" --score-only
```

For the complete clean rebuild use Lean 4.37.1 with leanc and run each command from its extracted directory.

```sh
(cd "$scratch/radix" && python3 -BS radix_replay.py --all --jobs 4 --cross)
(cd "$scratch/operators" && python3 -BS operator_replay.py --cross --operators --lanes)
(cd "$scratch/joint" && python3 -BS joint_replay.py --cross --lanes)
(cd "$scratch/history" && python3 -BS history_replay.py --cross --all)
```

The top-8 replay includes the ordinary 32-row example with synthetic input and a separate 360-point intervention with exact words. Both browser workers use the same lowered program. The event check compares branch choices, lane activity, memory traffic, barrier arrivals and warp order against the saved Lean execution. The scheduling check covers both service rules. The arithmetic proof runs separately with `python3 -BS radix_replay.py --proof` inside the extracted directory. The full run includes the proof. The standard benchmark counts only the ordinary example.

The data export requires the original private research workspace as input. Pass its absolute path to `operator_export.py`, `history_export.py` and `radix_export.py`. The operator exporter verifies the fixed earlier `joint-replay.zip` release by digest before extending it. Use `joint_export.py` only with that earlier source checkpoint. Public archives contain abstract programs, synthetic tensor addresses, proof sources, reference outputs and timing samples. They exclude cluster logs, raw symbols, tensor contents and machine identifiers.

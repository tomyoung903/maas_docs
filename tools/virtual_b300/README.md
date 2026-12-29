# Virtual B300

The article under `docs/virtual-b300/` is hand-maintained. The forecasting code lives in `engine.mjs` and the interface lives in `article.mjs`. All model code and data are local to the pack. The observations file supplies comparisons only. The parent site supplies the standard local annotation layer.

## Recheck the browser port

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

## Rebuild downloads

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

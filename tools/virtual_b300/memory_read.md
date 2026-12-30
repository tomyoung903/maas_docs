# Replaying the B300 memory experiment

Run from the extracted folder with Node.js 22, Python 3.10 or later, and the Lean 4.37.1 toolchain.

```sh
node memory_check.mjs
python3 -BS retime.py
```

`panels.mjs` runs the event simulation. The arguments are the tile program and placement group sizes, with a cache capacity in bytes. A nonnegative integer selects finite LRU, while Infinity retains every packet. Code numbers and operator names in `programs.json` are labels only. The machine does not read GPU measurements. `memory_check.mjs` compares all 37 output fields of 2,205 runs with saved Lean outputs. It checks the worker counts, the timeline of every worker, and that each worker assignment covers a unique tile. It also tests the 546 exact reuse thresholds and one byte less, and replicates the traffic census. `capacity.json` contains reference timings for only the archived inputs.

The first 546 rows in `programs.json` are the archived products. Rows 546 through 734 encode the 189 larger-width cases in their precommitted order. In `targets.json` each program has three rows, always flat and unlimited, grouped and unlimited, then grouped with a 132,644,864-byte budget. `wide.csv` and `plan.json` are copies from the larger-width precommitment. The separate public prediction kit includes the full model sources and commitments.

## Why a refetch may coincide with a shorter schedule

`Retiming.lean` defines a fixed log of max-plus register updates and requests to a serialized link. Every packet has an identifier. Every first request pays for its transfer. A repeat can be free or paid according to a flag. The register reading each request receives the later of its own issue tick and the packet’s availability. The link uses fixed integer credits and rounds up to whole ticks for consumers.

The theorem proves that eliminating payments for repeats in any fixed log never increases any register time. It does not require a particular cache policy. The corollary says that if a paid log beats a free log, the free replay of the paid log also beats the original free log.

`pressure_retime.py` separately checks the three finite runs that finish earlier and replays each while maintaining worker assignments and the first-transfer service order. All three use the same K and N. An early request can be delayed so that a later-ready request goes first. This intentionally relaxes earliest-ready scheduling. No hit preceded the designated owner request after retiming, as checked at runtime. Both the finite ticket and the free ticket are checked at each event. The replay and its encoding as the abstract log are distinct from the formal proof. The proof gives no speed guarantee for physical cache changes or real chip scheduling.

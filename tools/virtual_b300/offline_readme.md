# Virtual B300 on a CPU

Use Node.js 22 or later. No packages, GPU, network or service are needed.
From the directory with this file, run one of the following commands.

    node replay.mjs
    node replay.mjs --score
    node replay.mjs --primary --score --json
    node replay.mjs --local --score

By default the program produces a CSV with one prediction per input.
The summary goes to standard error. To save just the CSV, use
`node replay.mjs > predictions.csv`. The JSON option includes both.

* The default memory rule charges all requests at a shared link. Local service removes the external transfer cost. The program never selects a rule using a measured time.
* The original 30 operators have 53 inputs. All 44 operators have 82 inputs. Four dispatch two launches. Each input has equal weight. The inventory and case IDs are joined only after the simulated schedules have finished. The generator does not predict kernel selection from arbitrary Python programs. The extracted paths, launch arguments and memory layouts are inputs to the simulation.
* `--score` reads observations after prediction, then adds medians, relative errors and a summary. For split attention it uses the first start to the last finish. The score is a retrospective evaluation of existing measurements on one B300. It gives no guarantee of accuracy on new hardware or kernels.
* The two-stage interpreter starts from a program of warp instructions and demands reconstructed by the Lean lane and address checks. The matrix interpreter starts from lowered control and data-flow instructions. Resource fields in each program declare instruction costs within the virtual machine. There is no fitted constant selected by operator, shape or observed duration.
* No hardware records are needed to predict. The optional observation file paths appear in observations.txt. They can all be removed before running the default command. The other inputs and the simulator remain unchanged.
* The six newer matrix programs are checked separately with `node tools/virtual_b300/check_matrix.mjs`. This compares 34 schedules under the supported memory rules and layouts against Lean summaries. Add `--detail` to check 12 fields for every cooperative warp grant against the JavaScript interpreter. The detailed run may take several minutes.
* `lean docs/virtual-b300/Ticket.lean` verifies the request-order sensitivity proof with Lean 4.37.1. The check script matches the theorem's request vectors against the actual virtual machine. The theorem is conditional on independent clock shifts and on the specified tie rule.
* The archive includes a freestanding WebAssembly module and its C source. If clang and ld.lld from Lean 4.37.1 are on PATH, `sh tools/virtual_b300/build_cooperative.sh` rebuilds a local copy next to the source. The JavaScript interpreter is the fallback when WebAssembly is unavailable. The other Lean programs and the complete method are linked from the [study](https://tomyoung903.github.io/maas_docs/virtual-b300/#chip).

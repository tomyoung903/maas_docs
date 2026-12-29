# Paired BF16 library kernels on one B300

Run the following commands from the unpacked directory. The default only needs Python 3.10 or newer, runs on a CPU and takes no hardware measurements.

    python3 -BS duel_replay.py
    python3 -BS duel_replay.py --family rope --rows 736 --run --cross
    python3 -BS duel_replay.py --all --jobs 4 --cross

The browser also uses duels.c, a freestanding program compiled to WebAssembly. In a directory with clang and ld.lld in PATH, run sh build_duels.sh to regenerate duels.wasm. The bundled duels-machine.mjs reads launch.txt with chip.mjs and calls the binary in isolation. It passes only the selected program, clock properties, schedule and memory setting.

The first command verifies the files, redoes the scoring and checks every bound in the Lean input against the 7,790 observations. It then prints both times for one example. Try rmsnorm, rope or swiglu and a row count from cases.json. The second uses Lean 4.37.1 and leanc to compile both clocks, checks the proofs and replays two launches with three schedulers. The independent checker requires C++17. Omit --cross to run only Lean and Python. The last command covers the full set and can take hours. No model reads the observation file to generate predictions.

## Reading a row

Each of 95 comparisons has 41 paired rounds on the same inputs. A is vLLM. B is FlashInfer. The first array records whether vLLM ran first. The pairs cover 32 sizes of RMSNorm, 32 of RoPE and 31 of SwiGLU. The 224-row SwiGLU case was unavailable. Each observation is the last GPU activity duration of a six-replay group after five primes. Round zero was discarded. A separate check confirmed the expected compiled symbol and launch attributes, random order, and 2,620,522,496 output elements before and again after timing. This archive contains anonymous programs and the durations. It does not contain the original inputs, vendor binaries, disassembly or the GPU harness. It cannot repeat the numerical checks.

The forecast supplies launch geometry, residency limits, instruction demands, dependency fields and per-warp paths. Chips have 148 modeled SMs and four issue ports per SM. The clock inputs are 2,032 MHz for the core and 3,996 MHz on the 7,680-bit memory bus. These come from device properties. Values in the three schedules remain predictions under those assumptions. No fixed launch time, propagation delay, bandwidth efficiency, per-operator parameters or measured costs are added. One code path per shape comes from a static integer and address analysis. The vLLM RMSNorm and SwiGLU paths assume regular floating-point inputs. Repeating the expansion from the largest traces produced the identical launch.txt. That check does not prove the compiler reconstruction correct.

## Three schedules

- waves.csv uses FabRun.lean on unique.txt. Each set of identical SMs requests service as a batch and all blocks in a wave finish before the next wave starts.
- split.csv uses RaceRun.lean on the very same unique waves. Each SM queues its own requests. order.json reassembles both serial schedules by summing ticks before rounding to nanoseconds.
- flow.csv uses RaceRun.lean on launch.txt. Each SM queues its own requests and can start another waiting block when a slot retires. The model retires a block only after its pending work completes. The remaining queue follows saved order. For both runs of RaceRun, race_cross.cpp independently advances the chip clock one tick at a time.

Each schedule has a streaming version and a local version. Streaming sends every global request through one FIFO link at the declared peak. Local skips external service. Neither version predicts cache contents. The main model was declared as continuous replacement with streaming before computing these results. The separate-requests serial control was added after inspecting the other predictions to distinguish two effects. The measurements were already available, so this is a retrospective comparison.

## Claims and limits

DuelSamples.lean verifies the two endpoints and median ranks directly against 7,790 natural numbers. An item is the 21st of 41 when it occurs in the list and at most 20 entries are strictly smaller and at most 20 strictly larger. Python checks that both Lean data tables match samples.json. DuelLaw.lean verifies strict separation of the observed intervals. Given the measured extrema for each row, errors strictly below 112 ns preserve every possible ordering across rounds. At 112 ns a tie is possible. With independent relative errors, strict order holds for the whole set precisely below 9/1025 for any sample pairing, or below 5/217 for medians. These are perturbation thresholds. They do not estimate timestamp uncertainty or guarantee future timings.

FlowLaw.lean checks properties of the scheduler, including event order and conditions for slot reuse. Agreement with the second software implementation is a separate test. Neither check establishes how an actual B300 places or retires its blocks.

All 95 measured pairs have the same winner. Always choosing FlashInfer therefore matches the best possible score on this set. Tests of real changes of winner require a different set such as the FP8 three-way comparison.

## Four blocks on one SM

    python3 -BS duel_replay.py --proofs
    node check_four.mjs

The first command runs the Lean proofs without compiling the native simulators. The second command is an independent enumeration. It requires a recent Node.js. Refill.lean uses Flow.run directly. A rewrite with Std.TreeSet.head?_toList lets the Lean kernel evaluate the minimum of the queue. Each CTA has one warp, two slots are available and no request uses the off-chip link. All four programs have memory grants of 1, 1 and 2 ticks with issue gaps of 2, 3 and 3 ticks, followed by a one-tick exit on the slot's own issue port.

The lower bound gives freedom to leave slots or the memory port idle, so it applies even to schedules outside the default arbiter. One legal 21-tick trace delays the third block's first instruction by one tick. Another changes only the grant order at tick 14. The latter uses Flow.pick to find the runner-up at that instant and calls Flow.grant on the unmodified state. Run the example in the article to inspect the schedules.

This is a counterexample about the model. The four-instruction program is synthetic. Its optimum is not a statement about a measured B300 launch or the BF16 competition.

# Which instructions compete?

This extension changes only the local arithmetic issue rule on the B300 replay. All results are uncalibrated. The static case ledger was frozen before this calculation. The 126 existing inputs have already been studied, so scores on them are retrospective. Two extra inputs have conditional forecasts for a future 12-call test.

## Hardware question

Can sharing an execution path between floating arithmetic, integer multiply, and logic explain the observed error? We do not have the complete physical routing table for this chip. The descriptions of aggregated ALU, shared FMA Heavy and FMA Lite suggest testing contention. They do not specify the following masks, durations, assignment of comparisons, admission policy or B300 peak issue rate. See NVIDIA's [pipeline metrics](https://docs.nvidia.com/nsight-compute/ProfilingGuide/index.html#metrics-decoder) and [Blackwell occupancy limits](https://docs.nvidia.com/cuda/blackwell-tuning-guide/index.html#occupancy).

A competing idea is a Volta-like bank conflict on a three-source scalar FFMA. We count ordinary source register numbers modulo two before any operand reuse. Under a two-read-per-bank model, this test finds no conflicts in the retained FFMA streams. This eliminates an explanation inside that hypothetical model only. The older measurement is in [Jia et al., section 3.5](https://arxiv.org/pdf/1804.06826#page=32). No reuse flag is reconstructed from a local build.

## Fixed design

Keep rule 0 from the writeback experiment, the earlier immediate-write control, at 2,032 MHz. Each scheduler partition has three hypothetical 16-lane resources. H is shared, F handles arithmetic and A handles logic. One warp can issue per partition per tick. Earliest eligible instruction wins with the same tie rule as the previous study.

* FADD, FMUL and FFMA use H and F. Each costs two half-warp services. HFMA2 and HADD2 keep the earlier relative cost and use four services.
* IMAD uses H only. It needs two services, or four when the archived code assigns the wide or extended cost. The logical instructions use H and A with two services.
* Compare and select instructions (FSETP, FSEL and FMNMX) have two services. Test exactly four mappings. Digit 0 uses A, 1 uses H, 2 uses H and A, and 3 uses H and F.
* For rules 0–3, either eligible resource can start an instruction. Use both if available. With only one free, issue all services consecutively on it. For rules 4–7, a two-resource operation must start on both at once. An exclusive operation always uses its specified path. A reserved resource is released at the end of service. All other units, wait masks, credit constraints and cache rules stay unchanged.
* Primary hypothesis is rule 0. The other seven are sensitivity checks. Every rule is applied everywhere. There are no input names, elapsed times or residuals in the transition. The hypothesis about two arithmetic resources is independent of whether it succeeds on GELU.

## Decisions fixed before replay

First evaluate the two inputs that impose the earlier time-gap constraint. Use all four seeds, then run all inputs. Retain every rule including failures. A necessary condition at ±32 ns with the very permissive shared offset and variable clock is 40 times the large GELU tick count minus 30 times the small SwiGLU tick count at least 1,981,440. It also holds as a necessary condition on a shared mixture, by linearity. This threshold cannot be used to fit service times.

Compare the direct, four-seed average forecasts with the three position medians using mean absolute percentage error. Compare changes using the mean absolute error against the within-trial median of call two minus call three. Keep 90 primary cases separate from 36 diagnostics. For the additional two inputs all 24 position timings are recorded before observing hardware. They supplement the previous test plan and do not replace its forecasts. The long preparation sweep is assumed to leave no target input resident. Timings describe the device and omit host costs.

Each program carries an opcode group, original 17-bit control fields, static visit indices and the source program digest. The eight historical instruction streams come from the corresponding archived extractions. A local build differs at several control fields despite matching function names. The two additional streams are from their original local scan. The same rule maps all ten streams. None of this establishes the hardware path assignment.

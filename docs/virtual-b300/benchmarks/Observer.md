# Does the tracing method change the time we are trying to predict?

All timings for the original 35-operator test were known before this experiment. The new comparison reuses exactly those 560 inputs. The question is whether the method used to observe them matters. The experiment supplies no calibration to the simulator.

## What changes

For each card, run a separate process for each observation method. Start and finish with tracing off. Card A uses default CUPTI tracing, then hardware tracing between these two controls. Card B reverses the two traced processes. Each process owns only its own CUDA context. It uses the same NVIDIA CUPTI 13.0.1 API version 130001 and the same frozen task order. No hardware performance counters are required.

For hardware tracing, request the Blackwell Hardware Event System (HES) with cuptiActivityEnableHWTrace(1) after cuInit and before creating a CUDA context. For the software control, use the default tracing method in a fresh process. Both collect only concurrent kernel activities. Only a successful hardware request with a clean trace counts as an HES run. We can verify this API request and its return code. We cannot independently inspect where the device obtained each stamp. Reject dropped or missing records, invalid timestamps, CUPTI state warnings or errors, unexpected kernel geometry, extra activity during an empty graph and inconsistent library versions. Preserve the failure record. Never substitute the software result for a missing hardware result. A permission denial ends the collection.

For every task, capture one operator in a one-node graph. Check the launch symbol, grid, block, registers, occupancy, memory and output values against the earlier test. Compare against the FP64 CPU result rounded to BF16 before and after the measurements. Replaying the same graph uses the same pointers within that process. A match across processes establishes matching launch descriptors. It does not prove identical executed machine code or cache state. Report discrepancies in the activity metadata separately. Exclude the affected mode from scoring if its kernel name hashes differ.

## Four measurements per input

1. Replay the original one-node graph, synchronizing after each call. With tracing active, use the reported duration of that kernel. Tracing off leaves this unwrapped call untimed.
2. Use a graph with just two CUDA event-record nodes in sequence.
3. Insert one copy of the original graph between those events.
4. Insert 16 dependent copies, in series, between the events. The wrapper reuses the same inputs and outputs. GPU-side event nodes keep host submission gaps outside the measured interval. Event overhead and gaps between kernels can still be present.

Balance the four conditions by task index. Each appears exactly 140 times at each position and every ordered pair appears 140 times as neighbors. For each condition do four warmups, then 24 synchronized samples. Keep the last 21. Flush and inspect the activity buffers outside the measured samples. A full traced process must account for 241,920 kernel activities before discarding the first three samples of each set. No timing threshold filters individual observations.

## What can be ruled out

The primary clock allowances are ±64 ns per activity duration and ±1,024 ns per CUDA event interval. These are hypotheses. The event API documents a resolution around 0.5 µs. It does not guarantee an absolute accuracy bound. Also report activity allowances of 0, 32, 64, 128, 256 and 512 ns and event allowances of 0, 512, 1,024 and 2,048 ns. Use full observed ranges.

For one chain of measured kernel durations x, the smallest total duration compatible with an error allowance a is the sum of max(0, xᵢ − a). For event interval y with allowance f, a serial explanation with nonnegative gaps exists exactly when this sum is at most y + f. A feasible sum permits arbitrary idle time and zero durations. It does not identify the actual schedule. Observer.lean proves this equivalence and the test over all possible pairings.

- First compare every traced chain with its own event interval. Test the sum, the first-to-last span, overlaps and the one-copy result. Report any contradictions before interpreting a difference between modes.
- Compare the 21 traced chains against both untraced controls. If the smallest possible traced sum exceeds the largest possible untraced interval, none of the sampled chains can keep all those kernel durations when tracing is off. Do this independently for software and hardware tracing.
- Separately report strict separation of the event intervals with tracing on and off, the empty-graph control and differences between the two untraced runs. Report the direct kernel durations on both tracing paths, including the gap between medians and disjoint ranges with clock allowances.
- The original traces used the PyTorch profiler. Treat them as a separate data source, even if they agree with default CUPTI. Compare each with the same-shape direct trace. An event envelope divided by 16 describes a serial mean including gaps. It does not replace a single kernel duration.

A positive test distinguishes sampled records under the stated assumptions. It cannot alone attribute a difference to instrumentation. Clock drift, graph placement, observer semantics and changes in memory state are alternatives. An overlap cannot prove that a method is unbiased.

## Prediction check

Compare the pre-existing virtual times for the primary W model, the original blind prediction, the S bandwidth control and the C all-miss control against direct hardware-traced medians, where available. Also report software-traced scores. Include all shapes, per-size and per-operator breakdowns, mean and median absolute percentage error, signed error, early count and counts within 3% and 10%. Count controls where even the slowest untraced 16-copy envelope plus its uncertainty would be too short for 16 copies of the prediction. Keep the two boards separate. Neither this comparison nor the existing W reconstruction is a new blind operator test.

## Sources

- [NVIDIA CUPTI 13.0.1, Hardware Event System](https://docs.nvidia.com/cupti/13.0.1/main/main.html#hardware-event-system-hes)
- [CUDA Driver API, graph construction](https://docs.nvidia.com/cuda/archive/13.0.1/cuda-driver-api/group__CUDA__GRAPH.html)
- [CUDA Driver API, event elapsed time](https://docs.nvidia.com/cuda/archive/13.0.1/cuda-driver-api/group__CUDA__EVENT.html)

The public CPU checks require no hardware or vendor libraries. The GPU sources are included for inspection. Running the hardware experiment additionally requires device isolation, the pinned runtime, CUDA headers, a matching PyTorch build and an authorized B300. Device identifiers, cluster scripts and vendor binaries are excluded.

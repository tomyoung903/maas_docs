# Repeatable starts for two vector kernels

How can we test the two prices of a partly resident read without knowing which unrelated data were in cache before the experiment? These files describe a preparation strategy under explicit assumptions, the frozen predictions, a CPU verifier and an optional GPU collector. There are no new B300 measurements in this package.

## Check on a CPU

Use Python 3.11 or later. All default checks use only the standard library. The first command checks digests, generated controls, corrupt recordings, packet coverage, all initial states on small examples and the recorded assembly. The second adds 22 Lean modules and an independent replay of the environment. The third recompiles the two device kernels on the CPU.

```sh
python3 -BSu verify.py
python3 -BSu verify.py --fresh
python3 -BSu verify.py --compile
```

Use Lean 4.37.1 for the proof pass and the CUDA 13.2.51 Linux compiler, assembler and cuobjdump for compilation. Compiler options are significant, including the ptxas verbosity flag stored in binary metadata. Use `python3 -Bu build/harness.py` to verify the two full tensor layouts, source data and one deliberately broken result for each, with PyTorch on the CPU. The CPU path uses no device and provides no device timing.

## Why 172,715 packets?

Each partition has 518,144 places for distinct 128-byte tags. A 512-byte read fills two homes in each half and under the replica rule copies the other two tags into the issuing half. Dividing 1,036,288 places by at most six distinct insertions gives a lower bound of 172,715 packets. A construction achieves it. Give each of 148 blocks 1,167 packets except the last block, which gets one fewer. If exactly 74 blocks use each half, the sides issue 86,357 and 86,358 packets. They touch 518,144 and 518,146 distinct tags. The order is irrelevant for this disjoint preparation.

In the absence of any replica guarantee we use two home tags per half. The sharp sufficient count is 259,072 packets under that condition. The primary experiment goes to twice this size. Smaller counts are sensitivity checks, including a one-packet perturbation. A sweep that reuses addresses needs a distinct-tag count. For example, repeatedly touching the same location can never guarantee this reset.

## Proof boundaries

- `Fresh.lean` and `Guarantee.lean` give necessary and sufficient conditions for all future tests that branch only on designated tags. Only these tags need to be absent. The condition can be stronger than needed for one specific kernel.
- `Minimum.lean` and `Shield.lean` bound the distinct footprint. The exact formula when either side may lose up to d extra pairs from its balanced share is min(259072, ceil(2(259072 + d)/3)).
- `Pattern.lean` through `Prepared.lean` link the packet enumeration to any fixed 74 + 74 split and prove equality to the empty-start predictions for any launch count. They assume the given address mapping, guarded LRU transitions, stable placement and disjoint data. The correspondence to the compiled code is checked separately by inspection and executable tests. Lean does not interpret this cubin.
- `AdditiveCheck.lean` gives the exact least additive error compatible with an unknown constant nonnegative overhead and a range of cycle durations. This is a separate falsification test. Every raw error uses the original 2,032 MHz conversion with no extra time.

See [NVIDIA’s PTX cache operators](https://docs.nvidia.com/cuda/parallel-thread-execution/index.html#cache-operators), [SM identifier](https://docs.nvidia.com/cuda/parallel-thread-execution/index.html#special-registers-smid) and [CUDA scheduling model](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html). The global cache hint is not a guarantee of physical residency. Diagnostic samples can change on preemption. Balanced placement is a model premise.

## Optional real-board collection

Use an exclusive idle B300 with 148 SMs and CUDA capability 10.3 on Linux. This collector checks PyTorch 2.14.0+cu132 and the revision it came from. It expects the CUDA toolchain above plus working CUDA profiling. Set `CUDA_VISIBLE_DEVICES` to the one device assigned to the test. Run this from the extracted directory, naming a new destination.

```sh
python3 -Bu build/local.py --run my-board
```

The stand-alone collector recompiles and verifies the CUDA code before loading it. It uses the current CUDA device and omits cluster telemetry. It never allocates a cluster node. It needs a new destination, keeps the raw JSON lines on failure, and produces `scores.json` only after validating every graph. The CPU tests and compiler checks are complete. End-to-end timing on the intended device is pending.

See `build/Fresh.md` for the registered protocol. `inputs/fresh-plan.json` contains only the workload and collection order. `inputs/fixed.json` stores predictions from the [repeated-launch study](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/transfer/replicas/feedback/). Row order in the prediction table and errors array is alternating whole, alternating split, contiguous whole, contiguous split. Arrays in `prediction`, `signed`, `absolute`, `percent` and the consistency limits encode rational values as numerator and denominator. Signed differences are prediction minus measurement. All durations are nanoseconds. The raw device data, aggregate timing error and separate feasibility tests answer different questions. The published clock bounds are assumptions.

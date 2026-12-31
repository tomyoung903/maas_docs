# How many block capacity tests does this rule need?

The assumptions and fixed design are in README.md. Start with the commands here. The second plan extends the first. Work in this directory with Python 3.11 or later. These checks never open a GPU or load its driver. The second command also needs Lean 4.37.1, available through elan. The build can take several minutes and several GB of RAM.

    python3 -BSu audit.py
    python3 -BSu audit.py --lean

The scripts replay the two plans, check the published listings, rebuild the adversarial certificate from scratch and test all decision paths. With `--lean` the compiler checks 18 files, including imports built from the distributed sources. No native decision oracle is used. For the optional CUDA calculator comparison see README.md. The expected counts and breakdowns are in the `software` directory. The two full-size ordinary partitions use `./test ordinary 0 2` and `./test ordinary 1 2`. Their histograms agree because each warp contains 16 even and 16 odd thread counts.

The original `allocation_verify.py` reads a file named `seal.json` in its own directory. Here that name belongs to the second experiment. Use `audit.py` at the top level to verify both seals. It checks the first in a clean temporary directory. Both manifests refer to the original source listings. The private guard and compiled image appear only by digest. The two sets use the same compiled probe image. No device binary, device address, infrastructure code or absolute clock is needed to audit the arithmetic.

## What each number means

A query has four fields in the order warps per block, registers per thread, shared bytes and named barriers. The answer in the query model is the exact maximum number of identical blocks per SM. Only the declared set of 972 laws is in scope. The adaptive tree uses the previous answers only. The rules in this comparison do not include cluster placement, mixed workloads or arbitrary virtual resource counts.

- **Ten fixed queries** identify any law. CapacityMinimum.lean gives both the design and the lower bound.
- **Eight adaptive queries** suffice in the worst case. CapacityAdaptive.lean gives the actual program. It asks one question each about blocks, warps and barriers, two about registers, and two or three about shared storage. Across the 972 laws it uses seven queries for 324 and eight for 648. These are counts across models, with no claim that the laws occur equally often.
- **Four answers** suffice if the question is whether one particular law is correct. CapacityFour.lean shows that even a branching procedure cannot use fewer along the target path. A single descriptor distinguishes at most one of four nearby alternatives from the target. The four inputs and the predicted answers appear below.

| Warps | Registers | Shared bytes | Barriers | Maximum blocks |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 22 | 6,272 | 2 | 32 |
| 1 | 84 | 0 | 1 | 20 |
| 1 | 22 | 14,465 | 1 | 14 |
| 1 | 22 | 0 | 3 | 21 |

- **One 32-block witness** on the first input eliminates every model that can possibly be ruled out using valid lower bounds on the proposed rule. It leaves 90. CapacityTarget.lean proves that every one of the 90 is pointwise at least as permissive as the proposed rule over the entire legal domain. Any genuine witness exceeding the proposed capacity would instead refute the proposed model. A disappointing overlap cannot do that.

## Why seven adaptive queries cannot always work

Start with just 120 candidate laws. Thirty have common low block, warp and barrier ceilings, five register policies and six memory policies. For each of the thirty, add three rules that raise one of the three ceilings. CapacityGame.lean assigns one bit to each candidate.

A certificate node stores a set of candidates consistent with one history. A query partitions this set by answer. If an answer can still leave a set requiring at least k tests, then that node requires at least k+1 tests. The base case supplies two distinct candidates. The certificate uses 1,167 nodes over eight levels. The 44 lists in CapacityMenu.lean are sufficient answer classes. The opponent needs one hard branch. Classes can omit cases and may refine an answer class, so the argument gives the learner the advantage.

CapacityRanges.lean covers every legal register and warp count, the barrier limits and all shared-memory values. The 206 register profiles include the effect of the common ceilings. The 56 shared-memory profiles use monotonicity between endpoints. The proofs in CapacityProfiles.lean and CapacityBands.lean show when an answer is constant across a set, including ties at the common ceiling. CapacityResponses.lean checks a valid choice of answer classes for every pair of profiles. CapacityDepth.lean checks every transition. Together they cover all legal queries, including ones that combine several limits. The generator `capacity_certificate.py` is outside the proof's trust boundary.

## What runs on hardware

The first plan has 153 descriptors. The second has 42. They intentionally share some inputs. The second plan starts with four confirmation queries to the driver. A fresh adaptive strategy then consults the driver after each answer. Extra driver queries collect the full comparison grid. Physical measurements use a predetermined order for 106 launches including twelve repetitions of the 32-block test. Their order never depends on a measured time. The first and second plans specify separate repetitions, and both preserve the raw relative intervals for each participating block. The memory sweep includes a one-byte perturbation on each side of eight combined limits. The second protocol checks 24,646,144 thread outputs. The supplementary results, when included, identify exactly which measurements completed.

The software driver's theoretical capacity is an exact answer from a particular implementation. The GPU traces use the lower-bound interpretation under the timing and residency assumptions in README.md. Even perfect agreement with the target would leave open all timing, placement, fairness and forward-progress questions outside this arithmetic model.

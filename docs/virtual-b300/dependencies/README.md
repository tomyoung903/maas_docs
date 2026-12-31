# When may a GPU simulator omit a dependency check?

A consumer must wait until its input exists. Sometimes the compiled instruction spacing and barrier waits already force this order. The question here is whether **every legal timeline** obeys each such read. The result concerns the listed model assumptions. It does not certify silicon, the disassembler, a complete CUDA trace, global progress, contention, execution time or the optimality of any kernel.

## Reproduce

Use Python 3.12 in the extracted directory. The optional proof rebuild uses Lean 4.37.1 with the standard library. No GPU, model weights, third-party Python packages or device traces are required.

    python3 -BSu read_recheck.py
    python3 -BSu read_recheck.py --lean

The first command checks the manifest, follows register definitions in reverse, reconstructs both dependency sets, verifies witness clocks and regenerates 28 Lean input modules. It also compares the theorem with direct schedule enumeration on small examples and rejects 15 corruptions. The optional second step recompiles the full proof in a temporary directory and checks the printed axiom dependencies. The kernel checks concrete propositions with decide +kernel. There are no user axioms, native_decide calls or admitted results.

Check the archive digest against the public page separately. A self-contained manifest checks consistency within the archive. It cannot authenticate where the data originated.

## What is the input?

The two vector studies use full tiles of 1,024 elements in 128-thread blocks. We use the compiled, straight path through the first exit. We assume the tail branch is not taken and all encoded control waits apply even at a predicated step. The two sets contain 35 earlier and 81 further PyTorch symbols. Several share the same path descriptor. The 15,692 static instruction positions and 5,737 conservative register edges count the 116 symbol records once each. They are neither kernel launches nor counts weighted by the number of blocks. Eleven records have no relevant register edge.

The tables are derived from the sm_100 objects in the pinned PyTorch 2.14.0+cu132 wheel. The public input starts at the reduced instruction fields. It omits the binaries, raw disassembly and timing data. Instructions and register names use zero-based local identifiers. The association of a compiled path with an actual launch requires independent verification.

- inputs/names.json associates each anonymized key with the earlier or later panel and the symbol label.
- In inputs/dependencies.json each trace row gives the minimum issue gap, class, write-barrier number and wait mask. A gap is the larger of one and the low four control bits. Six identifiers are numbered 0 through 5. Value 7 means no write. Class 0 covers operations outside this test. Classes 1 through 6 are FFMA including RM and SAT, BF16 pack, FP16 pack, EX2, reciprocal and reciprocal square root.
- In inputs/roles.json a row contains scalar registers read, scalar registers written and a signed predicate version. Zero means unconditional. Opposite signs of the same integer denote complementary tests. Register indices are local dense labels. Wide operands are expanded. Uniform registers and predicate values themselves are outside the six target result classes.
- The predicate-aware table has 5,641 edges. Forward tracking of surviving writes and a reverse per-register scan agreed. Predicated redefinitions create fresh predicate versions even when a lane might retain the old bit. This abstraction can include impossible reads.
- The broader test independently allows any predicated write to preserve an earlier value. It connects any tagged definition to a later read of that register with no intervening unconditional write. This adds 96 edges. Flow.Feeds defines this relation by splitting the list, independently of the live-set algorithm. Flow.recorded proves the scan never misses such a read if the certificate passes.
- Each edge record gives producer i, consumer j, protective writer s, wait u, class, total minimum gap and margin. For a simple gap the two protective indices are zero placeholders. Indices in the seven indirect examples identify a later writer. It need not write the same register. It must have the same delay class.
- A compiler field occupies 16 bits in the Lean trace with the first instruction at the low end. The gap occupies bits 0–3, class 4–6, write 7–9 and mask 10–15. Each witness clock uses 16 bits per timestamp. Arithmetic in the proofs uses unbounded natural numbers.

## General decision procedure

For one finite ordered stream, write P[k] for the cumulative minimum issue gaps before position k. The prefix is nondecreasing. Let t[k] be its issue time and d[k] its nonnegative result delay. Adjacent issue gaps must be at least the prescribed gaps. A gate from s to u forces t[u] ≥ t[s]+d[s]. In the compiled model a later wait must observe every earlier writer with the matching identifier. Other stalls can be arbitrarily long. Each operation class may have a result ceiling C, a bound B on any decrease from an earlier delay to a later one of the same class, both or neither. An increase is unrestricted except by the ceiling. A missing limit means no finite upper bound.

For a read i → j with i < j, the input is always ready exactly when at least one of the following holds.

1. A gate from i ends at u ≤ j.
2. The class ceiling is at most P[j]−P[i].
3. Some later writer s of the same class has a gate to u with i < s < u ≤ j, and the decrease bound is at most P[s]−P[i]+P[j]−P[u].

The third rule adds the time before the later writer to the time after the wait. Any extra stall only helps. For necessity, suppose all three fail. Give i delay D = P[j]−P[i]+1. Give later operations in its class delay max(0,D−B), or zero when B is unbounded. Give every remaining position zero delay. Issue at the base prefix through j and add (k−j)D to the prefix after j. Every intervening gate fits because its margin was too small. The consumer issues one tick early. This construction also works when there are multiple intervening gates.

GateLaw.complete proves this equivalence on arbitrary finite ordered streams with arbitrary forward gates. GateLaw.exactRead and GateLaw.exactList connect it to the compiled-field model. The proof does not require a fixed number of instructions or operation classes. Move to a different scheduler, remove a coded wait or weaken a gap and the input relation must be reestablished. Additional mandatory stalls can remove a failure witness.

## The complete region for this panel

Decision.completePanel proves necessity and sufficiency for the conservative relation. There are 5,237 simple gap checks, 493 waits on the source itself and seven waits on a later writer. The valid class limits are exactly the conjunction of these five requirements.

- FFMA has a result ceiling of at most 4 ticks.
- Packed BF16 conversion has a result ceiling of at most 4.
- Packed FP16 conversion has a result ceiling of at most 4.
- EX2 has a result ceiling of at most 40 or a decrease bound of at most 22.
- Reciprocal has a result ceiling of at most 27 or a decrease bound of at most 10.

No such restriction is needed for reciprocal square root. All 145 uses have their own gate. The limits are conditions for the stated universal guarantee. An operation can take longer on one actual run without a hazard if something else delayed the read.

For the smaller predicate-aware list, ProofSet.exactly checks the five-coordinate form with no special-function ceilings. AllPaths.sharp checks the same five coordinates against the broader relation. AllPaths.independent verifies that increasing any coordinate by one tick admits a violation even when the other four are fixed. In the general region, an alternative absolute ceiling can replace a decrease bound.

Two sharp examples are the earlier exponential at indices 62 → 88 via 68 → 82, and the later FP16 inverse hyperbolic tangent at 193 → 215 via 199 → 213. Constructed delays of 41 versus 18, and 28 versus 17, respectively, fail by one tick. These numbers are counterexamples. They are not predictions of the device's latencies. The eight [instruction hypotheses](https://tomyoung903.github.io/maas_docs/virtual-b300/instructions/) each obey the region because they assume fixed delays per class and at most four ticks for FFMA and the two packed results.

## Interpretation and limits

A control sequence is a stipulated timing constraint. Neither the field parser nor the physical meanings of the barriers and waits are proved. The theorem checks a conditional optimization of a simulator. It cannot justify skipping the encoded waits themselves or ignoring other operand classes, dynamic branches, aliases in memory, block dependencies or the readiness of the device scheduler. It also makes no claim of a minimal independent basis for the B300 chip.

For the contexts in which these records appeared, see the [earlier vector panel](https://tomyoung903.github.io/maas_docs/virtual-b300/vectors/) and the [separate forward test](https://tomyoung903.github.io/maas_docs/virtual-b300/forward/).

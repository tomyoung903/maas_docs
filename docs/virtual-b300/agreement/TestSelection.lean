import ProbeCounts
import SignatureMinimal
namespace Signatures
set_option maxHeartbeats 0
set_option maxRecDepth 32000

theorem sameClocks :
    (pairs book).all (fun d => ((d.ticks == 0) == (d.ns == 0))) = true ∧
    (pairs book).all (fun d =>
        ((d.grants ||| d.ticks ||| d.choices) == d.grants) &&
        ((d.ticks ||| d.ns) == d.ticks)) = true := by decide +kernel
theorem always (p q : View Column) (hp : p ∈ book) (hq : q ∈ book) :
    indistinguishable clocks p q ↔ indistinguishable nanos p q := by
  by_cases h : p = q
  · subst q
    exact ⟨fun _ k => (change_false p.ns p.ns k).mpr rfl,
      fun _ k => (change_false p.ticks p.ticks k).mpr rfl⟩
  · have e := List.all_eq_true.mp sameClocks.1 _ (pair_mem hp hq h)
    have b := Bool.eq_iff_iff.mp (beq_iff_eq.mp e)
    simp only [beq_iff_eq] at b
    rw [identical, identical]
    exact b

/-- Test 372 is 72 x 9, cold. -/
theorem tickClasses (p q : View Column) (hp : p ∈ book) (hq : q ∈ book) :
    p.ticks.read 372 = q.ticks.read 372 ↔ ∀ i, p.ticks.read i = q.ticks.read i := by
  apply single_classes _ _ hp hq
  rw [one_spec,clocksResult.2]
  decide +kernel

/-- Test 1 is 4 x 1, repeat. The two calls cover every pair that ever
    differs in rounded time. No single test does so. -/
theorem roundMinimum : covers nanos [1,372] ∧ ∀ xs, covers nanos xs → 2 ≤ xs.length := by
  constructor
  · exact two_spec (by decide) (by decide) (by decide +kernel)
  · intro xs h
    cases xs with
    | nil =>
      have n : nanos (delta r0000 r0001) ≠ 0 := by decide +kernel
      have e : r0000 ≠ r0001 := by
        intro eq
        have g : r0000.grants.read 16 ≠ r0001.grants.read 16 := by decide +kernel
        exact g (by rw [eq])
      obtain ⟨i,hi,_⟩ := h.2 _ (pair_mem inr0000 inr0001 e) n
      simp at hi
    | cons a xs =>
      cases xs with
      | nil =>
        rw [one_spec,nanosResult.2,Nat.zero_testBit] at h
        contradiction
      | cons b xs => simp

/-- A single grant signature, from test 167 (32 x 28, repeat), identifies a rule. -/
theorem oneGrant {p q : View Column} (hp : p ∈ book) (hq : q ∈ book)
    (h : p.grants.read 167 = q.grants.read 167) : p = q := by
  apply strongGrant 167 _ _ hp hq h
  · rw [one_spec,issuedResult.2]
    decide +kernel
  · decide +kernel

theorem classes :
    (book.map (fun p => p.ticks.read 372)).eraseDups.length = 41 ∧
    (book.map (fun p => (p.ns.read 1,p.ns.read 372))).eraseDups.length = 41 ∧
    (book.map (fun p => p.grants.read 167)).Nodup := by decide +kernel

end Signatures
#print axioms Signatures.always
#print axioms Signatures.tickClasses
#print axioms Signatures.roundMinimum
#print axioms Signatures.oneGrant
#print axioms Signatures.classes
#print axioms Signatures.minimal

import PhaseClock
/-!
The data generator subtracts a common offset from every due time
and test of the same barrier generation. Equal cases share one
certificate with an explicit, positive multiplicity.
-/
namespace PhaseTable
open PhaseBalance PhaseClock

structure Phase where
  copies : Nat
  expected : Nat
  payments : Trace
  tests : List (Nat × Bool)

def good (p : Phase) : Bool :=
  let z := p.payments
  let l := ops z
  decide (0 < p.copies ∧ 0 < p.expected ∧ p.expected ≤ 1048575 ∧
    count l = p.expected ∧ billed l = paid l ∧ billed l ≤ 1048575) &&
  l.all (fun x => decide (0 < x.arrive + x.expect + x.credit)) &&
  z.all (fun x => decide (x.operation.expect = 0) ||
    z.any fun y => decide (x.atTick ≤ y.atTick ∧ 0 < y.operation.arrive)) &&
  p.tests.all (fun test => decide (test.2 = decide (limit z ≤ test.1)))

variable {p : Phase}
theorem valid (h : good p = true) :
    opens p.expected (ops p.payments) ∧
    nontrivial (ops p.payments) ∧ covered p.payments ∧
    billed (ops p.payments) ≤ 1048575 ∧
    (∀ test ∈ p.tests, test.2 = true ↔ limit p.payments ≤ test.1) := by
  simp only [good,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true,
    Bool.or_eq_true,List.any_eq_true] at h
  obtain ⟨⟨⟨⟨_,_,_,quota,balanced,bound⟩,pos⟩,cover⟩,checks⟩ := h
  refine ⟨⟨quota,by unfold tx; rw [balanced]; omega⟩,pos,?_,bound,?_⟩
  · intro x mem b
    exact (cover x mem).resolve_left (by omega)
  · intro x mem
    rw [checks x mem,decide_eq_true_eq]

theorem all_times (h : good p = true) (t : Nat) :
    opens p.expected (seen p.payments t) ↔ limit p.payments ≤ t :=
  release (valid h).1 (valid h).2.1 (valid h).2.2.1 t

-- A common translation, including at an equality, preserves all answers.
def stamp (offset : Nat) (z : Trace) : Trace :=
  z.map (fun x => ⟨offset+x.atTick,x.operation⟩)
theorem translate (z : Trace) (t offset : Nat) :
    seen (stamp offset z) (offset+t) = seen z t := by
  induction z with
  | nil => rfl
  | cons x xs ih =>
    by_cases h : x.atTick ≤ t
    · simp [seen,stamp,ops,h,Nat.add_le_add_iff_left] at ih ⊢
      exact ih
    · simp [seen,stamp,ops,h,Nat.add_le_add_iff_left] at ih ⊢
      exact ih
theorem actual (h : good p = true) (offset : Nat) {test} (ht : test ∈ p.tests) :
    test.2 = true ↔ opens p.expected (seen (stamp offset p.payments) (offset+test.1)) := by
  rw [translate,all_times h]
  exact (valid h).2.2.2.2 test ht

abbrev Table := List Phase
def cases (xs : Table) := (xs.map Phase.copies).sum
def trials (xs : Table) := (xs.map fun q => q.copies*q.tests.length).sum
def volume (xs : Table) := (xs.map fun q => q.copies*billed (ops q.payments)).sum
def Cert (xs : Table) (n m v : Nat) :=
  xs.all good = true ∧ cases xs = n ∧ trials xs = m ∧ volume xs = v
instance (xs : Table) (n m v : Nat) : Decidable (Cert xs n m v) := by
  unfold Cert; infer_instance
theorem merge {x y : Table} {n m v a b c : Nat} (p : Cert x n m v) (q : Cert y a b c) :
    Cert (x++y) (n+a) (m+b) (v+c) := by
  obtain ⟨ok,i,j,k⟩ := p
  obtain ⟨ok',i',j',k'⟩ := q
  unfold cases trials volume at *
  simp [Cert,cases,trials,volume,ok,ok',i,j,k,i',j',k']

theorem accepted {xs : Table} {m n v : Nat} (pass : Cert xs n m v) (mem : p ∈ xs)
    (offset : Nat) {test} (ht : test ∈ p.tests) :
    test.2 = true ↔ opens p.expected (seen (stamp offset p.payments) (offset+test.1)) :=
  actual (List.all_eq_true.mp pass.1 p mem) offset ht
#print axioms all_times
#print axioms accepted
end PhaseTable

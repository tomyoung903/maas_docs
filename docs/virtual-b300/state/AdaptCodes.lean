import ScenarioCodes
/-! Cut certificates with target-dependent encodings may be verified
in disjoint sublists, provided both lists use the same threshold. -/
namespace ScenarioCodes

theorem glue {c : Cut} {u v : List Nat} {x y : Table} (left : varyOK c u x = true)
    (right : varyOK c v y = true) : varyOK c (u ++ v) (x ++ y) = true := by
  induction u generalizing x with
  | nil =>
    cases x with
    | nil => exact right
    | cons => simp [varyOK] at left
  | cons a t ih =>
    cases x with
    | nil => simp [varyOK] at left
    | cons g gs =>
      simp only [varyOK,Bool.and_eq_true] at left
      simp only [List.cons_append,varyOK,Bool.and_eq_true]
      exact ⟨left.1, ih left.2⟩

def witnessRow (c : Cut) (data : Table) :=
  match data[c.focus]? with
  | none => false
  | some g => refuses c [g]

theorem sharedParts {data : Table} {c : Cut}
    (shape : decide (0 < c.symbols ∧ c.num < c.den) = true)
    (code : varyOK c c.words data = true)
    (bad : witnessRow c data = true) : Check data true c = true := by
  unfold Check
  rw [shape]
  simp only [ite_true,Bool.true_and,code]
  exact bad

#print axioms glue
#print axioms sharedParts
end ScenarioCodes

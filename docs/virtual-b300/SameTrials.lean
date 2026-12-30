import SameOverlap
namespace Same
def lowSamples : List Nat := [1312, 1312, 1280, 1280, 1312, 1312, 1312, 1312, 1280, 1312, 1312, 1313, 1313, 1313, 1312, 1312, 1312, 1312, 1312, 1312, 1312, 1312, 1312, 1312, 1312, 1312, 1344, 1313, 1344, 1313, 1312]
def highSamples : List Nat := [3552, 3520, 3552, 3520, 3552, 3552, 3552, 3552, 3520, 3552, 3520, 3520, 3551, 3520, 3553, 3552, 3553, 3520, 3552, 3552, 3552, 3552, 3520, 3520, 3552, 3520, 3552, 3552, 3520, 3520, 3553]

/-- The central element of a list of 31. Both sides can include ties. -/
def central (xs : List Nat) (m : Nat) : Prop :=
  xs.length = 31 ∧ (xs.filter (· ≤ m)).length ≥ 16 ∧ (xs.filter (· ≥ m)).length ≥ 16

theorem observations :
    central lowSamples 1312 ∧ central highSamples 3552 ∧
    (∀ x ∈ lowSamples, 1280 ≤ x ∧ x ≤ 1344) ∧
    (∀ y ∈ highSamples, 3520 ≤ y ∧ y ≤ 3553) := by
  unfold central
  decide +kernel

theorem every_pair {l a b d p q x y : Nat} (m : modeled l a b)
    (ok : correction d a b p q) (hx : x ∈ lowSamples) (hy : y ∈ highSamples) :
    ¬ (band 20 p (x*d) ∧ band 20 q (y*d)) := by
  obtain ⟨_,_,sx,sy⟩ := observations
  have := sx _ hx
  have := sy _ hy
  exact sample_limit m ok (Nat.mul_le_mul_right _ (by omega))
    (Nat.mul_le_mul_right _ (by omega)) (Nat.mul_le_mul_right _ (by omega))

#print axioms observations
#print axioms every_pair
end Same

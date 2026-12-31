import Std

/-!
A query gives an integer time. Each reading may incur any uncertainty
within a closed interval centered at the query result. The doubled radius
is R / D ns. Exact overlap is tested with integer arithmetic. Whenever two
policies overlap, their midpoint readings are constructive witnesses.
-/
namespace Resolution
structure Flags where
  b0 : Bool
  b1 : Bool
  b2 : Bool
  b3 : Bool
  b4 : Bool
  b5 : Bool
  b6 : Bool
  b7 : Bool
  b8 : Bool
  b9 : Bool
  b10 : Bool
  b11 : Bool
  b12 : Bool
  b13 : Bool
  b14 : Bool
  deriving DecidableEq

abbrev Test := Flags → Nat

def Near (D R a b : Nat) := D*a ≤ D*b + R ∧ D*b ≤ D*a + R
def Overlap (ts : List Test) (D R : Nat) (x y : Flags) :=
  ∀ f ∈ ts, Near D R (f x) (f y)
def Identified (ts : List Test) (D R : Nat) (x : Flags) :=
  ∀ y, Overlap ts D R x y → y=x

/-- A reading z is expressed in units of a half nanosecond. If the
    continuous intervals overlap, the half-integral midpoint works. -/
def Allowed (D R a z : Nat) :=
  D*z ≤ 2*(D*a) + R ∧ 2*(D*a) ≤ D*z + R

theorem midpoint {D R a b : Nat} :
    Near D R a b ↔ Allowed D R a (a+b) ∧ Allowed D R b (a+b) := by
  unfold Near Allowed
  rw [Nat.mul_add]
  omega

theorem overlap_iff {D R a b : Nat} :
    Near D R a b ↔ ∃ z, Allowed D R a z ∧ Allowed D R b z := by
  constructor
  · exact fun h => ⟨a+b,midpoint.mp h⟩
  · rintro ⟨z,h,i⟩
    unfold Near
    unfold Allowed at *
    omega

def Consistent (ts : List Test) (D R : Nat) (x : Flags) (z : Test → Nat) :=
  ∀ f ∈ ts, Allowed D R (f x) (z f)

theorem same_answers {ts : List Test} {D R : Nat} {x y : Flags} :
    Overlap ts D R x y ↔ ∃ z, Consistent ts D R x z ∧ Consistent ts D R y z := by
  constructor
  · intro h
    exact ⟨fun f => f x + f y,fun f mem => (midpoint.mp (h f mem)).1,
      fun f mem => (midpoint.mp (h f mem)).2⟩
  · rintro ⟨z,h,i⟩ f m
    exact overlap_iff.mpr ⟨z f,h f m,i f m⟩

/-- Even a reader with the entire answer function cannot always decide
    between the pair. Asking for calls adaptively only restricts what it
    sees. Repeated calls may receive the same adverse midpoint. -/
theorem indistinguishable {ts : List Test} {D R : Nat} {x y : Flags}
    (o : Overlap ts D R x y) (ne : y ≠ x)
    (read : (Test → Nat) → Flags) :
    ∃ z, (Consistent ts D R x z ∧ read z ≠ x) ∨ (Consistent ts D R y z ∧ read z ≠ y) := by
  obtain ⟨z,a,b⟩ := same_answers.mp o
  by_cases h : read z = x
  · exact ⟨z,Or.inr ⟨b,by rw [h]; exact Ne.symm ne⟩⟩
  · exact ⟨z,Or.inl ⟨a,h⟩⟩

theorem under {a b D R k : Nat} (small : R < D*k)
    (h : Near D R a b) : a < b+k ∧ b < a+k := by
  obtain ⟨l,r⟩ := h
  constructor
  · exact Nat.lt_of_mul_lt_mul_left (by rw [Nat.mul_add]; omega : D*a < D*(b+k))
  · exact Nat.lt_of_mul_lt_mul_left (by rw [Nat.mul_add]; omega : D*b < D*(a+k))

theorem enlarge {a b D R k : Nat} (big : D*k ≤ R)
    (h : a ≤ b+k ∧ b ≤ a+k) : Near D R a b := by
  have l := Nat.mul_le_mul_left D h.1
  have r := Nat.mul_le_mul_left D h.2
  rw [Nat.mul_add] at l r
  unfold Near
  omega

def both (f : Bool → Bool) : Bool := f true && f false
theorem every {f : Bool → Bool} (ok : both f = true) (b : Bool) : f b = true := by
  cases b
  · exact (Bool.and_eq_true_iff.mp ok).2
  · exact (Bool.and_eq_true_iff.mp ok).1

theorem outside {x y : Flags} {D R : Nat} {f : Test} (same : f x = f y) :
    Near D R (f x) (f y) := by
  rw [same]
  exact ⟨Nat.le_add_right _ _,Nat.le_add_right _ _⟩

theorem universal {ts extra : List Test} {D R : Nat} {x y : Flags} (shrink : Flags → Flags)
    (hid : shrink x = shrink y) (h : Overlap ts D R x y) :
    Overlap (ts ++ extra.map (fun f p => f (shrink p))) D R x y := by
  intro f m
  rcases List.mem_append.mp m with a | b
  · exact h f a
  · obtain ⟨t,_,rfl⟩ := List.mem_map.mp b
    exact outside (f := fun p => t (shrink p)) (congrArg t hid)

#print axioms indistinguishable
#print axioms universal
end Resolution

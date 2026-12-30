import FlushRows

/-!
Falsification, separate from the scheduler. "data" is an exported table,
one row per eight-store policy. Durations in the theorems are rational
numbers of nanoseconds with arbitrary common denominator d. Tick times
use 125/254 ns. We make no assumption on the timer's physical accuracy.
-/
namespace FlushRows

def wellFormed (i : Nat) : List (Nat × Nat × Nat) → Bool
  | [] => i == 128
  | (j,a,b)::tail => j == i && a+7308 ≤ b && (a+7308 != b || j == 0) &&
      wellFormed (i+1) tail

set_option maxRecDepth 8000 in
set_option maxHeartbeats 2400000 in
theorem checked : wellFormed 0 data = true := by decide +kernel

theorem difference (k : Nat) (xs : List (Nat × Nat × Nat)) (good : wellFormed k xs = true)
    {j a b : Nat} (h : (j,a,b) ∈ xs) :
    a+7308 ≤ b ∧ (a+7308 = b → j = 0) := by
  induction xs generalizing k with
  | nil => simp at h
  | cons v xs ih =>
    obtain ⟨u,p,q⟩ := v
    simp [wellFormed] at good
    rcases List.mem_cons.mp h with e|m
    · cases e
      exact ⟨good.1.1.2, fun h => good.1.2.resolve_left (by simp [h])⟩
    · exact ih _ good.2 m

theorem all_policies (k : Nat) (xs : List (Nat × Nat × Nat)) (good : wellFormed k xs = true)
    (j : Nat) (lo : k ≤ j) (hi : j < 128) : ∃ a b, (j,a,b) ∈ xs := by
  induction xs generalizing k with
  | nil => simp [wellFormed] at good; omega
  | cons v xs ih =>
    obtain ⟨u,p,q⟩ := v
    simp [wellFormed] at good
    by_cases e : j = k
    · exact ⟨p,q,List.mem_cons.mpr (.inl (by rw [e,good.1.1.1]))⟩
    · obtain ⟨a,b,m⟩ := ih (k+1) good.2 (by omega)
      exact ⟨a,b,List.mem_cons.mpr (.inr m)⟩

theorem has_row (j : Fin 128) : ∃ a b, (j.val,a,b) ∈ data :=
  all_policies 0 _ checked _ (Nat.zero_le _) j.isLt

theorem witness : (0,1846,9154) ∈ data := List.mem_cons_self

/-- p/d and q/d are the two times after any correction. The additional
    time can be different on the two inputs if it is no smaller on the
    larger input. A common offset is included. -/
def nondecreasing (d a b p q : Nat) : Prop :=
  254*p + 125*b*d ≤ 254*q + 125*a*d

theorem gap {j a b d p q : Nat} (m : (j,a,b) ∈ data)
    (extra : nondecreasing d a b p q) :
    254*p + 913500*d ≤ 254*q := by
  have h := Nat.mul_le_mul_right d (difference 0 _ checked m).1
  unfold nondecreasing at extra
  simp only [Nat.add_mul, Nat.mul_assoc] at h extra
  omega

def within3 (forecast actual : Nat) :=
  97*actual ≤ 100*forecast ∧ 100*forecast ≤ 103*actual

/-- All 31 × 31 pairings are included. Each recorded activity can even
    change independently by two nanoseconds in the favourable direction. -/
theorem no_three {j a b d p q x y : Nat} (m : (j,a,b) ∈ data) (pos : d > 0)
    (extra : nondecreasing d a b p q)
    (small : 2718*d ≤ x) (large : y ≤ 6051*d) :
    ¬ (within3 p x ∧ within3 q y) := by
  have g := gap m extra
  unfold within3
  omega

/-- For the same model, the extreme recorded samples moved out by three
    nanoseconds would admit an equal added delay. This is a logical
    counterexample, not a delay used by the simulator. -/
theorem three_breaks :
    ∃ a b p q, (0,a,b) ∈ data ∧ 254*p + 125*b*254 = 254*q + 125*a*254 ∧
      within3 p (2717*254) ∧ within3 q (6052*254) := by
  exact ⟨1846,9154,2636*254,2636*254+913500,witness,by unfold within3; decide +kernel⟩

/-- Exact one-sided lower bound for the maximum relative error on the
    two medians. It also bounds the ordinary two-sided maximum. -/
theorem median_bound {j a b d p q : Nat} (m : (j,a,b) ∈ data)
    (extra : nondecreasing d a b p q) :
    2178304*p ≤ (2178304-133212)*2752*d ∨
    (2178304+133212)*5824*d ≤ 2178304*q := by
  have g := gap m extra
  omega

/-- Attainability of the minimax lower bound if an adversary is allowed
    to choose an arbitrary common offset in hindsight. -/
theorem tight :
    ∃ d p q, 0 < d ∧ 254*p+125*9154*d = 254*q+125*1846*d ∧ 125*1846*d ≤ 254*p ∧
    2178304*p = (2178304-133212)*2752*d ∧
    (2178304+133212)*5824*d = 2178304*q := by
  exact ⟨2178304,(2178304-133212)*2752,(2178304+133212)*5824,by decide +kernel⟩

#print axioms checked
#print axioms has_row
#print axioms no_three
#print axioms three_breaks
#print axioms median_bound
#print axioms tight
end FlushRows

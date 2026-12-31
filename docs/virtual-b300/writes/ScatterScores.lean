import Scatter
/-!
Conditional clock algebra for an event around a single launch or a pair.
No theorem assumes a hardware counter or a particular configuration of ECC.
-/
namespace Scatter

def deadline (n rate slack : Nat) : Nat := (n+rate-1)/rate-slack

theorem roundedCut (n rate slack t : Nat) (hr : 0 < rate) :
    t < deadline n rate slack ↔ (t+slack)*rate < n := by
  unfold deadline
  rw [Nat.lt_sub_iff_add_lt, Nat.lt_div_iff_mul_lt hr]
  omega

def missing (n rate slack t : Nat) : Nat := n-(t+slack)*rate

theorem shortfall (n rate slack t : Nat) (hr : 0 < rate) :
    0 < missing n rate slack t ↔ t < deadline n rate slack := by
  rw [roundedCut _ _ _ _ hr]
  unfold missing
  omega

-- Either omit some transfers or let them spill past the interval.
theorem budget (n rate slack t outside : Nat) :
    missing n rate slack t ≤ outside ↔
    ∃ actual served : Nat, actual ≤ t+slack ∧ served ≤ actual*rate ∧ n ≤ served + outside := by
  unfold missing
  constructor
  · intro h
    exact ⟨t+slack,(t+slack)*rate,Nat.le_refl _,Nat.le_refl _,by omega⟩
  · rintro ⟨a,s,h1,h2,h3⟩
    have h4 := Nat.mul_le_mul_right rate h1
    omega

-- The same credit can cover both launches only if it also meets a
-- single bound on the entire two-launch interval.
theorem twoCalls (bytes rate slack t actual paid1 paid2 outside : Nat)
    (h0 : actual ≤ t+slack) (h1 : paid1+paid2 ≤ actual*rate)
    (h2 : bytes+bytes ≤ paid1+paid2+outside) :
    missing (2*bytes) rate slack t ≤ outside := by
  exact (budget _ _ _ _ _).mpr ⟨actual,paid1+paid2,h0,h1,by omega⟩

theorem faster (x y slack trueX trueY : Nat)
    (xlo : x ≤ trueX+slack) (yhi : trueY ≤ y+slack)
    (lt : y+2*slack < x) : trueY < trueX := by omega

-- At least one observation remains compatible if even a single
-- interval is long enough. That is different from checking every case.
theorem allShort (times : List Nat) (n rate slack : Nat) (r : 0 < rate) :
    (∀ t ∈ times, t < deadline n rate slack) ↔
    ¬ ∃ t ∈ times, ∃ actual : Nat, actual ≤ t+slack ∧ n ≤ actual*rate := by
  constructor
  · rintro bad ⟨t,mem,a,e,k⟩
    have h := (roundedCut _ _ _ _ r).mp (bad t mem)
    exact reject n rate t slack h ⟨a,k,e⟩
  · intro no t mem
    rw [roundedCut _ _ _ _ r]
    apply Nat.lt_of_not_ge
    intro h
    exact no ⟨t,mem,t+slack,Nat.le_refl _,by omega⟩

theorem floors256 :
    deadline 2147483648 8000 1024 = 267412 ∧
    deadline 4294967296 8000 1024 = 535847 ∧
    deadline (2*4294967296) 8000 1024 = 1072718 ∧
    missing 4294967296 8000 1024 535846 = 7296 ∧
    missing 4294967296 8000 1024 535847 = 0 := by decide

end Scatter
#print axioms Scatter.roundedCut
#print axioms Scatter.shortfall
#print axioms Scatter.budget
#print axioms Scatter.twoCalls
#print axioms Scatter.faster
#print axioms Scatter.allShort
#print axioms Scatter.floors256

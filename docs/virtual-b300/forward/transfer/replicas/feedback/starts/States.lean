import Sweep
namespace LaunchState
set_option maxHeartbeats 2000000

-- Clock in [1800,2400] MHz. Express time and counts with one
-- common positive denominator. E is a uniform radius, A is a
-- nonnegative time shared by every position. Counts exclude A.
def band (l u E A C : Int) : Prop :=
  9 * (l-E-A) ≤ 5 * C ∧ 5 * C ≤ 12 * (u+E-A)

-- A kernel lasting t scaled ns at f MHz spends f*t/1000
-- scaled cycles. The two one-sided inequalities are necessary
-- even when f may vary between launches.
theorem atClock {l u E A C t f : Int}
    (a : l - E ≤ t + A) (b : t + A ≤ u + E) (h : 0 ≤ t)
    (slow : 1800 ≤ f) (fast : f ≤ 2400) (m : f*t = 1000*C) :
    band l u E A C := by
  have s := Int.mul_le_mul_of_nonneg_right slow h
  have v := Int.mul_le_mul_of_nonneg_right fast h
  unfold band
  omega

-- No assumptions on cache geometry, service policy or fixed overhead
-- beyond nonnegativity. A larger common time makes the required gap larger.
theorem costGap (l1 u1 l2 u2 E A C D : Int) (h : band l1 u1 E A C)
    (j : band l2 u2 E A D) :
    9*l1 - 12*u2 - 21*E + 3*A ≤ 5*(C-D) := by
  unfold band at *
  omega

theorem impossible (l1 u1 l2 u2 E A C : Int) (a : 0 ≤ A)
    (h : band l1 u1 E A C) (j : band l2 u2 E A C) :
    9*l1 - 12*u2 ≤ 21*E := by
  have v := costGap _ _ _ _ _ _ _ _ h j
  omega

-- A deterministic recurrent model whose only varying timing input
-- besides the state is an independent choice of clock in the band.
structure Machine (α : Type) where
  step : α → α
  cost : α → Int

variable {α : Type}
def distinct (a b c : α) := a ≠ b ∧ a ≠ c ∧ b ≠ c

theorem three (m : Machine α) (s : α)
    {l0 u0 l1 u1 l2 u2 E A : Int} (a : 0 ≤ A)
    (h0 : band l0 u0 E A (m.cost s))
    (h1 : band l1 u1 E A (m.cost (m.step s)))
    (h2 : band l2 u2 E A (m.cost (m.step (m.step s))))
    (g0 : 21*E < 9*l0 - 12*u2)
    (g1 : 21*E < 9*l1 - 12*u2) :
    distinct s (m.step s) (m.step (m.step s)) := by
  have n : m.step s ≠ m.step (m.step s) := by
    intro e
    have y := h1
    rw [e] at y
    exact (Int.not_le.mpr g1) (impossible _ _ _ _ _ _ _ a y h2)
  refine ⟨fun eq => n (congrArg m.step eq),?_,n⟩
  intro eq
  rw [eq] at h0
  exact (Int.not_le.mpr g0) (impossible _ _ _ _ _ _ _ a h0 h2)

theorem twoTooFew (a b c : Bool) : ¬ distinct a b c := by
  cases a <;> cases b <;> cases c <;> simp [distinct]

#print axioms atClock
#print axioms three
#print axioms twoTooFew
end LaunchState

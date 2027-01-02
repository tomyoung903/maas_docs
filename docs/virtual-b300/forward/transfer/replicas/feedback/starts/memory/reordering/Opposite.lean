import Std
/-! Two one-sided impossibility tests under deliberately favorable clocks
and service rates. The inputs describe measured intervals, not guarantees. -/
namespace Opposite

structure SumCase where
  rows : Nat
  cold : Nat
  least : Nat
  paired : Nat

-- A common overhead cancels. The cast is to signed nanoseconds.
-- Use the most favorable (upward) rounding for the cold prediction.
def roof (s : SumCase) : Nat := (s.cold*1000+1799)/1800 + 64
def tooSmall (s : SumCase) : Bool :=
  decide (roof s + 477 ≤ s.least ∧ s.least ≤ s.paired)

theorem evenFree {s : SumCase} (bad : tooSmall s = true)
    {cold warm delay a b speed : Nat}
    (slow : 1800 ≤ speed)
    (ceil : cold ≤ (s.cold*1000+speed-1)/speed)
    (first : a ≤ cold + delay + 32)
    (last : warm + delay ≤ b + 32) :
    a + 477 ≤ b + s.least ∧ a + 477 ≤ b + s.paired := by
  have pos : 0 < speed := by omega
  have upper : cold ≤ (s.cold*1000+1799)/1800 := by
    by_cases z : cold = 0
    · omega
    have h := (Nat.le_div_iff_mul_le pos).mp ceil
    have step := Nat.mul_le_mul_left (cold-1) slow
    rw [Nat.sub_mul,Nat.sub_mul,Nat.one_mul,Nat.one_mul] at step
    have m := Nat.le_mul_of_pos_left speed (by omega : 0 < cold)
    omega
  unfold tooSmall at bad
  have hz := of_decide_eq_true bad
  unfold roof at hz
  omega

structure StoreCase where
  rows : Nat
  requests : Nat
  unique : Nat
  largest : Nat

def deficit (s : StoreCase) := s.requests - 250*(s.largest+32)
def shapeOK (s : StoreCase) :=
  decide (s.requests = 1024*s.rows ∧ s.unique = 128*s.rows)

-- Let billed denote how many 32 B requests traverse this interface
-- in the measured time. Other activity may consume some of the budget.
theorem fewer {s : StoreCase} {billed duration traffic : Nat}
    (time : duration ≤ s.largest+32) (capacity : traffic ≤ 8000*duration)
    (pay : 32*billed ≤ traffic) :
    deficit s ≤ s.requests - billed := by
  unfold deficit
  omega

theorem sharp (s : StoreCase) :
    ∃ billed ≤ s.requests, 32*billed ≤ 8000*(s.largest+32) ∧
      s.requests - billed = deficit s := by
  refine ⟨min s.requests (250*(s.largest+32)),by omega,?_⟩
  unfold deficit
  omega

#print axioms evenFree
#print axioms fewer
#print axioms sharp
end Opposite

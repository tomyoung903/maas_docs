import ClockBox
namespace Mixtures
set_option maxHeartbeats 1300000

structure Data where
  r : Bounds
  f : Clock
  ms : List Three

structure Proof where
  base : Int
  z : Int
  h : Bounds
  w : Combo Three
  shift : Int
  eps : Int

def valid (d : Data) (p : Proof) : Prop :=
  d.r.valid ∧ d.f.fast ≤ d.f.slow ∧ (∀ m ∈ d.ms, nonneg m) ∧
  witness (price d.r d.f) sign d.ms (multiplier p.h) p.base p.z ∧
  feasible (price d.r d.f) sign d.ms (multiplier p.h) p.w p.shift p.eps ∧
  p.z * sumW p.w = p.eps * p.base

instance (d : Data) (p : Proof) : Decidable (valid d p) := by
  unfold valid Bounds.valid witness feasible nonneg positive
  infer_instance

def best (d : Data) (base z : Int) : Prop :=
  0 < base ∧
  (∃ w c e, schedule d.r d.f d.ms w c e ∧ z * sumW w = e * base) ∧
  ∀ w c e, schedule d.r d.f d.ms w c e → z * sumW w ≤ e * base

theorem complete {d : Data} {p : Proof} (v : valid d p) : best d p.base p.z := by
  obtain ⟨good,rate,positive,dual,primal,hits⟩ := v
  refine ⟨dual.2.1,⟨p.w,p.shift,p.eps,?_,hits⟩,?_⟩
  · exact (clockAgreement p.h good rate positive).mp primal
  · intro w c e ok
    exact lower dual ((clockAgreement p.h good rate positive).mpr ok)

def possible (d : Data) (t : Int) : Prop :=
  ∃ w c e, schedule d.r d.f d.ms w c e ∧ e ≤ t * sumW w

theorem criterion {d : Data} {base z : Int} (h : best d base z) (t : Int) :
    possible d t ↔ z ≤ t * base := by
  obtain ⟨pos,⟨w₀,c₀,e₀,q,s⟩,u⟩ := h
  constructor
  · rintro ⟨w,c,e,k,f⟩
    have a := Int.le_trans (u _ _ _ k) (Int.mul_le_mul_of_nonneg_right f (Int.le_of_lt pos))
    rw [Int.mul_right_comm] at a
    exact Int.le_of_mul_le_mul_right a k.2.1
  · intro x
    have r := Int.mul_le_mul_of_nonneg_right x (Int.le_of_lt q.2.1)
    rw [s,Int.mul_right_comm t] at r
    exact ⟨w₀,c₀,e₀,q,Int.le_of_mul_le_mul_right r pos⟩

theorem tolerance32 {d : Data} {p : Proof} (h : valid d p) :
    possible d (32*18288) ↔ p.z ≤ 585216 * p.base :=
  criterion (complete h) _
#print axioms tolerance32
#print axioms complete
end Mixtures

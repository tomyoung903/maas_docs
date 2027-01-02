import FullTransfers
/-! Grant independent time conversion to both endpoints of every run, keeping
the number of charged ticks fixed. This is deliberately optimistic. -/
namespace WarmBounds.Rates
theorem fits {x y z : Nat} (p : 0 < y) : up x y ≤ z ↔ x ≤ z*y := by
  rw [← Nat.lt_succ_iff,up,Nat.div_lt_iff_lt_mul p,Nat.succ_mul]
  omega

theorem mono {a b k l : Nat} (ab : a ≤ b) (pk : 0 < k) (kl : k ≤ l) :
    up a l ≤ up b k := by
  have q := (fits (x := b) (z := up b k) pk).mp (Nat.le_refl _)
  exact (fits (Nat.lt_of_lt_of_le pk kl)).mpr (Nat.le_trans ab (Nat.le_trans q (Nat.mul_le_mul_left _ kl)))

def duration (cycles speed : Nat) : Int := up (1000*cycles) speed

def edge (useWarm : Bool) (r : Case) :=
  duration r.cold 1800 -
    if useWarm then duration (minimum r.cuts) 2400 else 0

def Allows (useWarm : Bool) (r : Case) (x : Int) :=
  ∃ t f g, 1800 ≤ f ∧ 0 < g ∧ (useWarm = true → g ≤ 2400 ∧ Timed r.cuts t) ∧
    x = duration r.cold f - duration t g

theorem bound {b : Bool} {r : Case} {x : Int} (ok : Allows b r x) : x ≤ edge b r := by
  obtain ⟨t,f,g,fast,positive,pre,rfl⟩ := ok
  have c := mono (Nat.le_refl (1000*r.cold)) (by decide : 0 < 1800) fast
  cases b with
  | false => simp only [edge, duration, Bool.false_eq_true, ↓reduceIte]; omega
  | true =>
    obtain ⟨q,timed⟩ := pre rfl
    have h := mono (Nat.mul_le_mul_left 1000 (aggregate timed)) positive q
    simp only [edge,duration, ↓reduceIte]
    omega

def budgetAt (b : Bool) (r : Case) :=
  score r (edge b r) (r.mid - edge b r).toNat

theorem lower {b : Bool} {r : Case} {x : Int} (ok : Allows b r x) :
    Lower (budgetAt b r) (score r x (r.mid-x).natAbs) := by
  have := bound ok
  simp only [Lower,budgetAt,score,flag,Bool.and_eq_true,decide_eq_true_eq]
  refine ⟨trivial,trivial,?_,?_,?_,?_,?_,?_,?_⟩ <;> (repeat' first | split) <;> omega

def total (b : Bool) : List Case → Report
  | [] => zero
  | r::rs => add (budgetAt b r) (total b rs)

inductive Tested (b : Bool) : List Case → Report → Prop where
  | nil : Tested b [] zero
  | cons {r : Case} {x : Int} {rs : List Case} {z : Report}
      (ok : Allows b r x) (tail : Tested b rs z) :
      Tested b (r::rs) (add (score r x (r.mid-x).natAbs) z)

theorem universal {b : Bool} {rs : List Case} {z : Report} (ok : Tested b rs z) :
    Lower (total b rs) z := by
  induction ok with
  | nil => simp [Lower,total]
  | cons ok _ ih => exact lowerAdd (lower ok) ih

set_option maxRecDepth 16000
set_option maxHeartbeats 50000000
open FullTransfers

theorem combined {z : Report} (p : Tested true data z) :
    Lower ⟨396,90,3,59,55,66,57,92,93068⟩ z := by
  have a : total true data = ⟨396,90,3,59,55,66,57,92,93068⟩ := by decide +kernel
  rw [← a]
  exact universal p

theorem free {z : Report} (p : Tested false data z) :
    Lower ⟨396,90,0,12,12,12,12,14,32516⟩ z := by
  have a : total false data = ⟨396,90,0,12,12,12,12,14,32516⟩ := by decide +kernel
  rw [← a]
  exact universal p

#print axioms bound
#print axioms combined
#print axioms free
end WarmBounds.Rates

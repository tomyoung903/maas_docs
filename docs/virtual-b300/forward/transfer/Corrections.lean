/-! A deliberately generous relaxation of eight timing rules.
For each row the chosen simulated duration may range between
the two extreme clocks. Measured time may range between the
given limits. Allow any signed bias per operator, any signed bias
per size, and optionally one arbitrary common nonnegative multiplier
on all simulated durations. All numbers are rational after clearing
denominators. The variables are witnesses, never forecasts. -/
namespace Corrections

structure Row where
  ident : Nat
  op : Nat
  size : Nat
  low : Int
  high : Int
  fast : Int
  slow : Int
  deriving DecidableEq

abbrev Data := List Row

/-- Closed intervals intersect iff the model lower endpoint does
not exceed the allowed upper endpoint and conversely. Operator
potential minus size potential gives a sum of signed offsets. -/
def covers (x : Nat → Int) (s e d : Int) (r : Row) :=
  (d-e)*r.low ≤ x r.op - x r.size + s*r.slow ∧
  x r.op - x r.size + s*r.fast ≤ (d+e)*r.high

def possible (rows : Data) (free : Bool) (e d : Int) :=
  ∃ (x : Nat → Int) (s : Int), 0 ≤ s ∧ (free = false → s=d) ∧
    ∀ r ∈ rows, covers x s e d r

def admits (rows : Data) (free : Bool) (e d : Int) :=
  ∃ k : Int, 0 < k ∧ possible rows free (k*e) (k*d)

def valid (r : Row) := 0 < r.low ∧ r.low ≤ r.high ∧ 0 ≤ r.fast ∧ r.fast ≤ r.slow
instance (r : Row) : Decidable (valid r) := by unfold valid;infer_instance
instance (x : Nat → Int) (s e d : Int) (r : Row) : Decidable (covers x s e d r) := by
  unfold covers;infer_instance

def check (tab : Data) (free : Bool) (v : List Int) (s e d : Int) :=
  decide (0 ≤ s ∧ (free = false → s=d)) &&
  tab.all (fun r => decide (valid r ∧ covers (fun j => v[j]?.getD 0) s e d r))

theorem produce {tab : Data} {free : Bool} {v : List Int} {s e d : Int}
    (ok : check tab free v s e d = true) :
    possible tab free e d ∧ ∀ r ∈ tab, valid r := by
  simp only [check,Bool.and_eq_true,List.all_eq_true,decide_eq_true_eq] at ok
  exact ⟨⟨_,s,ok.1.1,ok.1.2,fun r h => (ok.2 r h).2⟩,fun r h => (ok.2 r h).1⟩

theorem scaleUp {tab : Data} {free : Bool} {E D e d : Int}
    (den : 0 < D) (point : possible tab free E D)
    (ranges : ∀ r ∈ tab, valid r)
    (now : 0 < d) (budget : E*d ≤ D*e) :
    admits tab free e d := by
  obtain ⟨x,s,b,fix,all⟩ := point
  refine ⟨D,den,fun i => d*x i,d*s,Int.mul_nonneg (by omega) b,?_,fun r h => ?_⟩
  · intro f;rw [fix f,Int.mul_comm]
  have dim := ranges r h
  have lo := dim.1
  have hi := dim.2.1
  have left : (D*d-D*e) ≤ d*(D-E) := by
    rw [Int.mul_sub,Int.mul_comm d D,Int.mul_comm d E];omega
  have right : d*(D+E) ≤ D*d+D*e := by
    rw [Int.mul_add,Int.mul_comm d D,Int.mul_comm d E];omega
  have L := Int.mul_le_mul_of_nonneg_left (all r h).1 (Int.le_of_lt now)
  have R := Int.mul_le_mul_of_nonneg_left (all r h).2 (Int.le_of_lt now)
  constructor
  · apply Int.le_trans (Int.mul_le_mul_of_nonneg_right left (by omega : 0 ≤ r.low))
    rw [Int.mul_add d,Int.mul_sub d,← Int.mul_assoc d s,← Int.mul_assoc d (D-E)] at L
    exact L
  · apply Int.le_trans _ (Int.mul_le_mul_of_nonneg_right right (by omega : 0 ≤ r.high))
    rw [Int.mul_add d,Int.mul_sub d,← Int.mul_assoc d s,← Int.mul_assoc d (D+E)] at R
    exact R

theorem rational {tab : Data} {free : Bool} {p q : Int}
    (lower : ∀ e d, possible tab free e d → p*d ≤ q*e)
    {e d : Int} (fit : admits tab free e d) : p*d ≤ q*e := by
  obtain ⟨k,pos,fit⟩ := fit
  have h := lower _ _ fit
  rw [← Int.mul_assoc p k,Int.mul_comm p k,Int.mul_assoc,
      ← Int.mul_assoc q k,Int.mul_comm q k,Int.mul_assoc] at h
  exact Int.le_of_mul_le_mul_left h pos

#print axioms produce
#print axioms scaleUp
#print axioms rational
end Corrections

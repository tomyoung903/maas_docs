import PartialCut

/-!
The numeric checks aggregate repeated device intervals by their largest
duration and retain all individual values. A positive rejection applies to
every member of the group, including its slowest recorded run.
-/
namespace StoreEvidence
open PartialCut

structure Sample where
  batch : Nat
  length : Nat
  board : Nat
  condition : Nat
  values : List Nat
  top : Nat
  deriving Repr

def valid (s : Sample) :=
  0 < s.batch && s.batch ≤ 74 && s.batch%2 == 0 &&
  0 < s.length && s.length ≤ 8192 && s.board ≤ 2 &&
  (s.values.length == 21 || s.values.length == 31 || s.values.length == 24) &&
  s.values.contains s.top && s.values.all (fun x => 0 < x && x ≤ s.top)

def low (s : Sample) (duration rate bytes : Nat) : Bool :=
  decide (duration*rate < s.batch*32768*bytes*1000)

def invalid (s : Sample) (slack rate bytes : Nat) := low s (s.top+slack) rate bytes

def countRejected (ss : List Sample) (slack rate bytes : Nat) : Nat :=
  (ss.filter (fun s => invalid s slack rate bytes)).length

def runs (ss : List Sample) : Nat :=
  ss.foldl (fun n s => n + s.values.length) 0

def rejectedRuns (ss : List Sample) (slack rate bytes : Nat) : Nat :=
  ss.foldl (fun n s => n + (s.values.filter fun t => low s (t+slack) rate bytes).length) 0

theorem largest {s : Sample} (h : valid s = true) {x : Nat}
    (m : x ∈ s.values) : x ≤ s.top := by
  have bound := (Bool.and_eq_true_iff.mp h).2
  have good := List.all_eq_true.mp bound x m
  simpa using (Bool.and_eq_true_iff.mp good).2

theorem paid_limit {s : Sample} {es : List Event} {duration rate slack : Nat}
    (h : valid s = true) (m : duration ∈ s.values)
    (band : Fits 1 rate 0 (duration + slack) es)
    {pairs : Nat} (pay : 64*pairs ≤ mass 0 es) :
    pairs ≤ (s.top+slack)*rate/64000 := by
  apply Nat.le_trans (paid_pairs band pay)
  exact Nat.div_le_div_right (Nat.mul_le_mul_right rate (Nat.add_le_add_right (largest h m) _))

theorem conflict {s : Sample} {es : List Event} {rate bytes slack : Nat}
    (h : valid s = true) (obs : invalid s slack rate bytes = true)
    (amount : s.batch*32768 ≤ count 0 es)
    (pay : ∀ e ∈ es, e.earliest ≤ e.actual ∧ bytes ≤ e.paid)
    (t : Nat) (inGroup : t ∈ s.values) : ¬ Fits 1 rate 0 (t+slack) es := by
  apply exclusion pay amount (largest h inGroup)
  simpa [invalid,low,needed] using obs

theorem reject_all {ss : List Sample} (h : ss.all valid = true)
    {r b slack : Nat} {s : Sample} (inTable : s ∈ ss)
    (fails : invalid s slack r b = true) {es : List Event}
    (amount : s.batch*32768 ≤ count 0 es)
    (pay : ∀ e ∈ es, e.earliest ≤ e.actual ∧ b ≤ e.paid) :
    ∀ t ∈ s.values, ¬ Fits 1 r 0 (t+slack) es :=
  conflict (List.all_eq_true.mp h _ inTable) fails amount pay

#print axioms reject_all
#print axioms paid_limit
end StoreEvidence

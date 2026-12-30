import Std

/-! Dispatches are numbered in a proposed admission order. Each dispatch
must happen no earlier than the latest last mark of a resource it reuses,
plus a nonnegative delay L. It must occur no later than the first start
mark of its new cluster. If it passes over a lower-numbered pair, that
pair's previous release must still be postponable to this decision. Its
latest allowed release is its last mark plus L + spread. Equal timestamps
admit ordering within the tick. These are necessary and sufficient
conditions for the windows defined here. No timestamps enter a predictor.
-/
namespace Availability
structure Row where
  needed : Nat
  start : Nat
  skip : Nat
  deriving Repr

def feasible (base spread : Nat) : Nat → List Row → Prop
  | _, [] => True
  | prev, r::rs => ∃ d, prev ≤ d ∧ r.needed+base ≤ d ∧ d ≤ r.start ∧
      d ≤ r.skip+base+spread ∧ feasible base spread d rs

def inTime (base : Nat) : Nat → List Row → Bool
  | _, [] => true
  | prev, r::rs =>
    let e := max prev r.needed
    decide (e+base ≤ r.start) && inTime base e rs

def slack : Nat → List Row → Nat
  | _, [] => 0
  | prev, r::rs =>
    let e := max prev r.needed
    max (e-r.skip) (slack e rs)

theorem earlier {base spread a b : Nat} (le : a ≤ b) (rs : List Row)
    (later : feasible base spread b rs) : feasible base spread a rs := by
  cases rs with
  | nil => trivial
  | cons r rst =>
    simp only [feasible] at later ⊢
    rcases later with ⟨d,after,rest⟩
    exact ⟨d,Nat.le_trans le after,rest⟩

theorem exact_window (base spread prev : Nat) (rs : List Row) :
    feasible base spread (prev+base) rs ↔
    inTime base prev rs = true ∧ slack prev rs ≤ spread := by
  induction rs generalizing prev with
  | nil => simp [feasible,inTime,slack]
  | cons r rs ih =>
    simp only [feasible,inTime,slack,Bool.and_eq_true,decide_eq_true_eq]
    let e := max prev r.needed
    constructor
    · rintro ⟨d,h0,h1,h2,h3,ht⟩
      have early : e+base ≤ d := by unfold e; omega
      have rem := (ih e).mp (earlier early rs ht)
      unfold e at rem
      exact ⟨⟨Nat.le_trans early h2,rem.1⟩,by omega⟩
    · rintro ⟨⟨early,rem⟩,limit⟩
      refine ⟨e+base,by unfold e; omega,by unfold e; omega,early,by unfold e; omega,?_⟩
      apply (ih e).mpr
      exact ⟨rem,by unfold e; omega⟩

def margin (prev : Nat) : List Row → Option Nat
  | [] => none
  | r::rs =>
    let e := max prev r.needed
    let now := r.start-e
    match margin e rs with
    | none => some now
    | some x => some (min now x)

theorem time_limit {rs : List Row} {prev : Nat}
    (ok : inTime 0 prev rs = true) (base : Nat) :
    inTime base prev rs = true ↔ ∀ t, margin prev rs = some t → base ≤ t := by
  induction rs generalizing prev with
  | nil => simp [inTime, margin]
  | cons r rs ih =>
    simp only [inTime, Bool.and_eq_true,decide_eq_true_eq,margin] at ok ⊢
    rw [ih ok.2]
    cases h : margin (max prev r.needed) rs with
    | none => simp; omega
    | some u => simp; omega

theorem rectangle {rs : List Row} {m : Nat}
    (ok : inTime 0 0 rs = true) (edge : margin 0 rs = some m)
    (base spread : Nat) :
    feasible base spread base rs ↔ base ≤ m ∧ slack 0 rs ≤ spread := by
  have h := exact_window base spread 0 rs
  rw [Nat.zero_add,time_limit ok,edge] at h
  simpa using h

-- Lower bound in the presence of a common endpoint error budget.
theorem robust {reportedA reportedB realA realB err spread : Nat}
    (left : reportedA ≤ realA + err)
    (right : realB ≤ reportedB + err)
    (feasiblePair : realA ≤ realB + spread) :
    reportedA - reportedB ≤ spread + 2*err := by omega

#print axioms exact_window
#print axioms rectangle
#print axioms robust
end Availability

import AllSmall
import FirstReads

/-!
Exact reachable ticks for each verified record in the small-grid
model. Every static first-wave reservation is checked for priority,
reproduced by the local interpreter, and serviced before the relevant
read response. Per-request integer delays range from 294 to 434.
-/
namespace SmallGrid
open Warp Bus
set_option maxHeartbeats 1800000

structure Invocation (r : Record) (n : Nat) where
  block : Blocks
  reads : Phase
  secondReads : Phase
  stores : List Nat
  starts : ∀ i, i < n → validBlock r (block i)
  first : aligned reads (scheduleA r n)
  extra : aligned secondReads (scheduleB r n block)
  order : orderedStores n block stores

def Invocation.beforeStores {r : Record} {n : Nat} (w : Invocation r n) :=
  visit (visit initial w.reads) w.secondReads

def Invocation.clock {r : Record} {n : Nat} (w : Invocation r n) :=
  elapsed n w.block w.beforeStores w.stores

theorem clearedReads {r : Record} {n : Nat} (p : r ∈ book) (h : ticksOK n)
    (w : Invocation r n) :
    met initial w.reads ∧ met (visit initial w.reads) w.secondReads ∧
    mark w.beforeStores ≤ r.start*D+L :=
  loaded (archived r p) h w.starts w.first w.extra

theorem exactInterval {r : Record} {n : Nat} (p : r ∈ book) (h : ticksOK n)
    (w : Invocation r n) :
    r.start+shortClock r.shape n ≤ w.clock ∧ w.clock ≤ r.stop+shortClock r.shape n :=
  envelope h w.order w.starts (clearedReads p h w).2.2

def timeline (xs : List Nat) := xs.mergeSort (fun a b => decide (a ≤ b))

theorem sequence (xs : List Nat) : (timeline xs).Pairwise (· ≤ ·) := by
  have h := List.pairwise_mergeSort (le:=fun a b : Nat => decide (a ≤ b))
    (fun _ _ _ i j => decide_eq_true (Nat.le_trans (of_decide_eq_true i)
      (of_decide_eq_true j))) (by
        intro a b
        simp only [Bool.or_eq_true,decide_eq_true_eq]
        omega) xs
  exact h.imp (fun i => of_decide_eq_true i)

def placed (xs : List Nat) (b : Bool) := (timeline xs).map (fun t => (t,b))

theorem shapeOK (xs : List Nat) (b : Bool) : aligned (placed xs b) xs := by
  constructor
  · simp [placed,List.map_map,Function.comp_def,timeline,List.mergeSort_perm]
  · simp [placed,List.pairwise_map,sequence]

def realize {r : Record} (n : Nat) (x : Four State) (b : Bool)
    (w : validBlock r x) : Invocation r n :=
  { block := fun _ => x
    reads := placed (scheduleA r n) b
    secondReads := placed (scheduleB r n (fun _ => x)) b
    stores := timeline (bag (issueTimes (fun _ => x)) n)
    starts := fun _ _ => w
    first := shapeOK _ _
    extra := shapeOK _ _
    order := ⟨List.mergeSort_perm _ _,sequence _⟩ }

theorem attained {r : Record} {n s : Nat} (p : r ∈ book) (h : ticksOK n)
    (lo : r.start ≤ s) {x : Four State} (w : validBlock r x)
    (k : Endpoint r x s) (b : Bool) :
    (realize n x b w).clock = s+shortClock r.shape n := by
  have e := (clearedReads p h (realize n x b w)).2.2
  have z := Nat.add_le_add_right (Nat.mul_le_mul_right D lo) L
  exact exactEnd h (realize n x b w).order (fun _ _ => k) (Nat.le_trans e z)

theorem reachable {r : Record} {n : Nat} (p : r ∈ book) (h : ticksOK n)
    (T : Nat) :
    (∃ w : Invocation r n, w.clock = T) ↔
      r.start+shortClock r.shape n ≤ T ∧ T ≤ r.stop+shortClock r.shape n := by
  constructor
  · rintro ⟨w,rfl⟩
    exact exactInterval p h w
  · rintro ⟨a,b⟩
    let s := T-shortClock r.shape n
    have lo : r.start ≤ s := by unfold s;omega
    have hi : s ≤ r.stop := by unfold s;omega
    have eq : s+shortClock r.shape n = T := by unfold s;omega
    rcases (tests (archived r p)).2 with c|c
    · obtain ⟨x,u,y⟩ := allDirectTimes c lo hi
      have w : validBlock r x := Or.inl ⟨c,u⟩
      exact ⟨_,(attained p h lo w y false).trans eq⟩
    · obtain ⟨v,x,u,y⟩ := allDeferredTimes c lo hi
      have w : validBlock r x := Or.inr ⟨c,v,u⟩
      exact ⟨_,(attained p h lo w y true).trans eq⟩

theorem width {r : Record} (p : r ∈ book) :
    r.stop = r.start+140 ∨ r.stop = r.start+280 ∨ r.stop = r.start+271 := by
  rcases (tests (archived r p)).2 with h|h
  · simp only [directly,Bool.and_eq_true,decide_eq_true_eq] at h
    exact Or.inl h.1.1.2
  · simp only [verified,deferred,Bool.and_eq_true,decide_eq_true_eq] at h
    exact Or.inr h.1.1.1.2.2.2

#print axioms clearedReads
#print axioms exactInterval
#print axioms reachable
#print axioms width
end SmallGrid

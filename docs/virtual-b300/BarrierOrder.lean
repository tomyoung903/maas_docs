import Std

/-!
A finite program for one already admitted block, projected onto its
full-block barriers. Each warp issues one symbol from its own fixed
path. 'true' is arrival at an all-warp barrier. A waiting warp cannot
issue its next instruction. Once all warps arrive, the release event
is enabled. All other instructions can eventually issue when selected.
There is no fairness premise between ready warps. The result concerns
steps and does not put a deadline on a physical clock.
-/
namespace BarrierOrder
structure Warp where
  waiting : Bool
  todo : List Bool
  deriving Repr, DecidableEq

abbrev Block := List Warp
def owed (w : Warp) := w.todo.count true + w.waiting.toNat
def uniform (s : Block) : Prop := ∃ n, ∀ w ∈ s, owed w = n
def complete (s : Block) : Prop := ∀ w ∈ s, w.waiting = false ∧ w.todo = []
def wake (w : Warp) : Warp := ⟨false, w.todo⟩
def instructions (s : Block) := (s.map fun w => w.todo.length).sum
def rounds : Block → Nat
  | [] => 0
  | w::_ => owed w
def steps (s : Block) := instructions s + rounds s

inductive Move : Block → Block → Prop
 | issue (l r : Block) (op : Bool) (xs : List Bool) :
    Move (l ++ ⟨false,op::xs⟩::r) (l ++ ⟨op,xs⟩::r)
 | release (s : Block) (ne : s ≠ []) (all : ∀ w ∈ s, w.waiting = true) :
    Move s (s.map wake)

def stops (s : Block) := ∀ t, ¬ Move s t

theorem issue_owed (op : Bool) (xs : List Bool) :
    owed ⟨false,op::xs⟩ = owed ⟨op,xs⟩ := by
  cases op <;> simp [owed]

theorem wake_owed (w : Warp) (h : w.waiting = true) :
    owed w = owed (wake w) + 1 := by simp [owed,wake,h]

theorem preserved {s t : Block} (h : Move s t) : uniform s ↔ uniform t := by
  cases h with
  | issue l r op xs =>
    simp only [uniform,List.forall_mem_append,List.forall_mem_cons,issue_owed]
  | release s ne all =>
    constructor
    · rintro ⟨n,eq⟩
      refine ⟨n-1,?_⟩
      intro u hu
      obtain ⟨w,hw,rfl⟩ := List.mem_map.mp hu
      have := wake_owed w (all w hw)
      have := eq w hw
      omega
    · rintro ⟨n,eq⟩
      refine ⟨n+1,?_⟩
      intro w hw
      rw [wake_owed w (all w hw),eq _ (List.mem_map.mpr ⟨w,hw,rfl⟩)]

theorem progress {s t : Block} (h : Move s t) : steps s = steps t + 1 := by
  cases h with
  | issue l r op xs =>
    have h : rounds (l ++ ⟨false,op::xs⟩::r) = rounds (l ++ ⟨op,xs⟩::r) := by
      cases l with
      | nil => exact issue_owed _ _
      | cons => rfl
    unfold steps instructions
    rw [h]
    simp only [List.map_append,List.sum_append,List.map_cons,List.sum_cons,List.length_cons]
    omega
  | release s ne all =>
    have eq : instructions (s.map wake) = instructions s := by
      simp [instructions,Function.comp_def,wake]
    have dec : rounds s = rounds (s.map wake) + 1 := by
      cases s with
      | nil => contradiction
      | cons g gs => exact wake_owed _ (all g List.mem_cons_self)
    unfold steps
    rw [eq,dec]; omega

theorem finish {s : Block} (h : complete s) : steps s = 0 ∧ uniform s := by
  have z : ∀ w ∈ s, owed w = 0 := by
    intro w hw
    simp [owed,(h w hw).1,(h w hw).2]
  have i : instructions s = 0 := by
    clear z
    induction s with
    | nil => rfl
    | cons w t ih =>
      change w.todo.length + instructions t = 0
      rw [(h w List.mem_cons_self).2,ih (fun u hu => h u (List.mem_cons_of_mem _ hu))]
      rfl
  have r : rounds s = 0 := by
    cases s with
    | nil => rfl
    | cons w t => exact z w List.mem_cons_self
  exact ⟨by simp [steps,i,r],0,z⟩

theorem stationary {s : Block} (endState : stops s) : uniform s ↔ complete s := by
  have halted : ∀ w ∈ s, w.waiting = false → w.todo = [] := by
    rintro ⟨wait,body⟩ member clear
    obtain ⟨l,r,rfl⟩ := List.append_of_mem member
    cases wait with
    | true => contradiction
    | false =>
      cases body with
      | nil => rfl
      | cons op xs => exact False.elim (endState _ (.issue l r op xs))
  constructor
  · rintro ⟨n,same⟩
    intro w hw
    have nz : s ≠ [] := List.ne_nil_of_mem hw
    have no : ¬ ∀ u ∈ s, u.waiting = true :=
      fun yes => endState _ (.release s nz yes)
    have zero : n = 0 := by
      by_cases a : n = 0
      · exact a
      refine False.elim (no ?_)
      intro u hu
      cases e : u.waiting with
      | true => rfl
      | false =>
        have t := same u hu
        simp [owed,halted u hu e,e] at t
        exact False.elim (a t.symm)
    have off : w.waiting = false := by
      have t := same w hw
      rw [zero] at t
      cases e : w.waiting with
      | false => rfl
      | true => simp [owed,e] at t
    exact ⟨off,halted w hw off⟩
  · exact fun h => (finish h).2

inductive Run : Block → Nat → Block → Prop
  | zero (s : Block) : Run s 0 s
  | more {a b c : Block} {k : Nat} (head : Move a b) (tail : Run b k c) : Run a (k+1) c

theorem accounting {s t : Block} {k : Nat} (h : Run s k t) :
    steps s = steps t + k ∧ (uniform s ↔ uniform t) := by
  induction h with
  | zero => simp
  | more head _ ih =>
    have := progress head
    exact ⟨by omega,(preserved head).trans ih.2⟩

theorem maximal (s : Block) : ∃ k t, Run s k t ∧ stops t := by
  by_cases endState : stops s
  · exact ⟨_,_,.zero s,endState⟩
  unfold stops at endState
  have go : ∃ t, Move s t := by
    apply Classical.byContradiction
    intro h
    exact endState (fun t m => h ⟨t,m⟩)
  obtain ⟨t,m⟩ := go
  have dec := progress m
  obtain ⟨k,u,r,last⟩ := maximal t
  exact ⟨k+1,u,.more m r,last⟩
termination_by steps s
decreasing_by omega

theorem exact_criterion {s t : Block} {k : Nat} (path : Run s k t) (endState : stops t) :
    uniform s ↔ complete t ∧ k = steps s := by
  have q := accounting path
  constructor
  · intro a
    have ready := (stationary endState).mp (q.2.mp a)
    exact ⟨ready,by have := (finish ready).1; omega⟩
  · exact fun ok => q.2.mpr (finish ok.1).2

#print axioms maximal
#print axioms exact_criterion
end BarrierOrder

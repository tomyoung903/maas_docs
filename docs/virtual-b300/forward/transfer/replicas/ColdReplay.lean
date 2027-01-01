import Warm
namespace StackLaw
namespace Copies
set_option maxHeartbeats 2000000
set_option maxRecDepth 12000

theorem join (a b s : Stack) : pass (a ++ b) s = pass b (pass a s) := by
  simp [pass]

def misses (c : Nat) (s tr : Stack) :=
  ∀ (a b : Stack) (k : Nat), tr = a ++ k :: b → k ∉ (pass a s).take c

theorem empty {c : Nat} {tr : Stack} (h : tr.Nodup) : misses c [] tr := by
  intro a b k split seen
  subst tr
  have m := (members a [] k).mp (List.mem_of_mem_take seen)
  have q := List.nodup_append.mp h
  have prev := m.resolve_right List.not_mem_nil
  exact q.2.2 k prev k (by simp) rfl

theorem afterOne {c : Nat} {tr : Stack} (s : Stack)
    (h : tr.Nodup) (over : c < tr.length) : misses c (pass tr s) tr := by
  intro a b k eq
  subst tr
  have q := List.nodup_append.mp h
  have t := List.nodup_cons.mp q.2.1
  have away : k ∉ b ++ a := by
    intro m
    rcases List.mem_append.mp m with u|u
    · exact t.1 u
    · exact q.2.2 _ u _ (by simp) rfl
  have disjoint : (b ++ a).Nodup := by
    apply List.nodup_append.mpr
    exact ⟨t.2,q.1,fun x hx y hy => Ne.symm (q.2.2 _ hy _ (List.mem_cons_of_mem k hx))⟩
  have len : c ≤ (pass (b++a) []).length := by
    have sub : b ++ a ⊆ pass (b++a) [] := fun u h => (members _ _ u).mpr (Or.inl h)
    have le := disjoint.length_le_of_subset sub
    simp only [List.length_append,List.length_cons] at over le
    omega
  rw [join a (k::b)]
  change k ∉ (pass a (pass b (touch (pass a s) k))).take c
  rw [←join, decompose (b++a), List.take_append_of_le_length len]
  intro m
  exact away (((members _ _ k).mp (List.mem_of_mem_take m)).resolve_right List.not_mem_nil)

variable {ι α : Type}
open Tree

def coldWord [DecidableEq ι] (j : ι) : Tree ι α → Stack
  | done _ => []
  | ask i k _ m => if j = i then k :: coldWord j m else coldWord j m

def coldResult : Tree ι α → α
  | done v => v
  | ask _ _ _ m => coldResult m

def trace [DecidableEq ι] (p : Tree ι α) : Ranks ι := fun i => coldWord i p

theorem follow [DecidableEq ι] (cap : ι → Nat) (s : Ranks ι) (p : Tree ι α)
    (h : ∀ i, misses (cap i) (s i) (coldWord i p)) :
    walk cap s p = (coldResult p, update (trace p) s) := by
  induction p generalizing s with
  | done x => rfl
  | ask i k hit miss _ ih =>
    have hk : k ∉ (s i).take (cap i) :=
      h i [] (coldWord i miss) k (by simp [coldWord])
    rw [walk,ite_eq_right hk,coldResult,ih]
    · congr 1
      funext j
      by_cases same : j = i
      · subst j; simp [trace,update,request,coldWord,pass]
      · simp [trace,update,request,coldWord,same]
    · intro j a b u eq
      by_cases same : j = i
      · subst j
        have left := h i (k::a) b u (by simp [coldWord,eq])
        simpa [request,pass] using left
      · simp only [request,ite_eq_right same]
        exact h j a b u (by simp [coldWord,same,eq])


def blank (ι : Type) : Ranks ι := fun _ => []

def after [DecidableEq ι] (cap : ι → Nat) (p : Tree ι α) : Nat → Ranks ι
  | 0 => blank ι
  | n+1 => (walk cap (after cap p n) p).2

theorem first [DecidableEq ι] (cap : ι → Nat) (p : Tree ι α)
    (h : ∀ i, (coldWord i p).Nodup) :
    walk cap (blank ι) p = (coldResult p, update (trace p) (blank ι)) :=
  follow cap _ p (fun i => empty (h i))

/-- No scheduling assumptions apart from determinism and the declared
persistent state. All decisions, including the choice of the next address,
may depend on every earlier hit or miss. -/
theorem everyCold [DecidableEq ι] (cap : ι → Nat) (p : Tree ι α)
    (h : ∀ i, (coldWord i p).Nodup)
    (over : ∀ i, cap i < (coldWord i p).length) (n : Nat) :
    walk cap (after cap p n) p = (coldResult p, update (trace p) (blank ι)) := by
  induction n with
  | zero => exact first cap p h
  | succ n ih =>
    rw [after,ih]
    change walk cap (update (trace p) (blank ι)) p = _
    rw [follow cap (update (trace p) (blank ι)) p (fun i => afterOne [] (h i) (over i)), everySet]

#print axioms afterOne
#print axioms everyCold
end Copies
end StackLaw

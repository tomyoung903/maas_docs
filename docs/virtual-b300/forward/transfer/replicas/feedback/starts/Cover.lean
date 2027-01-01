import Driver
open ThreeLaunches
namespace Pairing
set_option maxHeartbeats 2400000

abbrev Matching := List (Int × Int)
def paired (xs ys : List Int) (p : Matching) :=
  (p.map Prod.fst).Perm xs ∧ (p.map Prod.snd).Perm ys

def ok (q : Band) (x y : Int) : Nat := if both q x y then 1 else 0
def count (q : Band) (p : Matching) := (p.map fun z => ok q z.1 z.2).sum
def mark (a : List Int) (x : Int) : Nat := if x ∈ a then 1 else 0
def cost (xs a : List Int) := (xs.map (mark a)).sum
def valid (q : Band) (xs ys a b : List Int) : Bool :=
  xs.all fun x => ys.all fun y => decide (ok q x y ≤ mark a x + mark b y)

theorem sameSum {xs ys : List Nat} (h : xs.Perm ys) : xs.sum = ys.sum := by
  induction h with
  | nil => rfl
  | cons _ _ ih => simp [ih]
  | swap a b xs => simp only [List.sum_cons];omega
  | trans _ _ ha hb => exact ha.trans hb

theorem bound (q : Band) (xs ys a b : List Int) (p : Matching)
    (h : valid q xs ys a b) (g : paired xs ys p) :
    count q p ≤ cost xs a + cost ys b := by
  simp only [valid,List.all_eq_true,decide_eq_true_eq] at h
  have le : ∀ z ∈ p, ok q z.1 z.2 ≤ mark a z.1 + mark b z.2 :=
    fun z hz => h _ (g.1.mem_iff.mp (List.mem_map_of_mem hz))
      _ (g.2.mem_iff.mp (List.mem_map_of_mem hz))
  unfold cost
  rw [← sameSum (g.1.map (mark a)),← sameSum (g.2.map (mark b))]
  clear h g
  induction p with
  | nil => simp [count]
  | cons t p ih =>
    have h := le t (by simp)
    have r := ih (fun z h => le _ (List.mem_cons_of_mem _ h))
    simp only [count,List.map_cons,List.sum_cons] at r ⊢
    omega

def checked (q : Band) (xs ys a b : List Int) (p : Matching) (m : Nat) : Bool :=
  valid q xs ys a b &&
  (ordered (p.map Prod.fst) == ordered xs) &&
  (ordered (p.map Prod.snd) == ordered ys) &&
  (count q p == m) && (cost xs a + cost ys b == m)

theorem fromSort (a b : List Int) (h : ordered a = ordered b) : a.Perm b :=
  (ordered_valid a).1.symm.trans (h.symm ▸ (ordered_valid b).1 : (ordered a).Perm b)

def optimal (q : Band) (xs ys : List Int) (m : Nat) :=
  (∃ p, paired xs ys p ∧ count q p = m) ∧
  (∀ p, paired xs ys p → count q p ≤ m)

theorem exactCount (q : Band) (xs ys a b : List Int) (p : Matching) (m : Nat)
    (h : checked q xs ys a b p m) : optimal q xs ys m := by
  simp only [checked,Bool.and_eq_true,beq_iff_eq] at h
  obtain ⟨⟨⟨⟨hv,hx⟩,hy⟩,hc⟩,hb⟩ := h
  exact ⟨⟨p,⟨fromSort _ _ hx,fromSort _ _ hy⟩,hc⟩,
    fun ps he => Nat.le_trans (bound q xs ys a b ps hv he) (Nat.le_of_eq hb)⟩

#print axioms exactCount
end Pairing

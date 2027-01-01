import Rank

/-!
At fixed capacity, what does the future of a home key require? We
allow arbitrary sequences of intervening references, including new
tags, and observe only presence of the designated key. A necessary
and sufficient statistic is absence, or the SET of newer tags.
-/
namespace StackLaw.Copies.Visibility
open Transition
set_option maxHeartbeats 2600000

def above (k : Nat) : Stack → Stack
  | [] => []
  | x::s => if x = k then [] else x :: above k s

theorem lengthAbove (k : Nat) (s : Stack) :
    (above k s).length = s.idxOf k := by
  induction s with
  | nil => simp [above]
  | cons x s ih =>
    by_cases eq : x = k <;> simp [eq,above,List.idxOf_cons,ih]

theorem outsideKey (k : Nat) (s : Stack) : k ∉ above k s := by
  induction s with
  | nil => simp [above]
  | cons x s ih =>
    by_cases eq : x = k <;> simp [above,eq,ih] <;> grind

theorem good (k : Nat) (s : Stack) (nd : s.Nodup) : (above k s).Nodup := by
  have q : List.Sublist (above k s) s := by
    clear nd
    induction s with
    | nil => simp [above]
    | cons x s ih =>
      by_cases eq : x = k
      · simp [above,eq]
      · rw [above,ite_eq_right eq]
        exact ih.cons_cons x
  exact q.nodup nd

theorem observation (s : Stack) (k c : Nat) :
    k ∈ s.take c ↔ k ∈ s ∧ (above k s).length < c := by
  rw [lengthAbove,indexHit]

theorem filterAbove (k j : Nat) (s : Stack) (ne : j ≠ k) :
    above k (s.filter (· != j)) = (above k s).filter (· != j) := by
  induction s with
  | nil => simp [above]
  | cons x s ih =>
    by_cases e : x = k
    · subst x; simp [above,Ne.symm ne]
    by_cases f : x = j
    · subst x; simp [above,ne,ih]
    · simp [above,e,f,ih]

theorem promote (k j : Nat) (s : Stack) (ne : j ≠ k) :
    above k (touch s j) = touch (above k s) j := by
  simp [above,touch,ne,filterAbove k j s ne]

theorem change (k j : Nat) (s : Stack) (nd : s.Nodup) (ne : j ≠ k) :
    (above k (touch s j)).length =
      (above k s).length + if j ∈ above k s then 0 else 1 := by
  rw [promote k j s ne,touch,List.length_cons,←(good k s nd).erase_eq_filter,List.length_erase]
  split
  · rename_i hit
    have pos := List.length_pos_of_mem hit
    omega
  · omega

theorem noResurrection (c k j : Nat) (s : Stack) (nd : s.Nodup) (ne : j ≠ k)
    (absent : k ∉ s.take c) : k ∉ (touch s j).take c := by
  rw [observation] at *
  intro seen
  have old : k ∈ s := by simpa [touch,Ne.symm ne] using seen.1
  have lt := seen.2
  rw [change k j s nd ne] at lt
  exact absent ⟨old,by omega⟩

def invisibleDiff (c k : Nat) (a b : Stack) :=
  (k ∈ a.take c ↔ k ∈ b.take c) ∧
  (k ∈ a.take c → ∀ j, j ∈ above k a ↔ j ∈ above k b)

def indistinguishable (c k : Nat) (a b : Stack) :=
  ∀ tr, k ∈ (pass tr a).take c ↔ k ∈ (pass tr b).take c

theorem sizeEq (k : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup)
    (key : ∀ j, j ∈ above k a ↔ j ∈ above k b) :
    (above k a).length = (above k b).length :=
  Nat.le_antisymm ((good k a x).length_le_of_subset (fun j h => (key j).mp h))
    ((good k b y).length_le_of_subset (fun j h => (key j).mpr h))

theorem updateLaw (c k j : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup)
    (same : invisibleDiff c k a b) : invisibleDiff c k (touch a j) (touch b j) := by
  by_cases ne : j = k
  · subst j
    simp [invisibleDiff,observation,touch,above]
  by_cases seen : k ∈ a.take c
  · have al := (observation _ _ _).mp seen
    have bl := (observation _ _ _).mp (same.1.mp seen)
    have eq : ∀ z, z ∈ above k (touch a j) ↔ z ∈ above k (touch b j) := by
      intro z
      rw [promote k j a ne,promote k j b ne]
      simp [touch,same.2 seen]
    have sz := sizeEq _ _ _ (unique x j) (unique y j) eq
    exact ⟨by rw [observation,observation,sz]; simp [touch,al.1,bl.1,Ne.symm ne],fun _ => eq⟩
  · have l := noResurrection c k j a x ne seen
    have r := noResurrection c k j b y ne (fun h => seen (same.1.mpr h))
    simp [invisibleDiff,l,r]

theorem sufficient (c k : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup)
    (same : invisibleDiff c k a b) : indistinguishable c k a b := by
  intro tr
  induction tr generalizing a b with
  | nil => exact same.1
  | cons j t ih =>
    exact ih _ _ (unique x j) (unique y j) (updateLaw c k j a b x y same)

theorem fresh (s : Stack) (x : Nat) : ∃ k, x < k ∧ k ∉ s := by
  induction s generalizing x with
  | nil => exact ⟨x+1,by omega,by simp⟩
  | cons j s ih =>
    obtain ⟨k,h,a⟩ := ih (max x j)
    exact ⟨k,by omega,by simp [a,show k ≠ j by omega]⟩

-- When one key is older, at most c minus its current index new
-- references suffice to evict it while preserving the younger copy.
theorem force (c k fuel : Nat) (a b : Stack)
    (x : a.Nodup) (y : b.Nodup)
    (live : k ∈ a.take c)
    (gap : (above k a).length < (above k b).length)
    (room : c ≤ (above k b).length + fuel) :
    ∃ tr : Stack, tr.length ≤ fuel ∧ k ∈ (pass tr a).take c ∧ k ∉ (pass tr b).take c := by
  induction fuel generalizing a b with
  | zero =>
    exact ⟨[],Nat.le_refl _,live,fun hit => by
      have h := ((observation b k c).mp hit).2
      omega⟩
  | succ fuel ih =>
    by_cases over : c ≤ (above k b).length
    · exact ⟨[],Nat.zero_le _,live,fun hit => by
        have h := ((observation b k c).mp hit).2
        omega⟩
    obtain ⟨j,larger,off⟩ := fresh (above k a ++ above k b) k
    have ne : j ≠ k := by omega
    have da : (above k (touch a j)).length = (above k a).length + 1 := by
      rw [change _ _ _ x ne,ite_eq_right (fun h => off (List.mem_append_left _ h))]
    have db : (above k (touch b j)).length = (above k b).length + 1 := by
      rw [change _ _ _ y ne,ite_eq_right (fun h => off (List.mem_append_right _ h))]
    have keep : k ∈ (touch a j).take c := by
      rw [observation,da]
      exact ⟨by simp [touch,Ne.symm ne,List.mem_of_mem_take live],by omega⟩
    obtain ⟨tr,le,la,lb⟩ := ih _ _ (unique x j) (unique y j) keep (by omega) (by omega)
    exact ⟨j::tr,by simp; omega,la,lb⟩

def quick (c k : Nat) (a b : Stack) :=
  ∀ tr : Stack, tr.length ≤ c-1 → (k ∈ (pass tr a).take c ↔ k ∈ (pass tr b).take c)

theorem quick.symm {c k : Nat} {a b : Stack} (h : quick c k a b) : quick c k b a :=
  fun tr bound => (h tr bound).symm

theorem leIndex (c k : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup)
    (h : quick c k a b) (live : k ∈ a.take c) :
    (above k b).length ≤ (above k a).length := by
  apply Nat.le_of_not_gt
  intro lt
  obtain ⟨tr,le,ha,hb⟩ := force c k (c-1) a b x y live lt (by omega)
  exact hb ((h tr le).mp ha)

theorem memOne (c k : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup)
    (h : quick c k a b) (live : k ∈ a.take c)
    (len : (above k a).length = (above k b).length)
    (j : Nat) (u : j ∈ above k a) : j ∈ above k b := by
  apply Classical.byContradiction
  intro no
  have ne : j ≠ k := fun e => outsideKey k a (e ▸ u)
  have da : (above k (touch a j)).length = (above k a).length := by
    rw [change _ _ _ x ne,ite_eq_left u,Nat.add_zero]
  have db : (above k (touch b j)).length = (above k b).length + 1 := by
    rw [change _ _ _ y ne,ite_eq_right no]
  obtain ⟨seen,lt⟩ := (observation a k c).mp live
  have keep : k ∈ (touch a j).take c := by
    rw [observation,da]
    exact ⟨by simp [touch,Ne.symm ne,seen],lt⟩
  have pos := List.length_pos_of_mem u
  obtain ⟨tr,le,ha,hb⟩ :=
    force c k (c-2) _ _ (unique x j) (unique y j) keep (by omega) (by omega)
  exact hb ((h (j::tr) (by simp; omega)).mp ha)

theorem necessary (c k : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup)
    (h : quick c k a b) : invisibleDiff c k a b := by
  have now : k ∈ a.take c ↔ k ∈ b.take c := h [] (Nat.zero_le _)
  refine ⟨now,fun live j => ?_⟩
  have len := Nat.le_antisymm (leIndex c k b a y x h.symm (now.mp live))
                               (leIndex c k a b x y h live)
  exact ⟨memOne c k a b x y h live len j,
         memOne c k b a y x h.symm (now.mp live) len.symm j⟩

theorem minimal (c k : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup) :
    indistinguishable c k a b ↔ invisibleDiff c k a b :=
  ⟨fun h => necessary _ _ _ _ x y (fun tr _ => h tr),sufficient _ _ _ _ x y⟩

theorem finiteTest (c k : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup) :
    indistinguishable c k a b ↔ quick c k a b :=
  ⟨fun h tr _ => h tr,fun h => sufficient _ _ _ _ x y (necessary _ _ _ _ x y h)⟩

#print axioms minimal
#print axioms finiteTest
end StackLaw.Copies.Visibility

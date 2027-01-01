import Visibility
namespace StackLaw.Copies.Visibility
set_option maxHeartbeats 2300000

def gap (c k : Nat) (a b : Stack) :=
  c - max (above k a).length (above k b).length

def separates (c k : Nat) (a b tr : Stack) :=
  ¬(k ∈ (pass tr a).take c ↔ k ∈ (pass tr b).take c)

theorem separates.symm {c k : Nat} {a b tr : Stack} (h : separates c k a b tr) :
    separates c k b a tr := fun e => h e.symm

theorem enough (c k : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup)
    (live : k ∈ a.take c) (less : (above k a).length < (above k b).length) :
    ∃ tr : Stack, tr.length ≤ c - (above k b).length ∧ separates c k a b tr := by
  obtain ⟨tr,le,ha,hb⟩ :=
    force c k (c - (above k b).length) a b x y live less (by omega)
  exact ⟨tr,le,fun e => hb (e.mp ha)⟩

theorem pivot (c k j : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup)
    (live : k ∈ a.take c) (eq : (above k a).length = (above k b).length)
    (u : j ∈ above k a) (v : j ∉ above k b) :
    ∃ tr : Stack, tr.length ≤ gap c k a b ∧ separates c k a b tr := by
  have ne : j ≠ k := fun e => outsideKey k a (e ▸ u)
  have da := change _ _ _ x ne
  have db := change _ _ _ y ne
  rw [ite_eq_left u,Nat.add_zero] at da
  rw [ite_eq_right v] at db
  obtain ⟨seen,lt⟩ := (observation a k c).mp live
  have keep : k ∈ (touch a j).take c := by
    rw [observation,da]
    exact ⟨by simp [touch,Ne.symm ne,seen],lt⟩
  obtain ⟨tr,le,win⟩ :=
    enough c k _ _ (unique x j) (unique y j) keep (by omega)
  exact ⟨j::tr,by rw [List.length_cons,gap]; omega,win⟩

theorem existsShort (c k : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup)
    (ha : k ∈ a.take c) (hb : k ∈ b.take c) (different : ¬invisibleDiff c k a b) :
    ∃ tr : Stack, tr.length ≤ gap c k a b ∧ separates c k a b tr := by
  by_cases lt : (above k a).length < (above k b).length
  · obtain ⟨tr,h,e⟩ := enough c k a b x y ha lt
    exact ⟨tr,by rw [gap];omega,e⟩
  by_cases gt : (above k b).length < (above k a).length
  · obtain ⟨tr,h,e⟩ := enough c k b a y x hb gt
    exact ⟨tr,by rw [gap];omega,e.symm⟩
  have eq : (above k a).length = (above k b).length := by omega
  apply Classical.byContradiction
  intro no
  apply different
  refine ⟨iff_of_true ha hb,fun _ j => ⟨fun u => ?_,fun v => ?_⟩⟩
  · apply Classical.byContradiction
    exact fun v => no (pivot c k j a b x y ha eq u v)
  · apply Classical.byContradiction
    intro u
    obtain ⟨tr,h,e⟩ := pivot c k j b a y x hb eq.symm v u
    exact no ⟨tr,by rw [gap] at *; omega,e.symm⟩

theorem costBound (k : Nat) (a tr : Stack) (x : a.Nodup) :
    (above k (pass tr a)).length ≤ (above k a).length + tr.length := by
  induction tr generalizing a with
  | nil => simp [pass]
  | cons j t ih =>
    have step := ih _ (unique x j)
    change (above k (pass t (touch a j))).length ≤ _
    rw [List.length_cons]
    by_cases e : j = k
    · subst j
      have z : (above k (touch a k)).length = 0 := by simp [above,touch]
      omega
    · have z := change _ _ _ x e
      split at z <;> omega

theorem remains (c k : Nat) (a tr : Stack) (x : a.Nodup)
    (live : k ∈ a.take c) (h : (above k a).length + tr.length < c) :
    k ∈ (pass tr a).take c :=
  (observation _ _ _).mpr ⟨(members _ _ _).mpr (Or.inr (List.mem_of_mem_take live)),
                             Nat.lt_of_le_of_lt (costBound k a tr x) h⟩

theorem shortFails (c k : Nat) (a b tr : Stack) (x : a.Nodup) (y : b.Nodup)
    (ha : k ∈ a.take c) (hb : k ∈ b.take c) (apart : separates c k a b tr) :
    gap c k a b ≤ tr.length := by
  apply Nat.le_of_not_gt
  intro small
  rw [gap] at small
  exact apart (iff_of_true (remains c k _ _ x ha (by omega))
                           (remains c k _ _ y hb (by omega)))

-- Both keys are present. If they can be distinguished, the shortest
-- prefix has exactly c - max(index a, index b) intervening touches.
theorem shortest (c k : Nat) (a b : Stack) (x : a.Nodup) (y : b.Nodup)
    (ha : k ∈ a.take c) (hb : k ∈ b.take c) (different : ¬invisibleDiff c k a b) :
    (∃ tr : Stack, tr.length = gap c k a b ∧ separates c k a b tr) ∧
    ∀ tr, separates c k a b tr → gap c k a b ≤ tr.length := by
  obtain ⟨tr,le,win⟩ := existsShort c k a b x y ha hb different
  have lower := fun t => shortFails c k a b t x y ha hb
  exact ⟨⟨tr,Nat.le_antisymm le (lower tr win),win⟩,lower⟩

-- The c - 1 bound on intervening touches is attained for every c ≥ 2.
theorem worst (c : Nat) (ok : 2 ≤ c) :
    (∃ tr : Stack, tr.length = c-1 ∧ separates c 0 [0] [1,0] tr) ∧
    ∀ tr, separates c 0 [0] [1,0] tr → c-1 ≤ tr.length := by
  have a : 0 ∈ ([0] : Stack).take c := by rw [observation];simp [above]; omega
  have b : 0 ∈ ([1,0] : Stack).take c := by rw [observation];simp [above]; omega
  have bad : ¬invisibleDiff c 0 [0] [1,0] := by
    intro same
    have e := same.2 a 1
    simp [above] at e
  exact shortest c 0 [0] [1,0] (by decide) (by decide) a b bad

#print axioms shortest
#print axioms worst
end StackLaw.Copies.Visibility

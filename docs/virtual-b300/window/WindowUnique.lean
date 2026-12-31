import WindowSix
/-!
Exact allocation with a minimum number of distinct windows. The restriction
is on the 136 seven-block SMs only. The other 12 still choose independently.
-/
namespace Distributed.Widths
open VectorCompose VectorTail
set_option maxHeartbeats 10000000
set_option maxRecDepth 65536
variable {a b : Plan} {xs : Batch}

def fixed (t : Nat) := 37*rate 12 t + 81*rate 9 t + 18*rate 17 t
theorem weighted (s : split b) (t : Nat) :
    keep (store t) (work (heavy b)) = fixed t := by
  rw [(tally (by decide : 12 ≠ 9 ∧ 12 ≠ 17 ∧ 9 ≠ 17) b s.1).2,s.2.1,s.2.2.1,s.2.2.2]
  rfl

theorem loadLimit (s : split b) : drain (heavy b) ≤ 2682 := by
  rw [limits]
  intro p m
  obtain ⟨k,mem,rfl⟩ := List.mem_map.mp m
  rcases s.1 k mem with rfl|rfl|rfl <;> decide +kernel

abbrev pass (p : Profile) :=
  p.2.1 ≤ 2436 ∧ keep (store 0) (events p) ≤ 24 ∧
  keep (store 2195) (events p) ≤ 18 ∧ keep (store 2344) (events p) ≤ 6 ∧
  keep (store 2391) (events p) ≤ 4 ∧ keep (store 2426) (events p) ≤ 1 ∧
  keep (store 2456) (events p) ≤ 0

theorem lightFacts : ∀ k : Fin 25, 1 ≤ k.val →
    (6 ≤ k.val → pass (row24 k.val)) ∧
    (k.val < 6 → 2 ≤ keep (store 2473) (events (row24 k.val))) := by decide +kernel

theorem memberCount {p : Profile} {ps : Group} (f : Filter) (m : p ∈ ps) :
    keep f (events p) ≤ keep f (work ps) := by
  induction ps with
  | nil => simp at m
  | cons x xs ih =>
    rw [firstTask,appendKeep]
    rcases List.mem_cons.mp m with rfl|q
    · exact Nat.le_add_right _ _
    · exact Nat.le_trans (ih q) (Nat.le_add_left _ _)

theorem sixOrMore (h : admitted a b) (s : split b)
    (c : calendar (work (chip a b)) xs) (w : elapsed (chip a b) xs ≤ 2750) :
    ∀ k ∈ a, 6 ≤ k := by
  intro k mem
  have capLine := cutLimit ((exactCompletion (ready h) c _).mp w).2 2473
  rw [chip,tasks,appendKeep,weighted s,show fixed 2473 = 2041 by decide +kernel,
      show cap 2473 = 2042 by decide +kernel] at capLine
  have m : row24 k ∈ light a := List.mem_map.mpr ⟨k,mem,rfl⟩
  have n := memberCount (store 2473) m
  obtain ⟨lo,hi⟩ := h.1.2 k mem
  by_cases e : 6 ≤ k
  · exact e
  · have r : 2 ≤ keep (store 2473) (events (row24 k)) :=
      (lightFacts ⟨k,by omega⟩ lo).2 (by change k < 6;omega)
    omega

def allowance (t : Nat) :=
  if 2456 ≤ t then 0 else if 2426 ≤ t then 1 else if 2391 ≤ t then 4 else
  if 2344 ≤ t then 6 else if 2195 ≤ t then 18 else 24

theorem allowanceOK {p : Profile} (h : pass p) (t : Nat) :
    keep (store t) (events p) ≤ allowance t := by
  obtain ⟨_,a0,a1,a2,a3,a4,a5⟩ := h
  unfold allowance
  split
  · exact Nat.le_trans (mono 2456 _ _ (by assumption)).2 a5
  split
  · exact Nat.le_trans (mono 2426 _ _ (by assumption)).2 a4
  split
  · exact Nat.le_trans (mono 2391 _ _ (by assumption)).2 a3
  split
  · exact Nat.le_trans (mono 2344 _ _ (by assumption)).2 a2
  split
  · exact Nat.le_trans (mono 2195 _ _ (by assumption)).2 a1
  exact Nat.le_trans (mono 0 _ _ (Nat.zero_le _)).2 a0

def upperCount (t : Nat) := 12*allowance t + fixed t
def cover : List Nat :=
  [2194,2343,2390,2425,2455,2473,2484,2495,2508,2532,2538,2548,2553,2558,2563,
    2568,2573,2578,2583,2599,2615,2622,2638,2670,2738]
theorem check : checkCuts 2750 upperCount 0 cover = true := by decide +kernel

theorem sufficesCuts {B : Nat} {xs : Batch} {f : Nat → Nat}
    (eq : ∀ t, keep (store t) xs ≤ f t) (a : Nat) (cuts : List Nat)
    (h : checkCuts B f a cuts = true)
    (t : Nat) (lo : a ≤ t) (pos : 0 < keep (store t) xs) :
    t*den+clock.l+keep (store t) xs*clock.h ≤ B*den := by
  have le := Nat.le_trans (mono _ _ xs lo).2 (eq a)
  induction cuts generalizing a with
  | nil =>
    simp only [checkCuts,beq_iff_eq] at h
    omega
  | cons b bs ih =>
    simp only [checkCuts,Bool.and_eq_true,decide_eq_true_eq] at h
    by_cases upper : t ≤ b
    · exact Nat.le_trans (Nat.add_le_add
        (Nat.add_le_add (Nat.mul_le_mul_right den upper) (Nat.le_refl _))
        (Nat.mul_le_mul_right clock.h le)) h.1
    · have z : b+1 ≤ t := by omega
      exact ih _ h.2 z (Nat.le_trans (mono _ _ xs z).2 (eq _))

theorem wins (h : admitted a b) (s : split b) (enough : ∀ k ∈ a, 6 ≤ k)
    (c : calendar (work (chip a b)) xs) : elapsed (chip a b) xs = 2750 := by
  have good : ∀ p ∈ light a, pass p := by
    intro p m
    obtain ⟨k,mem,rfl⟩ := List.mem_map.mp m
    obtain ⟨lo,hi⟩ := h.1.2 k mem
    exact (lightFacts ⟨k,by omega⟩ lo).1 (enough _ mem)
  have d : drain (light a) ≤ 2436 := (limits _ _).mpr (fun _ m => (good _ m).1)
  have e := loadLimit s
  have lim : ∀ t, keep (store t) (work (chip a b)) ≤ upperCount t := by
    intro t
    have u := sumLimit (ps:=light a) (p:=store t) (n:=allowance t)
      (fun p m => allowanceOK (good p m) t)
    rw [show (light a).length = 12 by simp [light,h.1.1]] at u
    rw [chip,tasks,appendKeep,weighted s]
    exact Nat.add_le_add u (Nat.le_refl _)
  apply Nat.le_antisymm _ (bound (ready h) c)
  apply (exactCompletion (ready h) c 2750).mpr
  exact ⟨by rw [chip,peak];omega,fun t p => sufficesCuts lim _ _ check t (Nat.zero_le _) p⟩

theorem characterize (h : admitted a b) (c : calendar (work (chip a b)) xs) :
    (elapsed (chip a b) xs = 2750 ∧ ternary b) ↔
      (split b ∧ ∀ k ∈ a, 6 ≤ k) := by
  constructor
  · rintro ⟨t,few⟩
    have s := necessary (heavyLimit h c (Nat.le_of_eq t)) few
    exact ⟨s,sixOrMore h s c (Nat.le_of_eq t)⟩
  · rintro ⟨s,z⟩
    exact ⟨wins h s z c,12,9,17,s.1⟩

theorem needThree (h : admitted a b) (c : calendar (work (chip a b)) xs)
    (s : binary b) : 2751 ≤ elapsed (chip a b) xs := by
  by_cases v : elapsed (chip a b) xs ≤ 2750
  · exact False.elim ((atLeastThree (heavyLimit h c v)) s)
  · omega

def exampleA := List.replicate 12 9
def exampleB := List.replicate 37 12 ++ List.replicate 81 9 ++ List.replicate 18 17

theorem existsOptimal :
    admitted exampleA exampleB ∧ ternary exampleB ∧
    ∃ xs, calendar (work (chip exampleA exampleB)) xs ∧
      elapsed (chip exampleA exampleB) xs = 2750 := by
  have h : admitted exampleA exampleB := by
    refine ⟨⟨by simp [exampleA],?_⟩,⟨by simp [exampleB],?_⟩⟩
    · intro k m
      have e := (List.mem_replicate.mp m).2
      omega
    · intro k m
      simp only [exampleB,List.mem_append,List.mem_replicate] at m
      omega
  have s : split exampleB := by
    constructor
    · intro k m
      simp only [exampleB,List.mem_append,List.mem_replicate] at m
      omega
    · simp [pop,exampleB]
  obtain ⟨x,c⟩ := existsCalendar (work (chip exampleA exampleB))
  exact ⟨h,⟨12,9,17,s.1⟩,x,c,wins h s (by simp [exampleA]) c⟩

#print axioms check
#print axioms characterize
#print axioms needThree
#print axioms existsOptimal
end Distributed.Widths

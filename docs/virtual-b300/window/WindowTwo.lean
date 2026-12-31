import WindowBinary
/-! Sharp two-width allocation. All six-block SMs are still independent. -/
namespace Distributed.Widths.Pair
open VectorCompose VectorTail
set_option maxHeartbeats 9000000
set_option maxRecDepth 50000
variable {a b : Plan} {xs : Batch}

def mass (x t : Nat) := x*rate 9 t + (136-x)*rate 12 t
def slack (x t : Nat) :=
  if 2546 ≤ t then 0 else if 2453 ≤ t then x-105 else
  if 2372 ≤ t then 48 else if 2199 ≤ t then 204 else 288
def both (x t : Nat) := slack x t + mass x t
def intervals : List Nat :=
  [2198,2371,2422,2452,2473,2487,2501,2530,2548,2561,2573,2580,2584,2602,2621,2635,2650,2717]

theorem allCuts (x : Nat) (lo : 105 ≤ x) (hi : x ≤ 109) :
    checkCuts 2754 (both x) 0 intervals = true := by
  have u : x=105 ∨ x=106 ∨ x=107 ∨ x=108 ∨ x=109 := by omega
  rcases u with rfl|rfl|rfl|rfl|rfl <;> decide +kernel

theorem weightedTwo (v : domain 136 28 b) (s : split2 b) (t : Nat) :
    keep (store t) (work (heavy b)) = mass (pop 9 b) t := by
  obtain ⟨total,eq⟩ := tally2 (by decide : 9 ≠ 12) b s.1
  rw [v.1] at total
  rw [eq,mass,show 136-pop 9 b = pop 12 b by omega]

abbrev good (p : Profile) :=
  p.2.1 ≤ 2549 ∧ keep (store 0) (events p) ≤ 24 ∧ keep (store 2199) (events p) ≤ 17 ∧
  keep (store 2372) (events p) ≤ 4 ∧ keep (store 2453) (events p) = keep (store 2473) (events p) ∧
  keep (store 2546) (events p) ≤ 0

theorem candidates : ∀ k : Fin 25, 1 ≤ k.val →
    ((row24 k.val).2.1 ≤ 2754 → 4 ≤ k.val) ∧
    (4 ≤ k.val → good (row24 k.val) ∧
      keep (store 2473) (events (row24 k.val)) =
        4*(if k.val = 4 then 1 else 0) + 2*(if k.val = 5 then 1 else 0)) := by
  decide +kernel

def readyA (a : Plan) := ∀ k ∈ a, 4 ≤ k ∧ k ≤ 24
def extra (a : Plan) := 4*pop 4 a + 2*pop 5 a
theorem lightCases (h : readyA a) :
    keep (store 2473) (work (light a)) = extra a ∧
    keep (store 2453) (work (light a)) = extra a ∧ ∀ p ∈ light a, good p := by
  induction a with
  | nil => simp [light,extra,pop,work,keep]
  | cons k a ih =>
    obtain ⟨lo,hi⟩ := h k (by simp)
    obtain ⟨f,eq⟩ := (candidates ⟨k,by omega⟩ (by change 1 ≤ k;omega)).2 lo
    change good (row24 k) at f
    change keep (store 2473) (events (row24 k)) =
      4*(if k = 4 then 1 else 0) + 2*(if k = 5 then 1 else 0) at eq
    obtain ⟨g,u,v⟩ := ih (fun i m => h i (List.mem_cons_of_mem _ m))
    rw [show light (k::a) = row24 k::light a by rfl,firstTask,appendKeep,appendKeep,g,u,
        f.2.2.2.2.1,eq]
    have n : ∀ p ∈ row24 k :: light a, good p := by
      intro p m
      rcases List.mem_cons.mp m with e|e
      · rw [e];exact f
      · exact v p e
    refine ⟨?_,?_,n⟩ <;>
      simp only [extra,pop,List.countP_cons,beq_iff_eq,Nat.mul_add] <;> omega

theorem lightSide (h : domain 12 24 a) (p : readyA a) (x : Nat)
    (budget : 105 + extra a ≤ x) (t : Nat) :
    keep (store t) (work (light a)) ≤ slack x t := by
  obtain ⟨_,n,u⟩ := lightCases p
  have size : (light a).length = 12 := by simp [light,h.1]
  unfold slack
  split
  · have f := sumLimit (ps:=light a) (p:=store 2546) (n:=0) (fun _ m => (u _ m).2.2.2.2.2)
    rw [size] at f
    exact Nat.le_trans (mono 2546 _ _ (by assumption)).2 f
  split
  · exact Nat.le_trans (mono 2453 _ _ (by assumption)).2 (by omega)
  split
  · have f := sumLimit (ps:=light a) (p:=store 2372) (n:=4) (fun _ m => (u _ m).2.2.2.1)
    rw [size] at f
    exact Nat.le_trans (mono 2372 _ _ (by assumption)).2 f
  split
  · have f := sumLimit (ps:=light a) (p:=store 2199) (n:=17) (fun _ m => (u _ m).2.2.1)
    rw [size] at f
    exact Nat.le_trans (mono 2199 _ _ (by assumption)).2 f
  · have f := sumLimit (ps:=light a) (p:=store 0) (n:=24) (fun _ m => (u _ m).2.1)
    rw [size] at f
    exact Nat.le_trans (mono 0 _ _ (Nat.zero_le _)).2 f

theorem requirements (h : admitted a b) (c : calendar (work (chip a b)) xs)
    (s : split2 b) (done : elapsed (chip a b) xs ≤ 2754) :
    readyA a ∧ 105+extra a ≤ pop 9 b := by
  obtain ⟨d,z⟩ := (exactCompletion (ready h) c _).mp done
  rw [chip,peak] at d
  have r : readyA a := by
    intro k mem
    obtain ⟨lo,hi⟩ := h.1.2 k mem
    have dl : drain (light a) ≤ 2754 := by omega
    have v : row24 k ∈ light a := List.mem_map.mpr ⟨k,mem,rfl⟩
    exact ⟨(candidates ⟨k,by omega⟩ lo).1 ((limits _ _).mp dl _ v),hi⟩
  have lim := capOK (t:=2473) (u:=2071) z (by decide +kernel)
  rw [chip,tasks,appendKeep,(lightCases r).1,weightedTwo h.2 s,mass,
    show rate 9 2473 = 15 by decide +kernel, show rate 12 2473 = 16 by decide +kernel] at lim
  have hi := s.2.2
  exact ⟨r,by omega⟩

theorem sufficient (h : admitted a b) (c : calendar (work (chip a b)) xs)
    (s : split2 b) (p : readyA a) (y : 105+extra a ≤ pop 9 b) :
    elapsed (chip a b) xs = 2754 := by
  apply Nat.le_antisymm _ (blocked ⟨9,12,s.1⟩ h c)
  have l : drain (light a) ≤ 2549 :=
    (limits _ _).mpr (fun _ m => ((lightCases p).2.2 _ m).1)
  have r : drain (heavy b) ≤ 2682 := by
    rw [limits]
    intro u mem
    obtain ⟨k,m,rfl⟩ := List.mem_map.mp mem
    rcases s.1 k m with rfl|rfl <;> decide +kernel
  have upper : ∀ t, keep (store t) (work (chip a b)) ≤ both (pop 9 b) t := by
    intro t
    rw [chip,tasks,appendKeep,weightedTwo h.2 s]
    exact Nat.add_le_add (lightSide h.1 p _ y t) (Nat.le_refl _)
  apply (exactCompletion (ready h) c 2754).mpr
  exact ⟨by rw [chip,peak];omega,
    fun t pos => sufficesCuts upper _ _ (allCuts _ s.2.1 s.2.2) t (Nat.zero_le _) pos⟩

theorem classify (h : admitted a b) (c : calendar (work (chip a b)) xs) :
    (elapsed (chip a b) xs = 2754 ∧ binary b) ↔
      (split2 b ∧ readyA a ∧ 105+extra a ≤ pop 9 b) := by
  constructor
  · rintro ⟨q,f⟩
    have s := necessary f h c (Nat.le_of_eq q)
    exact ⟨s,requirements h c s (Nat.le_of_eq q)⟩
  · rintro ⟨s,r,u⟩
    exact ⟨sufficient h c s r u,9,12,s.1⟩

def examplePair := List.replicate 105 9 ++ List.replicate 31 12
theorem attainable :
    admitted exampleA examplePair ∧ binary examplePair ∧
    ∃ xs, calendar (work (chip exampleA examplePair)) xs ∧
      elapsed (chip exampleA examplePair) xs = 2754 := by
  have h : admitted exampleA examplePair := by
    refine ⟨existsOptimal.1.1,by simp [examplePair],?_⟩
    intro k m
    simp only [examplePair,List.mem_append,List.mem_replicate] at m
    omega
  have s : split2 examplePair := by
    refine ⟨?_,by simp [pop,examplePair],by simp [pop,examplePair]⟩
    intro k m
    simp only [examplePair,List.mem_append,List.mem_replicate] at m
    omega
  obtain ⟨x,c⟩ := existsCalendar (work (chip exampleA examplePair))
  exact ⟨h,⟨9,12,s.1⟩,x,c,sufficient h c s (by simp [readyA,exampleA])
    (by simp [exampleA,examplePair,pop,extra])⟩
#print axioms allCuts
#print axioms classify
#print axioms attainable
end Distributed.Widths.Pair

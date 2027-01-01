import HomeCopies

/-!
Identify a uniform capacity for the strong certificate "all required home
tags hit from launch 2 onward". Placement and issue order are allowed to
change between cold and hot traversals. A failed certificate makes no
claim about a packet that an extra replica could serve on its own.
-/
namespace StackLaw.Copies.Transition
set_option maxHeartbeats 2200000
open Tree
variable {ι α : Type} [DecidableEq ι]

theorem indexHit (s : Stack) (k c : Nat) :
    k ∈ s.take c ↔ k ∈ s ∧ s.idxOf k < c := by
  induction s generalizing c with
  | nil => simp
  | cons x xs ih =>
    cases c with
    | zero => simp
    | succ c =>
      by_cases e : x = k
      · subst x; simp
      · simp [List.idxOf_cons,e,Ne.symm e,ih]

def needed (home : Ranks ι) : Tree ι α → Prop
  | done _ => True
  | ask i k h m => (k ∈ home i ∨ h = m) ∧ needed home h

def hotWord (j : ι) : Tree ι α → Stack
  | done _ => []
  | ask i k h _ => if j = i then k :: hotWord j h else hotWord j h

def hot (p : Tree ι α) : Ranks ι := fun i => hotWord i p

def residentOn (home : Ranks ι) (c : Nat) (s : Ranks ι) : Tree ι α → Prop
  | done _ => True
  | ask i k h _ => (k ∈ home i → k ∈ (s i).take c) ∧ residentOn home c (request s i k) h

def covered (home : Ranks ι) (s : Ranks ι) : Tree ι α → Prop
  | done _ => True
  | ask i k h _ => (k ∈ home i → k ∈ s i) ∧ covered home (request s i k) h

def need (home : Ranks ι) (s : Ranks ι) : Tree ι α → Nat
  | done _ => 0
  | ask i k h _ => max (if k ∈ home i then (s i).idxOf k+1 else 0)
                      (need home (request s i k) h)

theorem threshold (home s : Ranks ι) (c : Nat) (p : Tree ι α) :
    residentOn home c s p ↔ covered home s p ∧ need home s p ≤ c := by
  induction p generalizing s with
  | done x => simp [residentOn,covered,need]
  | ask i k h m ih _ =>
    rw [residentOn,covered,need,indexHit,ih]
    by_cases e : k ∈ home i
    · simp only [e,ite_true,true_implies,Nat.max_le,Nat.succ_le_iff]
      grind
    · simp [e]

theorem normal (home s : Ranks ι) (c : Nat) (p : Tree ι α)
    (safe : needed home p) (ok : residentOn home c s p) :
    walk (fun _ => c) s p = (ideal p,update (hot p) s) := by
  induction p generalizing s with
  | done x => rfl
  | ask i k h m ih _ =>
    have next := ih (request s i k) safe.2 ok.2
    have step : walk (fun _ => c) s (ask i k h m) = walk (fun _ => c) (request s i k) h := by
      rw [walk]
      rcases safe.1 with e|e
      · rw [ite_eq_left (ok.1 e)]
      · subst m; simp
    rw [step,next,ideal]
    congr 1
    funext j
    by_cases e : j = i
    · subst j; simp [update,hot,hotWord,request,pass]
    · simp [update,hot,hotWord,request,e]

def initial (p : Tree ι α) := update (trace p) (blank ι)
def steady (p : Tree ι α) := update (hot p) (initial p)
def minCapacity (home : Ranks ι) (p : Tree ι α) :=
  max (need home (initial p) p) (need home (steady p) p)

theorem readyStart (c : Nat) (p : Tree ι α) (cold : ∀ i, (coldWord i p).Nodup) :
    after (fun _ => c) p 1 = initial p := by
  rw [after,after,first _ p cold]
  rfl

theorem twoTests (home : Ranks ι) (c : Nat) (p : Tree ι α)
    (cold : ∀ i, (coldWord i p).Nodup) (safe : needed home p) :
    (∀ n, residentOn home c (after (fun _ => c) p (n+1)) p) ↔
      residentOn home c (initial p) p ∧ residentOn home c (steady p) p := by
  have a := readyStart c p cold
  constructor
  · intro all
    have firstPass := all 0
    rw [a] at firstPass
    have later := all 1
    rw [after,a,normal home _ _ _ safe firstPass] at later
    exact ⟨firstPass,later⟩
  · rintro ⟨one,two⟩ n
    cases n with
    | zero => rwa [a]
    | succ m =>
      have eq : after (fun _ => c) p (m+1+1) = steady p := by
        induction m with
        | zero =>
          rw [after,a,normal home _ _ _ safe one]
          rfl
        | succ m ih =>
          rw [after,ih,normal home _ _ _ safe two]
          exact everySet (hot p) (initial p)
      rwa [eq]

theorem exact (home : Ranks ι) (c : Nat) (p : Tree ι α)
    (cold : ∀ i, (coldWord i p).Nodup) (safe : needed home p) :
    (∀ n, residentOn home c (after (fun _ => c) p (n+1)) p) ↔
      covered home (initial p) p ∧ covered home (steady p) p ∧ minCapacity home p ≤ c := by
  rw [twoTests home c p cold safe,threshold,threshold,minCapacity,Nat.max_le]
  grind

#print axioms indexHit
#print axioms normal
#print axioms twoTests
#print axioms exact

def holds (home s : Ranks ι) := ∀ i, home i ⊆ s i

theorem visited (home s : Ranks ι) (p : Tree ι α) (f : holds home s) :
    covered home s p := by
  induction p generalizing s with
  | done _ => exact True.intro
  | ask i k h m ih _ =>
    refine ⟨fun e => f _ e,ih _ ?_⟩
    intro j tag r
    by_cases same : j = i
    · subst j
      by_cases eq : tag = k
      · simp [request,touch,eq]
      · simp [request,touch,eq,f _ r]
    · simp [request,same,f _ r]

theorem sharp (home : Ranks ι) (c : Nat) (p : Tree ι α)
    (cold : ∀ i, (coldWord i p).Nodup) (safe : needed home p)
    (seen : ∀ i, home i ⊆ coldWord i p) :
    (∀ n, residentOn home c (after (fun _ => c) p (n+1)) p) ↔ minCapacity home p ≤ c := by
  have e : holds home (initial p) :=
    fun i _ hk => (members _ _ _).mpr (Or.inl (seen i hk))
  have r : holds home (steady p) :=
    fun i _ hk => (members _ _ _).mpr (Or.inr (e i hk))
  rw [exact home c p cold safe]
  exact ⟨fun h => h.2.2,fun h => ⟨visited _ _ p e,visited _ _ p r,h⟩⟩

theorem permanent (home : Ranks ι) (c : Nat) (p : Tree ι α)
    (cold : ∀ i, (coldWord i p).Nodup) (safe : needed home p)
    (seen : ∀ i, home i ⊆ coldWord i p) (fit : minCapacity home p ≤ c) (n : Nat) :
    (walk (fun _ => c) (after (fun _ => c) p (n+1)) p).1 = ideal p := by
  have h := (sharp home c p cold safe seen).mpr fit n
  rw [normal home _ _ _ safe h]

-- A hot traversal with no duplicates has a simple cyclic requirement.
-- Once the hot order repeats, a required tag sees exactly all other
-- tags on its partition between visits, irrespective of the cold order.
theorem cyclic (c : Nat) (tr s a b : Stack) (k : Nat)
    (nd : tr.Nodup) (eq : tr = a ++ k::b) :
    k ∈ (pass a (pass tr s)).take c ↔ tr.length ≤ c := by
  constructor
  · intro hit
    apply Nat.le_of_not_gt
    exact fun over => afterOne s nd over a b k eq hit
  · intro fit
    subst tr
    have bound : (pass (a ++ k::b) []).length ≤ c := by
      apply Nat.le_trans _ fit
      apply (uniquePass _ (by simp)).length_le_of_subset
      intro j hj
      exact ((members _ _ j).mp hj).resolve_right List.not_mem_nil
    have warm0 : warm (a ++ k::b) (pass (a ++ k::b) s) c :=
      swept _ (fun _ h => h) bound
    have stay (pre keys u : Stack) (ok : warm keys u c) (sub : pre ⊆ keys) :
        warm keys (pass pre u) c := by
      induction pre generalizing u with
      | nil => exact ok
      | cons j t ih =>
        exact ih _ (stays ok (sub (by simp : j ∈ j::t))).2 (fun _ h => sub (by simp [h]))
    have q := stay a (a ++ k::b) _ warm0 (fun _ h => List.mem_append_left _ h)
    exact (stays q (show k ∈ a ++ k::b by simp)).1

#print axioms sharp
#print axioms permanent
#print axioms cyclic
end StackLaw.Copies.Transition

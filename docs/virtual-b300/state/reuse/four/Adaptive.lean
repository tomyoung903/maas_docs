import Projected

/-! An adaptive schedule can branch arbitrarily on sector replies and
on its internal state. Starting from the same visible state, it still
cannot use those replies to separate histories with equal keys. -/
namespace Retained
open StackLaw LRU SectorLife SectorLife.WarmClock

variable {S I : Type}

def confined (m : Machine S I) (pool : Stack) : Prop :=
  (∀ i, m.line i ∈ pool) ∧
  ∀ s i, tags (m.line i) (m.events s i) ⊆ pool

def clean (I : Type) : I → Sector := fun _ => SectorLife.empty

def before (h : Hist I) (tr : Stack) : Hist I :=
  fun i => h i ++ inject tr

def readout (m : Machine S I) (s : S) (n c : Nat) (h : Hist I) (tr : Stack) :=
  (walk m c (clean I) s (before h tr) n).1

theorem lockstep (m : Machine S I) {pool : Stack}
    (safe : confined m pool) (c : Nat) (base : I → Sector)
    (s : S) (a b : Hist I)
    (agree : ∀ i, Related pool (run c (m.line i) (base i) (a i))
      (run c (m.line i) (base i) (b i))) (n : Nat) :
    let x := walk m c base s a n
    let y := walk m c base s b n
    x.1 = y.1 ∧ ∀ i, Related pool (run c (m.line i) (base i) (x.2 i))
      (run c (m.line i) (base i) (y.2 i)) := by
  induction n with
  | zero => exact ⟨rfl,agree⟩
  | succ n ih =>
    obtain ⟨sameState,sameReply⟩ := ih
    simp only [walk,sameState]
    constructor
    · congr 1
      unfold reply
      cases m.ask (walk m c base s b n).1 with
      | none => rfl
      | some i => exact (sameReply i).1
    · intro i
      rw [push,push,join,join]
      exact continueSame (safe.1 i) _ (sameReply i) (safe.2 _ i)

theorem countOnly (m : Machine S I) {pool : Stack}
    (safe : confined m pool) (s : S) (n c : Nat) (h : Hist I)
    (prior : ∀ i, tags (m.line i) (h i) ⊆ pool)
    {a b : Stack} (ha : Apart pool a) (hb : Apart pool b)
    (eq : min c (distinct a) = min c (distinct b)) :
    readout m s n c h a = readout m s n c h b := by
  have rel (i : I) : Related pool
      (run c (m.line i) (clean I i) (before h a i))
      (run c (m.line i) (clean I i) (before h b i)) := by
    rw [before,before,join,join]
    obtain ⟨ok,valid,sub⟩ := emptyStart (c:=c) (prior i)
    exact clipped ok valid sub (safe.1 i) ha hb eq
  exact (lockstep m safe _ (clean I) s _ _ rel n).1

theorem allHit (m : Machine S I) {pool : Stack}
    (safe : confined m pool) (s : S) (n c : Nat) (h : Hist I)
    (prior : ∀ i, tags (m.line i) (h i) ⊆ pool) (loaded : ∀ i, none ∈ h i)
    {tr : Stack} (size : pool.length + distinct tr ≤ c) :
    readout m s n c h tr = ideal m s n := by
  have bounded (i : I) (k : Nat) :
      tags (m.line i) (accesses m s (before h tr) k i) ⊆ pool ++ headTags tr := by
    induction k with
    | zero =>
      change tags (m.line i) (h i ++ inject tr) ⊆ _
      have t : tags (m.line i) (h i ++ inject tr) =
          tags (m.line i) (h i) ++ tr := by
        rw [tags,List.map_append];exact congrArg (_ ++ ·) (liftTags _ _)
      rw [t]
      intro x hx
      rcases List.mem_append.mp hx with first|last
      · exact List.mem_append.mpr (.inl (prior i first))
      · exact List.mem_append.mpr (.inr ((headMem _ _).mpr last))
    | succ k ih =>
      intro x hx
      simp only [accesses,push,tags,List.map_append,List.mem_append] at hx
      rcases hx with first|last
      · exact ih first
      · exact List.mem_append.mpr (.inl (safe.2 _ i last))
  have fits : Fits m s c (before h tr) n := by
    intro i
    exact ⟨pool ++ headTags tr,by rw [List.length_append];exact size,bounded i n⟩
  have primed : ∀ i, none ∈ before h tr i :=
    fun i => List.mem_append.mpr (.inl (loaded i))
  exact congrArg Prod.fst (identical m c (clean I) s _ (fun _ => cold c) primed n fits).1

/-- The proof splits at full retention. Empty and partial suffixes
have identical projected states, with no assumption on hit pricing.
For full suffixes the ideal path always sees hits. -/
theorem sufficesForTime (m : Machine S I) {pool : Stack}
    (safe : confined m pool) (s : S) (n c : Nat) (h : Hist I)
    (prior : ∀ i, tags (m.line i) (h i) ⊆ pool) (loaded : ∀ i, none ∈ h i)
    {a b : Stack} (ha : Apart pool a) (hb : Apart pool b)
    (eq : key pool.length c (distinct a) = key pool.length c (distinct b)) :
    readout m s n c h a = readout m s n c h b := by
  by_cases zero : pool.length = 0
  · have impossible (i : I) : False := by
      have r := safe.1 i
      rw [List.length_eq_zero_iff.mp zero] at r
      contradiction
    have histories : before h a = before h b := funext fun i => (impossible i).elim
    rw [readout,readout,histories]
  unfold key at eq
  by_cases x : pool.length + distinct a ≤ c
  · rw [allHit m safe s n c h prior loaded x,
        allHit m safe s n c h prior loaded (tr:=b) (by omega)]
  exact countOnly m safe s n c h prior ha hb (by omega)

/-- Any visible price, including a complete clock trace stored in S,
therefore factors through the number of target tags left. -/
theorem factors {α : Type} (price : S → α) (m : Machine S I) {pool : Stack}
    (safe : confined m pool) (s : S) (n c : Nat) (h : Hist I)
    (prior : ∀ i, tags (m.line i) (h i) ⊆ pool) (loaded : ∀ i, none ∈ h i) :
    ∃ f : Nat → α, ∀ tr, Apart pool tr →
       price (readout m s n c h tr) = f (key pool.length c (distinct tr)) := by
  classical
  let att (k : Nat) := ∃ tr, Apart pool tr ∧ key pool.length c (distinct tr) = k
  let f (k : Nat) := if u : att k then price (readout m s n c h u.choose) else price s
  refine ⟨f,fun tr ht => ?_⟩
  have p : att (key pool.length c (distinct tr)) := ⟨tr,ht,rfl⟩
  simp only [f,dite_eq_left p]
  exact congrArg price (sufficesForTime m safe s n c h prior loaded ht
    p.choose_spec.1 p.choose_spec.2.symm)

#print axioms lockstep
#print axioms countOnly
#print axioms allHit
#print axioms sufficesForTime
#print axioms factors
end Retained

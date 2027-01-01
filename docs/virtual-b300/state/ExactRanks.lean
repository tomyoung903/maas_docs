import StackLaw

/-! Exactly which state is needed by a fully associative, all-allocating LRU set?
The observable is the hit bit of each access. Tags are natural numbers.
No restriction on future tags is imposed. The claim concerns the defined
machine only, with no inference about an actual GPU's replacement policy. -/
namespace LRU
open StackLaw

def Valid (ways : Nat) (s : Stack) : Prop := s.Nodup ∧ s.length ≤ ways

def PredictsSame (ways : Nat) (s t : Stack) : Prop :=
  ∀ (requests : Stack) (q : Nat), q ∈ finitePass ways requests s ↔
    q ∈ finitePass ways requests t

def SameThrough (ways n : Nat) (s t : Stack) : Prop :=
  ∀ (requests : Stack) (q : Nat), requests.length < n →
    (q ∈ finitePass ways requests s ↔ q ∈ finitePass ways requests t)

theorem appendPass (a b s : Stack) : pass (a++b) s = pass b (pass a s) := by
  simp [pass]

theorem freshTouch {s : Stack} {k : Nat} (h : k ∉ s) : touch s k = k :: s := by
  unfold touch
  have e : s.filter (· != k) = s := by
    apply List.filter_eq_self.mpr
    intro j hj
    have : j ≠ k := by intro p; subst j; exact h hj
    simp [this]
  rw [e]

theorem reach {ways : Nat} {s : Stack} (h : Valid ways s) :
    finitePass ways s.reverse [] = s := by
  have eq : pass s.reverse [] = s := by
    have u := h.1
    clear h
    induction s with
    | nil => rfl
    | cons a s ih =>
      rw [List.reverse_cons,appendPass,ih (List.nodup_cons.mp u).2]
      exact freshTouch (List.nodup_cons.mp u).1
  have e := finiteEquivalent ways s.reverse (s:=[]) (by simp)
  simpa [eq,List.take_of_length_le h.2] using e

theorem newTag (s : Stack) : ∃ k, ∀ j ∈ s, j < k := by
  induction s with
  | nil => exact ⟨0,by simp⟩
  | cons a s ih =>
    obtain ⟨k,hk⟩ := ih
    refine ⟨max (a+1) k,?_⟩
    intro j hj
    rcases List.mem_cons.mp hj with e|e
    · omega
    · have := hk j e; omega

/-- For any pair of states and a query, insert exactly n unused tags. -/
theorem fill (n q : Nat) (s t : Stack) :
    ∃ r p : Stack, r.length = n ∧ p.length = n ∧ q ∉ p ∧
      pass r s = p ++ s ∧ pass r t = p ++ t := by
  induction n with
  | zero => exact ⟨[],[],rfl,rfl,by simp,rfl,rfl⟩
  | succ n ih =>
    obtain ⟨r,p,hr,hp,hq,hs,ht⟩ := ih
    obtain ⟨k,hk⟩ := newTag (q::(p++s++t))
    have kp : k ∉ p := fun h => Nat.lt_irrefl _ (hk _ (by simp [h]))
    have ks : k ∉ s := fun h => Nat.lt_irrefl _ (hk _ (by simp [h]))
    have kt : k ∉ t := fun h => Nat.lt_irrefl _ (hk _ (by simp [h]))
    have neq : q ≠ k := Nat.ne_of_lt (hk q (by simp))
    refine ⟨r++[k],k::p,by simp [hr],by simp [hp],by simp [neq,hq],?_,?_⟩
    · rw [appendPass,hs]
      exact freshTouch (by simp [kp,ks])
    · rw [appendPass,ht]
      exact freshTouch (by simp [kp,kt])

theorem sameRanks {c : Nat} {s t : Stack} (hs : Valid c s) (ht : Valid c t)
    (obs : SameThrough c c s t) (i : Nat) (hi : i ≤ c) (q : Nat) :
    q ∈ s.take i ↔ q ∈ t.take i := by
  by_cases pos : i=0
  · simp [pos]
  obtain ⟨r,p,hr,hp,hq,es,et⟩ := fill (c-i) q s t
  have a := finiteEquivalent c r hs.1
  have b := finiteEquivalent c r ht.1
  rw [List.take_of_length_le hs.2,es,List.take_append,hp,
      show c-(c-i) = i by omega] at a
  rw [List.take_of_length_le ht.2,et,List.take_append,hp,
      show c-(c-i) = i by omega] at b
  have h := obs r q (by omega)
  have hmem : q ∉ p.take c := fun h => hq (List.mem_of_mem_take h)
  simpa only [a,b,List.mem_append,hmem,false_or] using h

theorem determined {s t : Stack} (c : Nat) (hs : Valid c s) (ht : Valid c t)
    (eq : ∀ i, i ≤ c → ∀ q, q ∈ s.take i ↔ q ∈ t.take i) : s=t := by
  induction c generalizing s t with
  | zero =>
    have a := hs.2
    have b := ht.2
    simp at a b
    exact a.trans b.symm
  | succ c ih =>
    have top := eq 1 (by omega)
    cases s with
    | nil =>
      cases t with
      | nil => rfl
      | cons y t => simpa using top y
    | cons x s =>
      cases t with
      | nil => simpa using top x
      | cons y t =>
        have e : x = y := by simpa using top x
        subst y
        obtain ⟨⟨nx,us⟩,ls⟩ := (show (x ∉ s ∧ s.Nodup) ∧ s.length+1 ≤ c+1 from
          ⟨List.nodup_cons.mp hs.1,hs.2⟩)
        obtain ⟨⟨ny,ut⟩,lt⟩ := (show (x ∉ t ∧ t.Nodup) ∧ t.length+1 ≤ c+1 from
          ⟨List.nodup_cons.mp ht.1,ht.2⟩)
        apply congrArg (x :: ·)
        apply ih ⟨us,by omega⟩ ⟨ut,by omega⟩
        intro i hi q
        by_cases h : q = x
        · subst q
          exact iff_of_false (fun a => nx (List.mem_of_mem_take a)) (fun b => ny (List.mem_of_mem_take b))
        · simpa [List.take_succ_cons,h] using eq (i+1) (by omega) q

theorem exactDepth {c : Nat} {s t : Stack} (hs : Valid c s) (ht : Valid c t) :
    SameThrough c c s t ↔ s=t := by
  constructor
  · intro e; exact determined c hs ht (sameRanks hs ht e)
  · intro e; subst t; exact fun _ _ _ => Iff.rfl

theorem minimal {c : Nat} {s t : Stack} (hs : Valid c s) (ht : Valid c t) :
    PredictsSame c s t ↔ s=t :=
  ⟨fun eq => (exactDepth hs ht).mp fun r q _ => eq r q,
   fun e => by subst t; exact fun _ _ => Iff.rfl⟩

theorem noMerge {α : Type} (c : Nat) (encode : Stack → α)
    (predict : α → Stack → Nat → Prop)
    (sound : ∀ s, Valid c s → ∀ tr q, predict (encode s) tr q ↔ q ∈ finitePass c tr s)
    {s t : Stack} (hs : Valid c s) (ht : Valid c t) (same : encode s = encode t) : s=t := by
  apply (minimal hs ht).mp
  intro tr q
  rw [← sound s hs,← sound t ht,same]

#print axioms reach
#print axioms noMerge
#print axioms exactDepth
end LRU

import Cyclic

/-! Aggregate timing alone. Each access completes before the next begins.
Changing the observation from a hit sequence to one duration per sequence
does not permit any smaller state when the price gap beats twice the
uniform absolute error. Accesses use a single fixed set with fresh tags. -/
namespace LRU
open StackLaw
variable (c h m : Nat)

def ticks (s : Stack) : Stack → Nat
  | [] => 0
  | k::r => (if k ∈ s then h else m) + ticks (finiteTouch c s k) r

theorem post (s r : Stack) (k : Nat) :
    ticks c h m s (r ++ [k]) = ticks c h m s r +
      (if k ∈ finitePass c r s then h else m) := by
  induction r generalizing s with
  | nil => simp [ticks,finitePass]; by_cases h : k ∈ s <;> simp [h]
  | cons j r ih =>
    simp only [List.cons_append,ticks,ih,Nat.add_assoc]
    rfl

theorem sameTime {s t : Stack} {n : Nat} (same : SameThrough c n s t)
    (r : Stack) (len : r.length ≤ n) : ticks c h m s r = ticks c h m t r := by
  induction r generalizing s t n with
  | nil => rfl
  | cons j r ih =>
    simp only [List.length_cons] at len
    have a : j ∈ s ↔ j ∈ t := same [] j (by simp; omega)
    have b : SameThrough c (n-1) (finiteTouch c s j) (finiteTouch c t j) := by
      intro u k hu; exact same (j::u) k (by simp;omega)
    rw [ticks,ticks,ih b (by omega)]
    by_cases yes : j ∈ t <;> simp [a,yes]

def Near (e x y : Nat) := x ≤ y+e ∧ y ≤ x+e
def Close (e n : Nat) (s t : Stack) := ∀ r : Stack, r.length ≤ n →
  Near (2*e) (ticks c h m s r) (ticks c h m t r)

theorem recover {e n : Nat} (gap : h+2*e < m) {s t : Stack}
    (close : Close c h m e n s t) : SameThrough c n s t := by
  induction n with
  | zero => exact fun _ _ impossible => False.elim (Nat.not_lt_zero _ impossible)
  | succ n ih =>
    have before := ih (fun r l => close r (by omega))
    intro r q small
    have equal := sameTime c h m before r (by omega)
    have b := close (r++[q]) (by simp; omega)
    unfold Near at b
    rw [post,post,equal] at b
    by_cases a : q ∈ finitePass c r s <;> by_cases d : q ∈ finitePass c r t <;>
      simp [a,d] at b ⊢ <;> omega

/-- A code is allowed an arbitrary duration estimator, with a separate
prediction per future sequence. Two distinct valid states still cannot
share that code. Only words up to c accesses need to be compared. -/
theorem minimumTimed {e : Nat} (gap : h+2*e < m) {s t : Stack}
    (hs : Valid c s) (ht : Valid c t) (guess : Stack → Nat)
    (left : ∀ r, r.length ≤ c → Near e (ticks c h m s r) (guess r))
    (right : ∀ r, r.length ≤ c → Near e (ticks c h m t r) (guess r)) :
    s=t := by
  apply (exactDepth hs ht).mp
  apply recover c h m gap
  intro r hr
  have u := left r hr
  have v := right r hr
  unfold Near at *
  omega

theorem sharpDepth (hc : 2 ≤ c) (gap : h < m) :
    ∃ s t, Valid c s ∧ Valid c t ∧
    (∀ r : Stack, r.length < c → ticks c h m s r = ticks c h m t r) ∧
    ¬ (∀ r : Stack, r.length ≤ c → ticks c h m s r = ticks c h m t r) := by
  obtain ⟨s,t,hs,ht,yes,no⟩ := sharp c hc
  refine ⟨s,t,hs,ht,fun r hlen => sameTime c h m yes r (by omega),?_⟩
  intro eq
  apply no
  apply recover c h m (e:=0) (by omega)
  intro r hr
  simp [Near,eq r hr]

/-- Compare the empty state and a singleton, even after an unbounded
number of new accesses. Only the first probe of the original tag can
ever respond differently. -/
theorem oneBit (positive : 0 < c) (k : Nat) (r : Stack) :
    (ticks c h m [] r = ticks c h m [k] r ∨ ticks c h m [] r + h = ticks c h m [k] r + m) ∧
    (k ∉ r → ticks c h m [] r = ticks c h m [k] r) := by
  suffices gen : ∀ v : Stack,
      (ticks c h m [] v.reverse = ticks c h m [k] v.reverse ∨
        ticks c h m [] v.reverse + h = ticks c h m [k] v.reverse + m) ∧
      (k ∉ v.reverse → ticks c h m [] v.reverse = ticks c h m [k] v.reverse) by
    simpa using gen r.reverse
  intro v
  induction v with
  | nil => simp [ticks]
  | cons q v ih =>
    rw [List.reverse_cons,post,post]
    have x := finiteEquivalent c v.reverse (s:=[]) (by simp)
    have y := finiteEquivalent c v.reverse (s:=[k]) (by simp)
    rw [List.take_of_length_le (by simp)] at x
    rw [List.take_of_length_le (by simp;omega),recency,List.take_append] at y
    rw [x,y]
    rw [show pass v.reverse [] = headTags v.reverse from rfl]
    by_cases equal : q ∈ (headTags v.reverse).take c ↔ q ∈ (pass v.reverse [k]).take c
    · rw [recency,List.take_append] at equal
      have eq : (if q ∈ (headTags v.reverse).take c then h else m) =
          (if q ∈ (headTags v.reverse).take c ++ (outside v.reverse [k]).take (c-(headTags v.reverse).length) then h else m) := by
        split <;> split <;> first | rfl | grind
      simp only [eq]
      constructor
      · omega
      · intro hl
        have := ih.2 (fun h0 => hl (by simp [h0]))
        omega
    · rw [recency,List.take_append,List.mem_append] at equal
      have extra : q ∈ (outside v.reverse [k]).take (c-(headTags v.reverse).length) := by
        apply Decidable.byContradiction; intro hn
        exact equal (by simp [hn])
      have qk := List.mem_of_mem_take extra
      simp [outside] at qk
      obtain ⟨eq,no⟩ := qk
      subst q
      have before := ih.2 (by simpa using no)
      have noFirst : k ∉ (headTags v.reverse).take c := by
        intro yes
        have inPast := List.mem_of_mem_take yes
        simp [headMem,no] at inPast
      simp only [List.mem_append,extra,or_true,ite_true,noFirst,ite_false]
      exact ⟨Or.inr (by omega),by simp⟩

/-- The factor of two in the accuracy threshold cannot be improved. -/
theorem sharpNoise (positive : 0 < c) (ordered : h ≤ m) (e : Nat) (large : m ≤ h+2*e) :
    ∃ s t, Valid c s ∧ Valid c t ∧ s ≠ t ∧
      ∃ guess : Stack → Nat, ∀ r,
        Near e (ticks c h m s r) (guess r) ∧ Near e (ticks c h m t r) (guess r) := by
  refine ⟨[],[0],⟨by decide,by simp⟩,⟨by decide,positive⟩,by decide,
    (fun r => ticks c h m [0] r + e),?_⟩
  intro r
  have := (oneBit c h m positive 0 r).1
  simp only [Near]
  omega

theorem nominal : 294+2*69 < 434 ∧ 434 ≤ 294+2*70 := by decide

#print axioms minimumTimed
#print axioms sharpNoise
#print axioms sharpDepth
end LRU

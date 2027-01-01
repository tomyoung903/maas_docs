import Std
namespace Histories
set_option maxHeartbeats 1400000

-- The three positions of preparation q are 3*q, 3*q+1 and 3*q+2.
-- Bounds are nonnegative and expressed in thousandths of one cycle.
abbrev Box := Nat × Nat
abbrev Panel := Array Box
def edge (d : Panel) (i : Nat) : Bool := i+1 < d.size && i%3 < 2
def aside (d : Panel) (i j : Nat) : Bool :=
  i < d.size && j < d.size && (d[i]!.2 < d[j]!.1 || d[j]!.2 < d[i]!.1)

-- A necessary condition even for arbitrary real costs in closed intervals.
-- Additional unobserved states may be dropped when they are never visited.
structure Valid (d : Panel) (k : Nat) (s next : Nat → Nat) : Prop where
  bounded : ∀ i, i < d.size → s i < k
  transition : ∀ i, edge d i = true → s (i+1) = next (s i)
  apart : ∀ i j, aside d i j = true → s i ≠ s j

-- A cost is a rational with common denominator den. Taking den=1
-- gives the exact integer-grid upper witnesses for this dataset.
structure Fits (d : Panel) (k den : Nat) (s next cost : Nat → Nat) : Prop where
  positive : 0 < den
  bounded : ∀ i, i < d.size → s i < k
  transition : ∀ i, edge d i = true → s (i+1) = next (s i)
  low : ∀ i, i < d.size → d[i]!.1 * den ≤ cost (s i)
  high : ∀ i, i < d.size → cost (s i) ≤ d[i]!.2 * den

variable {d : Panel} {k den : Nat} {s next cost : Nat → Nat}
theorem Fits.valid (h : Fits d k den s next cost) : Valid d k s next := by
  refine ⟨h.bounded,h.transition,?_⟩
  intro i j b e
  simp only [aside,Bool.and_eq_true,decide_eq_true_eq,Bool.or_eq_true] at b
  obtain ⟨⟨hi,hj⟩,bad⟩ := b
  rcases bad with a | a
  · have t := Nat.mul_lt_mul_of_pos_right a h.positive
    have p := h.high i hi
    rw [e] at p
    exact (Nat.not_lt.mpr (Nat.le_trans (h.low j hj) p)) t
  · have t := Nat.mul_lt_mul_of_pos_right a h.positive
    have p := h.low i hi
    rw [e] at p
    exact (Nat.not_lt.mpr (Nat.le_trans p (h.high j hj))) t

def clash (d : Panel) : Nat → Nat → Nat → Bool
  | 0, i, j => aside d i j
  | n+1, i, j => aside d i j ||
    (edge d i && edge d j && clash d n (i+1) (j+1))
theorem Valid.conflict (h : Valid d k s next) (n i j : Nat)
    (c : clash d n i j = true) : s i ≠ s j := by
  induction n generalizing i j with
  | zero => exact h.apart i j c
  | succ n ih =>
    simp only [clash,Bool.or_eq_true,Bool.and_eq_true] at c
    rcases c with a | ⟨⟨a,b⟩,g⟩
    · exact h.apart i j a
    · intro e
      exact ih (i+1) (j+1) g (by rw [h.transition i a,h.transition j b,e])

def independent (d : Panel) : List Nat → Bool
  | [] => true
  | i::is => (i < d.size) && is.all (clash d 2 i) && independent d is
theorem Valid.fresh (h : Valid d k s next) (xs : List Nat)
    (c : independent d xs = true) :
    (xs.map s).Nodup ∧ xs.map s ⊆ List.range k := by
  induction xs with
  | nil => simp
  | cons i is ih =>
    simp only [independent,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at c
    obtain ⟨⟨hi,aff⟩,rest⟩ := c
    obtain ⟨nd,sub⟩ := ih rest
    simp only [List.map_cons,List.nodup_cons]
    refine ⟨⟨?_,nd⟩,?_⟩
    · intro bad
      obtain ⟨j,hj,e⟩ := List.mem_map.mp bad
      exact h.conflict 2 i j (aff j hj) e.symm
    · intro u hu
      rcases List.mem_cons.mp hu with rfl | mem
      · exact List.mem_range.mpr (h.bounded i hi)
      · exact sub mem
theorem Valid.lower (h : Valid d k s next) (xs : List Nat)
    (c : independent d xs = true) : xs.length ≤ k := by
  obtain ⟨nd,sub⟩ := h.fresh xs c
  simpa using nd.length_le_of_subset sub

#print axioms Fits.valid
#print axioms Valid.lower
end Histories

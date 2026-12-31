import VectorCycle
/-!
The admission model does not use this file to generate a forecast.
These theorems analyze the particular repeated-footprint hypothesis in it.
-/
namespace VectorEdge
open StackLaw VectorCycle StackLaw.Tree ReadRank

abbrev nominal : Nat := 1036288
def loadLines (a blocks : Nat) := 16 * a * blocks
def storeLines (blocks : Nat) := 16 * blocks
def allLines (a blocks : Nat) := 16 * (a+1) * blocks
def edge (a : Nat) := nominal / (16 * (a+1))
def offChip (a blocks : Nat) :=
  128 * (storeLines blocks + if allLines a blocks ≤ nominal then 0 else loadLines a blocks)

theorem exactEdge (a n : Nat) : allLines a n ≤ nominal ↔ n ≤ edge a := by
  unfold allLines edge
  rw [Nat.mul_comm, Nat.le_div_iff_mul_le (by omega)]

theorem volume (a : Nat) :
    offChip a (edge a + 1) = offChip a (edge a) + 2048 * (a * (edge a + 1) + 1) := by
  unfold offChip
  rw [ite_eq_left ((exactEdge a (edge a)).mpr (Nat.le_refl _)), ite_eq_right (by
    rw [exactEdge]
    omega)]
  unfold loadLines storeLines
  rw [Nat.mul_assoc 16 a]
  omega

theorem values :
    (edge 1 = 32384 ∧ offChip 1 32385 = offChip 1 32384 + 66326528) ∧
    (edge 2 = 21589 ∧ offChip 2 21590 = offChip 2 21589 + 88434688) ∧
    (edge 3 = 16192 ∧ offChip 3 16193 = offChip 3 16192 + 99491840) := by decide +kernel

/-- Even if execution depends on replies, the two complete grids on each side
of the boundary run their all-hit and all-miss histories, respectively. -/
theorem switchAt {α : Type} (a n : Nat) (x y : Program α)
    (dx : (tags x).Nodup) (dy : (tags y).Nodup)
    (safe : onPath (fun _ => tags x) x)
    (nx : (tags x).length = allLines a (edge a))
    (ny : (tags y).length = allLines a (edge a + 1)) :
    result x nominal (n+1) = ideal x ∧ result y nominal (n+1) = miss y := by
  have fits : (tags x).length ≤ nominal := by rw [nx,exactEdge];exact Nat.le_refl _
  have large : nominal < (tags y).length := by
    apply Nat.lt_of_not_ge
    rw [ny]
    exact fun p => Nat.not_succ_le_self _ ((exactEdge _ _).mp p)
  exact ⟨(hot x dx fits safe n).1,(thrash y dy large (n+1)).1⟩

/- Given an admissible set of outputs for each case, can any single cache
capacity make all cases pass? The two bits can refer to any test of that
case's all-hit or all-miss result, including an error-bound test. -/
structure Need where
  lines : Nat
  hotOK : Bool
  coldOK : Bool
  deriving Repr

def valid (c : Nat) (r : Need) : Prop :=
  (if r.lines ≤ c then r.hotOK else r.coldOK) = true
def lower (r : Need) := if r.coldOK then 0 else r.lines
def base : List Need → Nat
  | [] => 0
  | r :: rs => max (lower r) (base rs)

theorem below (x : Need) (xs : List Need) (p : x ∈ xs) : lower x ≤ base xs := by
  induction xs with
  | nil => cases p
  | cons a xs ih =>
    rw [List.mem_cons] at p
    rw [base]
    rcases p with rfl|p
    · exact Nat.le_max_left _ _
    · exact Nat.le_trans (ih p) (Nat.le_max_right _ _)

theorem least (xs : List Need) (c : Nat) (p : ∀ x ∈ xs, valid c x) : base xs ≤ c := by
  induction xs with
  | nil => simp [base]
  | cons x xs ih =>
    have a := p x (by simp)
    have b := ih (fun y h => p y (List.mem_cons_of_mem _ h))
    rw [base]
    refine Nat.max_le.mpr ⟨?_, b⟩
    unfold lower
    split
    · omega
    · unfold valid at a
      split at a <;> first | contradiction | omega

theorem fromSmall (xs : List Need) (c : Nat) (h : base xs ≤ c)
    (x : Need) (hx : x ∈ xs) (u : c < x.lines) : valid c x := by
  have b := below x xs hx
  unfold lower at b
  unfold valid
  rw [ite_eq_right (by omega)]
  split at b <;> first | assumption | omega

theorem pairTest (xs : List Need) :
    (∃ c : Nat, ∀ r ∈ xs, valid c r) ↔
    ∀ x ∈ xs, ∀ y ∈ xs, ∃ c, valid c x ∧ valid c y := by
  constructor
  · rintro ⟨c,p⟩ x hx y hy
    exact ⟨c,p x hx,p y hy⟩
  intro pairs
  refine ⟨base xs, fun x hx => ?_⟩
  by_cases h : base xs < x.lines
  · exact fromSmall xs _ (Nat.le_refl _) x hx h
  unfold valid
  rw [ite_eq_left (Nat.le_of_not_gt h)]
  apply Classical.byContradiction
  intro wrong
  have hs : x.lines > 0 := by
    obtain ⟨c,a,_⟩ := pairs x hx x hx
    unfold valid at a
    split at a <;> first | contradiction | omega
  have all : ∀ y ∈ xs, lower y ≤ x.lines-1 := by
    intro y hy
    obtain ⟨c,a,b⟩ := pairs x hx y hy
    have l : c < x.lines := by
      unfold valid at a
      split at a <;> first | contradiction | omega
    unfold lower
    split
    · omega
    · unfold valid at b
      split at b <;> first | contradiction | omega
  have ub : base xs ≤ x.lines-1 := by
    clear h pairs hx
    induction xs with
    | nil => simp [base]
    | cons y ys ih =>
      have p := all y (by simp)
      have q := ih (fun z h => all z (by simp [h]))
      rw [base]
      refine Nat.max_le.mpr ⟨?_, q⟩
      exact p
  omega

theorem unknownCapacity {α : Type} (p : Program α) (allowed : α → Bool)
    (d : (tags p).Nodup) (legal : onPath (fun _ => tags p) p) (c n : Nat) :
    allowed (result p c (n+1)) = true ↔
    valid c ⟨(tags p).length, allowed (ideal p), allowed (miss p)⟩ := by
  rw [classify p d legal]
  simp only [valid]
  split <;> simp

#print axioms volume
#print axioms values
#print axioms switchAt
#print axioms pairTest
#print axioms unknownCapacity
end VectorEdge

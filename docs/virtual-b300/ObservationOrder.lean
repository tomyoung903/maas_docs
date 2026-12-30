import Std
/-!
When do the existing synchronization edges imply a prior observation
without adding a new scheduling rule? Every edge points from the
dependent event to a strictly earlier prerequisite. Ties are permitted
only for events with no precedence relation.
-/
namespace ObservationOrder
variable {α : Type} (edge : α → α → Prop)
inductive Before : α → α → Prop
 | step {x y} (h : edge x y) : Before x y
 | trans {x y z} (p : Before x y) (q : Before y z) : Before x z

def Ordered (time : α → Nat) := ∀ x y, edge x y → time y < time x
variable {edge} {x y : α} {time : α → Nat}
theorem strict (h : Ordered edge time) (p : Before edge x y) : time y < time x := by
  induction p with
  | step h' => exact h _ _ h'
  | trans _ _ a b => exact Nat.lt_trans b a

def Always (edge : α → α → Prop) (observe : α → Prop) (x : α) :=
  ∀ schedule : α → Nat, Ordered edge schedule → ∃ y, observe y ∧ schedule y < schedule x

-- Preserve the entire past of the arrival, including the event itself.
-- Move every other event to a time strictly later than this arrival.
def past (edge : α → α → Prop) (x y : α) := y = x ∨ Before edge x y
theorem closed {z : α} (q : past edge x y) (p : edge y z) : past edge x z := by
  right
  rcases q with rfl|a
  · exact .step p
  · exact .trans a (.step p)

theorem necessary {observe : α → Prop} (h : Ordered edge time) (need : Always edge observe x) :
    ∃ y, observe y ∧ Before edge x y := by
  classical
  let t (y : α) := if past edge x y then time y else time y + time x + 1
  have ok : Ordered edge t := by
    intro a b e
    have smaller := h a b e
    by_cases p : past edge x a
    · simpa [t,p,closed p e] using smaller
    · by_cases q : past edge x b
      · simp only [t,ite_eq_right p,ite_eq_left q];omega
      · simp only [t,ite_eq_right p,ite_eq_right q];omega
  obtain ⟨a,seen,early⟩ := need t ok
  have eq : t x = time x := by
    have p : past edge x x := Or.inl rfl
    simp [t,p]
  refine ⟨a,seen,?_⟩
  by_cases p : past edge x a
  · rcases p with rfl|b
    · exact False.elim (Nat.lt_irrefl _ early)
    · exact b
  · rw [eq] at early
    simp only [t,ite_eq_right p] at early
    omega

theorem criterion (observe : α → Prop) (x : α) (h : Ordered edge time) :
    Always edge observe x ↔ ∃ y, observe y ∧ Before edge x y := by
  refine ⟨necessary h,?_⟩
  rintro ⟨y,o,p⟩ t legal
  exact ⟨y,o,strict legal p⟩

-- One extra test does not enforce a dependency when another warp can
-- arrive first. Only the path from the test to the arrival matters.
#print axioms criterion
end ObservationOrder

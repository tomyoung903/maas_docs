import Std
/-!
A group with N slots numbered 0,...,N-1. A request chooses K slots
in ascending order from the currently free set. It may be sent to any
group. Completion order inside or between groups is unrestricted.
The model's clock is absent. These are statements about placement.
-/
namespace SlotReuse
abbrev State := Nat → Prop
abbrev Pick := Nat → Nat

-- Availability depends only on the initial bundle index. Slots at the
-- right edge beyond N are never selectable, even if their color is free.
def whole (k : Nat) (s : State) : Prop := ∀ x y, x/k = y/k → (s x ↔ s y)

/-- At each rank choose the least free slot above the previous rank. -/
structure First (n k : Nat) (s : State) (p : Pick) : Prop where
  inside : ∀ i, i < k → p i < n
  free : ∀ i, i < k → s (p i)
  head : ∀ x, x < n → s x → p 0 ≤ x
  strict : ∀ j, j+1 < k → p j < p (j+1)
  next : ∀ j, j+1 < k → ∀ x, x < n → s x → p j < x → p (j+1) ≤ x

theorem base {n k : Nat} (pos : 0 < k) {s : State} {p : Pick}
    (v : whole k s) (h : First n k s p) : p 0 = k*(p 0/k) := by
  have lo := Nat.mul_div_le (p 0) k
  have eq : k*(p 0/k)/k = p 0/k := Nat.mul_div_cancel_left _ pos
  have hi := h.head _ (Nat.lt_of_le_of_lt lo (h.inside _ pos))
    ((v _ _ eq.symm).mp (h.free _ pos))
  omega

theorem aligned {n k : Nat} (pos : 0 < k) {s : State} {p : Pick}
    (v : whole k s) (h : First n k s p) :
    ∀ i, i < k → p i = k*(p 0/k)+i := by
  intro i
  induction i with
  | zero => intro; simpa using base pos v h
  | succ j ih =>
    intro jlt
    have prev := ih (by omega)
    have lt := h.strict j jlt
    let x := k*(p 0/k)+(j+1)
    have bound : x < n := by
      have := h.inside _ jlt
      unfold x
      omega
    have eq : x/k = p 0/k := by
      unfold x
      rw [Nat.add_comm,Nat.add_mul_div_left _ _ pos,Nat.div_eq_of_lt jlt,Nat.zero_add]
    have ready := (v _ _ eq.symm).mp (h.free _ pos)
    have hi := h.next j jlt x bound ready (by unfold x; omega)
    unfold x at hi
    omega

def owns (k : Nat) (p : Pick) (x : Nat) := ∃ i, i < k ∧ p i = x

theorem exactly {n k : Nat} (pos : 0 < k) {s : State} {p : Pick}
    (v : whole k s) (h : First n k s p) (x : Nat) :
    owns k p x ↔ x/k = p 0/k := by
  constructor
  · rintro ⟨i,hi,rfl⟩
    rw [aligned pos v h i hi,Nat.add_comm,Nat.add_mul_div_left _ _ pos,
        Nat.div_eq_of_lt hi,Nat.zero_add]
  · intro eq
    refine ⟨x%k,Nat.mod_lt _ pos,?_⟩
    rw [aligned pos v h _ (Nat.mod_lt x pos),← eq]
    exact Nat.div_add_mod x k

-- 'paid' is a previously granted bundle. Even releasing an arbitrary
-- aligned bundle is allowed. This includes all legal atomic completions.
inductive Reach (n k : Nat) : State → Prop
  | initial : Reach n k (fun _ => True)
  | grant {s : State} {p : Pick} (old : Reach n k s) (h : First n k s p) :
      Reach n k (fun x => s x ∧ ¬ owns k p x)
  | release {s : State} (old : Reach n k s) (paid : Nat) :
      Reach n k (fun x => s x ∨ x/k = paid)

theorem invariant {n k : Nat} (pos : 0 < k) {s : State} (r : Reach n k s) :
    whole k s := by
  induction r with
  | initial => exact fun _ _ _ => Iff.rfl
  | grant old h ih =>
    intro x y eq
    dsimp only
    rw [exactly pos ih h x,exactly pos ih h y,ih x y eq,eq]
  | release old paid ih =>
    intro x y eq
    dsimp only
    rw [ih x y eq,eq]

theorem any_grant {n k : Nat} (pos : 0 < k) {s : State} {p : Pick}
    (r : Reach n k s) (h : First n k s p) :
    ∀ i, i < k → p i = k*(p 0/k)+i := aligned pos (invariant pos r) h

theorem cannot_mix {n k : Nat} (pos : 0 < k) {s : State} {p : Pick}
    (r : Reach n k s) (h : First n k s p) {u v : Nat}
    (a : owns k p u) (b : owns k p v) : u/k = v/k :=
  ((exactly pos (invariant pos r) h u).mp a).trans
    ((exactly pos (invariant pos r) h v).mp b).symm

#print axioms any_grant
#print axioms cannot_mix
end SlotReuse

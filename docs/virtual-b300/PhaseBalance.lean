import Std
/-!
A single primary barrier generation. Model the transaction count as
a signed integer. The release predicate tests two equalities. We do
not require credits to arrive after the matching expectation. A
separate expectation must be protected by a later counted arrival.
-/
namespace PhaseBalance
structure Op where
  arrive : Nat
  expect : Nat
  credit : Nat
  deriving Repr, DecidableEq
abbrev Batch := List Op
def count (xs : Batch) := (xs.map Op.arrive).sum
def billed (xs : Batch) := (xs.map Op.expect).sum
def paid (xs : Batch) := (xs.map Op.credit).sum
def tx (xs : Batch) : Int := (billed xs : Int) - paid xs
def opens (n : Nat) (xs : Batch) := count xs = n ∧ tx xs = 0
def nontrivial (xs : Batch) := ∀ x ∈ xs, 0 < x.arrive+x.expect+x.credit
def reserved (xs : Batch) := count xs = 0 → billed xs = 0
variable {a b : Batch} {n : Nat}

theorem totals (xs ys : Batch) :
    count (xs++ys) = count xs + count ys ∧ billed (xs++ys) = billed xs + billed ys ∧
    paid (xs++ys) = paid xs + paid ys := by
  simp [count,billed,paid]
theorem remaining (full : opens n (a++b)) :
    count a ≤ n ∧ (n-count a = count b) ∧ tx a = -tx b := by
  have h := totals a b
  unfold opens tx at *
  omega

theorem exact (full : opens n (a++b)) :
    opens n a ↔ count b = 0 ∧ paid b = billed b := by
  have := remaining full
  unfold opens tx at *
  constructor <;> intro <;> constructor <;> omega

theorem no_zero {s : Batch} (pos : nontrivial s) (zero : count s+billed s+paid s = 0) :
    s = [] := by
  cases s with
  | nil => rfl
  | cons x xs =>
    have t := pos x (by simp)
    simp only [count,billed,paid,List.map_cons,List.sum_cons] at zero
    omega

theorem last (full : opens n (a++b)) (pos : nontrivial b) (cover : reserved b) :
    opens n a ↔ b = [] := by
  rw [exact full]
  constructor
  · rintro ⟨u,v⟩
    have := cover u
    exact no_zero pos (by omega)
  · rintro rfl; simp [count,paid,billed]

theorem reservation {s : Batch}
    (paired : ∀ x ∈ s, 0 < x.expect → ∃ y ∈ s, 0 < y.arrive) :
    reserved s := by
  have one : ∀ y ∈ s, y.arrive ≤ count s := by
    intro y hy
    obtain ⟨l,r,eq⟩ := List.append_of_mem hy
    subst s
    simp only [count,List.map_append,List.map_cons,List.sum_append,List.sum_cons]
    omega
  intro h
  have clean : ∀ x ∈ s, x.expect = 0 := by
    intro x hx
    by_cases pos : 0 < x.expect
    · obtain ⟨y,hy,up⟩ := paired x hx pos
      have := one y hy
      omega
    · omega
  clear one h paired
  induction s with
  | nil => rfl
  | cons x xs ih =>
    have first := clean x (by simp)
    have after := ih (fun y hy => clean y (by simp [hy]))
    simp [billed] at after ⊢
    exact ⟨first,after⟩

theorem signed_bound {m : Nat} (full : opens n (a++b)) (bound : billed (a++b) ≤ m) :
    -(m : Int) ≤ tx a ∧ tx a ≤ m := by
  have h := totals a b
  unfold opens tx at *
  omega

-- The list below has balanced totals but an unprotected expectation.
-- The counted arrival alone can release too early.
theorem premature :
    opens 32 [⟨32,0,0⟩] ∧ opens 32 [⟨32,0,0⟩,⟨0,32,0⟩,⟨0,0,32⟩] ∧
    ¬ reserved [⟨0,32,0⟩,⟨0,0,32⟩] := by
  simp [opens,tx,billed,paid,count,reserved]

-- A credit before its expectation can make the signed balance negative
-- without enabling a release. A counted arrival is still outstanding.
theorem signed_example :
    tx [⟨0,0,16384⟩] = -16384 ∧ ¬ opens 1 [⟨0,0,16384⟩] ∧
    opens 1 [⟨0,0,16384⟩,⟨1,32768,0⟩,⟨0,0,16384⟩] := by
  simp [opens,tx,billed,paid,count]

#print axioms last
#print axioms exact
#print axioms signed_bound
#print axioms reservation
#print axioms premature
end PhaseBalance

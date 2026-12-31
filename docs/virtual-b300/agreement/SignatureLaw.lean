import Std
/-!
The recorded responses are equality classes within one test. A column
holds all 394 six-bit classes for one rule and one observable. No
assumption of digest injectivity is made. Grants and reservations below
refer to the recorded signatures, not the original byte strings.
-/
namespace Signatures

structure Column where
  a : Nat
  b : Nat
  c : Nat
  d : Nat
  e : Nat
  f : Nat
abbrev Code := Bool × Bool × Bool × Bool × Bool × Bool
def Column.read (p : Column) (i : Nat) : Code :=
  (p.a.testBit i,p.b.testBit i,p.c.testBit i,
   p.d.testBit i,p.e.testBit i,p.f.testBit i)
def changed (p q : Column) :=
  (p.a ^^^ q.a) ||| (p.b ^^^ q.b) ||| (p.c ^^^ q.c) |||
  (p.d ^^^ q.d) ||| (p.e ^^^ q.e) ||| (p.f ^^^ q.f)
private theorem off (a b : Bool) : (a ^^ b) = false ↔ a = b := by cases a <;> cases b <;> decide
theorem change_false (p q : Column) (i : Nat) :
    (changed p q).testBit i = false ↔ p.read i = q.read i := by
  simp only [changed, Nat.testBit_or, Nat.testBit_xor, Bool.or_eq_false_iff, off,
    Column.read, Prod.mk.injEq, and_assoc]
theorem change_true (p q : Column) (i : Nat) :
    (changed p q).testBit i = true ↔ p.read i ≠ q.read i := by
  rw [Ne, ← change_false]
  cases (changed p q).testBit i <;> decide
theorem change_symm (p q : Column) : changed p q = changed q p := by
  apply Nat.eq_of_testBit_eq
  intro i
  rw [Bool.eq_iff_iff, change_true, change_true, ne_comm]

structure View (α : Type) where
  ticks : α
  ns : α
  choices : α
  grants : α
  locks : α
def delta (p q : View Column) : View Nat :=
  ⟨changed p.ticks q.ticks, changed p.ns q.ns, changed p.choices q.choices,
   changed p.grants q.grants, changed p.locks q.locks⟩
theorem delta_symm (p q : View Column) : delta p q = delta q p := by
  simp only [delta]; rw [change_symm p.ticks, change_symm p.ns, change_symm p.choices,
    change_symm p.grants, change_symm p.locks]
def pairs : List (View Column) → List (View Nat)
  | [] => []
  | p::rest => rest.map (delta p) ++ pairs rest
theorem pair_mem {xs : List (View Column)} {p q : View Column}
    (hp : p ∈ xs) (hq : q ∈ xs) (hne : p ≠ q) : delta p q ∈ pairs xs := by
  induction xs with
  | nil => simp at hp
  | cons r rs ih =>
    simp only [List.mem_cons] at hp hq
    rw [pairs,List.mem_append]
    rcases hp with h|h <;> rcases hq with g|g
    · exact (hne (h.trans g.symm)).elim
    · exact .inl (List.mem_map.mpr ⟨q,g,by rw [h]⟩)
    · exact .inl (List.mem_map.mpr ⟨p,h,by rw [g,delta_symm]⟩)
    · exact .inr (ih h g)

def matching (m : View Bool) (p q : View Column) (i : Nat) : Prop :=
  (m.ticks → p.ticks.read i = q.ticks.read i) ∧
  (m.ns → p.ns.read i = q.ns.read i) ∧
  (m.choices → p.choices.read i = q.choices.read i) ∧
  (m.grants → p.grants.read i = q.grants.read i) ∧
  (m.locks → p.locks.read i = q.locks.read i)
def sameHistory (p q : View Column) (i : Nat) :=
  p.choices.read i = q.choices.read i ∧
  p.grants.read i = q.grants.read i ∧ p.locks.read i = q.locks.read i
def sufficient (xs : List (View Column)) (m : View Bool) :=
  ∀ p ∈ xs, ∀ q ∈ xs, ∀ i < 394, matching m p q i → sameHistory p q i

def test (d : View Nat) : Bool :=
  (d.choices ||| d.grants ||| d.locks) == (d.grants ||| d.locks)
theorem enough {xs : List (View Column)} (ht : (pairs xs).all test = true)
    {m : View Bool} (hg : m.grants) (hl : m.locks) : sufficient xs m := by
  intro p hp q hq i _ h
  have g := h.2.2.2.1 hg
  have l := h.2.2.2.2 hl
  refine ⟨?_, g, l⟩
  by_cases e : p = q
  · rw [e]
  have c := List.all_eq_true.mp ht _ (pair_mem hp hq e)
  have eq := congrArg (fun n : Nat => n.testBit i) (beq_iff_eq.mp (show
      ((delta p q).choices ||| (delta p q).grants ||| (delta p q).locks) ==
      ((delta p q).grants ||| (delta p q).locks) from c))
  simp only [delta, Nat.testBit_or, (change_false _ _ i).mpr g, (change_false _ _ i).mpr l,
    Bool.or_false] at eq
  exact (change_false _ _ _).mp eq

theorem need_grants {xs : List (View Column)} {m : View Bool} (h : sufficient xs m)
    {p q : View Column} (hp : p ∈ xs) (hq : q ∈ xs) {i : Nat} (hi : i < 394)
    (ht : p.ticks.read i = q.ticks.read i) (hn : p.ns.read i = q.ns.read i)
    (hc : p.choices.read i = q.choices.read i) (hl : p.locks.read i = q.locks.read i)
    (hg : p.grants.read i ≠ q.grants.read i) : m.grants := by
  apply Classical.byContradiction
  intro x
  exact hg (h p hp q hq i hi ⟨fun _ => ht,fun _ => hn,fun _ => hc,fun y => (x y).elim,fun _ => hl⟩).2.1
theorem need_locks {xs : List (View Column)} {m : View Bool} (h : sufficient xs m)
    {p q : View Column} (hp : p ∈ xs) (hq : q ∈ xs) {i : Nat} (hi : i < 394)
    (ht : p.ticks.read i = q.ticks.read i) (hn : p.ns.read i = q.ns.read i)
    (hc : p.choices.read i = q.choices.read i) (hg : p.grants.read i = q.grants.read i)
    (hl : p.locks.read i ≠ q.locks.read i) : m.locks := by
  apply Classical.byContradiction
  intro x
  exact hl (h p hp q hq i hi ⟨fun _ => ht,fun _ => hn,fun _ => hc,fun _ => hg,fun y => (x y).elim⟩).2.2

end Signatures
#print axioms Signatures.enough
#print axioms Signatures.need_grants
#print axioms Signatures.need_locks

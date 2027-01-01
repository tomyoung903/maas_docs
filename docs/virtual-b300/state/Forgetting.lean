import ScenarioCodes
/-!
A summary collision on identical and disjoint sweeps forces one response
to serve both. The decoder may depend arbitrarily on the entire target
description. Count programs that definitely cannot be answered in this model.
No timing sample is certified as a statement about future hardware behavior.
-/
namespace ScenarioCodes.Forgetting

def pairKeys := [(14,15),(17,18),(20,21)]
def key (i : Nat) : Nat := if i = 15 ∨ i = 18 ∨ i = 21 then i-1 else i
def forgets (f : Nat → Nat) := ∀ i j, key i = key j → f i = f j

def conflict (g : Group) (d e : Nat) (ij : Nat × Nat) : Bool :=
  match g[ij.1]?,g[ij.2]? with
  | some a,some b =>
    decide (key a.key = key b.key ∧
      ((d+e)*b.hi < (d-e)*a.lo ∨ (d+e)*a.hi < (d-e)*b.lo))
  | _,_ => false

def witness (d e : Nat) (g : Group) : Bool :=
  pairKeys.any (conflict g d e)

theorem refute {g : Group} {d e : Nat} {f : Nat → Nat}
    (h : witness d e g = true) (weak : forgets f) :
    ¬Realizable g f d e := by
  intro yes
  obtain ⟨ij,_,bad⟩ := List.any_eq_true.mp h
  unfold conflict at bad
  split at bad
  · rename_i a b ha hb
    have ia := List.mem_of_getElem? ha
    have ib := List.mem_of_getElem? hb
    obtain ⟨keys,one|two⟩ := of_decide_eq_true bad
    · exact Nat.not_le_of_gt one ((necessary yes) a ia b ib (weak _ _ keys))
    · exact Nat.not_le_of_gt two ((necessary yes) b ib a ia (weak _ _ keys.symm))
  · contradiction

def failures (d e : Nat) (s : Table) := s.filter (witness d e)

theorem subpanel (d e : Nat) (s : Table) :
    (failures d e s).Sublist s ∧
    ∀ g ∈ failures d e s, ∀ f, forgets f → ¬Realizable g f d e := by
  refine ⟨List.filter_sublist,?_⟩
  intro g h f coarsens
  exact refute (List.mem_filter.mp h).2 coarsens

def count (d e : Nat) (s : Table) := (failures d e s).length

theorem count_append (d e : Nat) (a b : Table) :
    count d e (a++b) = count d e a + count d e b := by
  simp [count,failures]

def number (s : Table) (e : Nat) := count 100 e s

theorem joined (a b : Table) (e : Nat) :
    number (a++b) e = number a e + number b e := count_append _ _ _ _

/-- The warmup and final sweep are identical. If a prediction rule is a
    function of the target, both sweep sizes, and the final kernel only,
    it must agree on indices 14/15, 17/18, 20/21. -/
theorem equalPairs {f : Nat → Nat} (a : f 14 = f 15) (b : f 17 = f 18)
    (c : f 20 = f 21) : forgets f := by
  intro i j eq
  suffices h : ∀ k, f k = f (key k) by rw [h i,h j,eq]
  intro k
  unfold key
  split
  · rename_i h
    rcases h with rfl|rfl|rfl
    · exact a.symm
    · exact b.symm
    · exact c.symm
  · rfl

#print axioms refute
#print axioms subpanel
#print axioms equalPairs
end ScenarioCodes.Forgetting

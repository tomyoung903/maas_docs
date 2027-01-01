import Placement
import Keep2367D294
import Keep2367D434
import Keep2368D294
import Keep2368D434
/-!
The exact clock can retain the same 118 of the original 3,408 store
inequalities across both grid sizes and either delay. The family is
least under inclusion among subsets of those particular inequalities.
-/
namespace Inversion.Placement.Reduction
open Pulse
set_option maxHeartbeats 4000000
set_option maxRecDepth 65536

def early := List.range' 2951 89
def longA := List.range' 2947 35 ++ List.range' 3160 25
def longB := List.range' 2948 34 ++ List.range' 3160 25
def common := List.range' 2947 93 ++ List.range' 3160 25

theorem sizes :
    early.Nodup ∧ early.length = 89 ∧
    longA.Nodup ∧ longA.length = 60 ∧
    longB.Nodup ∧ longB.length = 59 ∧
    common.Nodup ∧ common.length = 118 := by decide +kernel

theorem runs :
    Essential2367D294.keep = early ∧ Essential2368D294.keep = early ∧
    Essential2367D434.keep = longA ∧ Essential2368D434.keep = longB := by decide +kernel

theorem interval (a b t : Nat) : t ∈ List.range' a b ↔ a ≤ t ∧ t < a+b := by
  rw [List.mem_range']
  constructor
  · rintro ⟨i,h,e⟩;omega
  · intro h;exact ⟨t-a,by omega,by omega⟩

theorem combined (t : Nat) :
    t ∈ common ↔ t ∈ early ∨ t ∈ longA ∨ t ∈ longB := by
  simp only [common,early,longA,longB,List.mem_append,interval]
  omega

def shared (S : Nat → Prop) :=
  ∀ n q, fits n → selectedPlan q → precise n q S

theorem fourCases (S : Nat → Prop) :
    shared S ↔ (∀ t ∈ early, S t) ∧ (∀ t ∈ longA, S t) ∧ (∀ t ∈ longB, S t) := by
  have a := Keep2367D294.smallest S
  have b := Keep2367D434.smallest S
  have c := Keep2368D294.smallest S
  have d := Keep2368D434.smallest S
  rw [runs.1] at a
  rw [runs.2.1] at c
  rw [runs.2.2.1] at b
  rw [runs.2.2.2] at d
  constructor
  · intro h
    exact ⟨a.mp (h _ _ (Or.inl rfl) (Or.inl rfl)),
      b.mp (h _ _ (Or.inl rfl) (Or.inr rfl)),
      d.mp (h _ _ (Or.inr rfl) (Or.inr rfl))⟩
  · rintro ⟨e,f,g⟩ n q hn hq
    rcases hn with i|i <;> rcases hq with j|j <;> subst n <;> subst q
    · exact a.mpr e
    · exact b.mpr f
    · exact c.mpr e
    · exact d.mpr g

theorem optimal (S : Nat → Prop) : shared S ↔ ∀ t ∈ common, S t := by
  rw [fourCases]
  constructor
  · rintro ⟨a,b,c⟩ t ht
    rcases (combined t).mp ht with x|x|x
    · exact a t x
    · exact b t x
    · exact c t x
  · intro k
    exact ⟨fun t h => k t ((combined t).mpr (Or.inl h)),
      fun t h => k t ((combined t).mpr (Or.inr (Or.inl h))),
      fun t h => k t ((combined t).mpr (Or.inr (Or.inr h)))⟩

theorem only118 : shared (keepOnly common) := (optimal _).mpr fun _ h => h

theorem atLeast118 (K : List Nat) (h : shared (keepOnly K)) : 118 ≤ K.length := by
  have sub : common ⊆ K := fun {t} ht => (optimal _).mp h t ht
  have len := List.Nodup.length_le_of_subset sizes.2.2.2.2.2.2.1 sub
  rwa [sizes.2.2.2.2.2.2.2] at len

#print axioms sizes
#print axioms runs
#print axioms optimal
#print axioms only118
#print axioms atLeast118
end Inversion.Placement.Reduction

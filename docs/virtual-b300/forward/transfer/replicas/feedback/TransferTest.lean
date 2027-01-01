import TransferData
/-!
The case labeled initial can use the empty-cache first launch.
The case labeled later keeps the same initialization and excludes
the first launch from observation. Both compare the same 15 jobs.
-/
namespace TransferTrial
open Discriminator Lean.Grind Std
variable {R : Type} [Field R] [LE R] [LT R] [LawfulOrderLT R] [IsLinearOrder R]
    [OrderedRing R] [IsCharP R 0]

set_option maxHeartbeats 2200000
attribute [local instance] Semiring.natCast Ring.intCast

theorem starters (L W E : R) (hl : 0 < L) (hw : 0 ≤ W) (he : 0 ≤ E) :
   (compatible study L W E ↔ 9824*L ≤ 43010*W + 4*E) ∧
   (compatible initial.trio L W E ↔ compatible study L W E) ∧
   (bivalent study L W E ↔ 9712*L ≤ 43122*W + 4*E) ∧
   (compatible initial.pair L W E ↔ bivalent study L W E) := by
  have a := full _ _ initial.withAll.1 initial.withAll.2 L W E hl hw he
  have b := full _ _ initial.withThree.1 initial.withThree.2 L W E hl hw he
  have c := full _ _ initial.withTwo.1 initial.withTwo.2 L W E hl hw he
  have d := twoSharp _ _ initial.cover initial.chosen L W E hl hw he
  refine ⟨a.trans ?_,b.trans a.symm,d.trans ?_,c.trans d.symm⟩ <;>
    simp only [initial.limit,initial.duo,Bill.ok,Semiring.natCast_eq_ofNat] <;> grind

theorem subsequent (L W E : R) (hl : 0 < L) (hw : 0 ≤ W) (he : 0 ≤ E) :
   (compatible repeats L W E ↔ 1467*L ≤ 43602*W + 4*E) ∧
   (compatible later.trio L W E ↔ compatible repeats L W E) ∧
   (bivalent repeats L W E ↔ 1371*L ≤ 43698*W + 4*E) ∧
   (compatible later.pair L W E ↔ bivalent repeats L W E) := by
  have a := full _ _ later.withAll.1 later.withAll.2 L W E hl hw he
  have b := full _ _ later.withThree.1 later.withThree.2 L W E hl hw he
  have c := full _ _ later.withTwo.1 later.withTwo.2 L W E hl hw he
  have d := twoSharp _ _ later.cover later.chosen L W E hl hw he
  refine ⟨a.trans ?_,b.trans a.symm,d.trans ?_,c.trans d.symm⟩ <;>
    simp only [later.limit,later.duo,Bill.ok,Semiring.natCast_eq_ofNat] <;> grind

-- There are settings where three readings separate the two models
-- and no single prechosen pair can do so.
theorem strict (L : R) (hl : 0 < L) :
    (bivalent study L 0 (2428*L) ∧ ¬compatible initial.trio L 0 (2428*L)) ∧
    (bivalent repeats L 0 (343*L) ∧ ¬compatible later.trio L 0 (343*L)) := by
  have a := starters L 0 (2428*L) hl (by grind) (by grind)
  have b := subsequent L 0 (343*L) hl (by grind) (by grind)
  grind

#print axioms starters
#print axioms subsequent
#print axioms strict
end TransferTrial

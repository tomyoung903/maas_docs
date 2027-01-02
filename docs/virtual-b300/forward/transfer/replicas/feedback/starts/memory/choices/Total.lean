import Complete
import Mass
namespace Observations.Trials
set_option maxHeartbeats 600000000
set_option maxRecDepth 40000

def visit : Picks := [12,13,14,22,19,15,20,17,16,23,18,21,0,1,2,3,4,5,6,7,8,9,10,11]
theorem exactOrder : visit.Nodup ∧ visit ⊆ allCalls ∧ allCalls ⊆ visit := by decide

theorem seedNumber (z : Nat) :
    weight z visit (Retains book seeds) = count z visit (baseList.map Loss.gone) := by
  refine Eq.trans (replaceWeight ?_ z) (countCorrect z exactOrder.1 _)
  intro m s
  exact (everySeedSet (s.trans exactOrder.2.1)).trans asClauses

theorem mixedNumber (z : Nat) :
    weight z visit (Retains book both) = count z visit (extraList.map Loss.gone) := by
  refine Eq.trans (replaceWeight ?_ z) (countCorrect z exactOrder.1 _)
  intro m s
  exact (everyMixedSet (s.trans exactOrder.2.1)).trans asClauses

theorem seedCount : weight 1 visit (Retains book seeds) = 4809561 := by
  rw [seedNumber]
  decide +kernel
#print axioms seedCount

theorem mixedCount : weight 1 visit (Retains book both) = 4120155 := by
  rw [mixedNumber]
  decide +kernel
#print axioms mixedCount
end Observations.Trials

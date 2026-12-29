import Budget
import SwGrid304
import SwGrid320
import SwGrid480
import SwGrid736
import SwGrid912
import SwGrid1040
import SwGrid1072
import SwGrid1120
import SwGrid1168
import SwGrid1200
import SwGrid1392
import SwGrid1584
import SwGrid1968
import SwGrid2032
import SwGrid2064
import SwGrid2192
import SwGrid2336
import SwGrid2832
import SwGrid3424
import SwGrid3808
import SwGrid4016
import SwGrid4160
import SwGrid4400
import SwGrid4992
import SwGrid5520
import SwGrid6000
import SwGrid6528
import SwGrid7280
import SwGrid7504
import SwGrid7808
import SwGrid8080

namespace Swi
/-! This closing theorem uses one native_decide premise per concrete trace.
    The arithmetic lower bounds have no compiler trust premises. -/
def attained (n : Nat) := ∃ table r,
  replay n table true = .ok r ∧ r.done = floorTicks n ∧
    ∀ stop, Projection n stop → r.done ≤ stop

def suite := (Budget.book.filter fun r => r.code == .swiglu).map Budget.Row.blocks

set_option maxRecDepth 9000
set_option maxHeartbeats 4000000

theorem sizes : suite = [304, 320, 480, 736, 912, 1040, 1072, 1120, 1168, 1200, 1392, 1584, 1968, 2032, 2064, 2192, 2336, 2832, 3424, 3808, 4016, 4160, 4400, 4992, 5520, 6000, 6528, 7280, 7504, 7808, 8080] := by decide +kernel

theorem allAttained : ∀ n ∈ suite, attained n := by
  rw [sizes]
  simp only [List.forall_mem_cons]
  exact ⟨⟨input304,optimum304⟩,
    ⟨input320,optimum320⟩,
    ⟨input480,optimum480⟩,
    ⟨input736,optimum736⟩,
    ⟨input912,optimum912⟩,
    ⟨input1040,optimum1040⟩,
    ⟨input1072,optimum1072⟩,
    ⟨input1120,optimum1120⟩,
    ⟨input1168,optimum1168⟩,
    ⟨input1200,optimum1200⟩,
    ⟨input1392,optimum1392⟩,
    ⟨input1584,optimum1584⟩,
    ⟨input1968,optimum1968⟩,
    ⟨input2032,optimum2032⟩,
    ⟨input2064,optimum2064⟩,
    ⟨input2192,optimum2192⟩,
    ⟨input2336,optimum2336⟩,
    ⟨input2832,optimum2832⟩,
    ⟨input3424,optimum3424⟩,
    ⟨input3808,optimum3808⟩,
    ⟨input4016,optimum4016⟩,
    ⟨input4160,optimum4160⟩,
    ⟨input4400,optimum4400⟩,
    ⟨input4992,optimum4992⟩,
    ⟨input5520,optimum5520⟩,
    ⟨input6000,optimum6000⟩,
    ⟨input6528,optimum6528⟩,
    ⟨input7280,optimum7280⟩,
    ⟨input7504,optimum7504⟩,
    ⟨input7808,optimum7808⟩,
    ⟨input8080,optimum8080⟩,(by simp)⟩

theorem allPaired (x : Budget.Row) (mem : x ∈ Budget.book) (op : x.code = .swiglu) :
    ∃ table r, replay x.blocks table true = .ok r ∧ r.done = floorTicks x.blocks ∧
      (∀ stop, Projection x.blocks stop → r.done ≤ stop) ∧
      (∀ stop, Budget.Resources x stop → r.done+46 ≤ stop) := by
  have test : (x.code == .swiglu) = true := by rw [op];decide
  have inside : x.blocks ∈ suite := by
    apply List.mem_map.mpr
    exact ⟨x,List.mem_filter.mpr ⟨mem,test⟩,rfl⟩
  obtain ⟨table,r,h,e,l⟩ := allAttained _ inside
  refine ⟨table,r,h,e,l,?_⟩
  intro stop legal
  have q := Budget.separation mem legal
  simpa [e,Budget.target,test] using q

#print axioms sizes
#print axioms allPaired
end Swi

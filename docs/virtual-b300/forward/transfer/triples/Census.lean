import Catalogue
import PanelA
import PanelB
namespace ThreeSizes
set_option maxHeartbeats 90000000
set_option maxRecDepth 80000

namespace A
theorem useAll : confirm panel = true := by decide +kernel

theorem exactCount : (cross panel).length = 120 ∧ (names panel).length = 80 ∧
    (names panel).Nodup := by decide +kernel

/-- The minimal obstructions apply to every subset of the 105 tagged rows. -/
theorem complete (items : List (Nat × Grid)) :
    Pass panel items ↔ ∀ t ∈ names panel, ¬ forbid items t :=
  containsNone checked useAll items
end A

namespace B
theorem useAll : confirm panel = true := by decide +kernel

theorem exactCount : (cross panel).length = 120 ∧ (names panel).length = 55 ∧
    (names panel).Nodup := by decide +kernel

/-- The minimal obstructions apply to every subset of the 105 tagged rows. -/
theorem complete (items : List (Nat × Grid)) :
    Pass panel items ↔ ∀ t ∈ names panel, ¬ forbid items t :=
  containsNone checked useAll items
end B

def commonNames := (names A.panel).filter fun v => decide (v ∈ names B.panel)

theorem both : commonNames.length = 54 ∧ commonNames.Nodup := by decide +kernel

theorem oneDifferent :
    (names B.panel).filter (fun v => decide (v ∉ names A.panel)) =
      [(B.case_abs.key,B.case_fmax.key,B.case_lerp_tensor.key)] := by decide +kernel

end ThreeSizes

import Finish
import Plan9W0Spec
import Plan26W0Spec

/-!
Two fixed streaming launches. Even the longest possible non-idling
schedule cannot reach 90% of the B300 median measured for either input.
-/
namespace Fabric
open Limit Audit

namespace Plan9W0
set_option maxRecDepth 65536
set_option maxHeartbeats 100000000
theorem charge : Limit.pending launch init = 784 := by decide +kernel
theorem ceiling {xs : List Choice} {s : State}
    (h : Legal true launch {groups := init} xs s) :
    cost s ≤ 784 := by
  have h' := Limit.serial (p := launch) (gs := init) (by decide +kernel) (by decide +kernel)
    (by decide +kernel) (by rw [charge]; decide) h
  rw [charge] at h'
  exact h'
theorem out_of_reach {xs : List Choice} {s : State}
    (h : Legal true launch {groups := init} xs s) :
    launch.chip.ns (cost s) ≤ 386 ∧ 10 * launch.chip.ns (cost s) < 9*1248 := by
  change Mul.chip.ns _ ≤ _ ∧ 10 * Mul.chip.ns _ < _
  unfold Mul.chip
  rw [clock_2032]
  unfold ceilD
  have q := ceiling h
  omega
#print axioms out_of_reach
end Plan9W0

namespace Plan26W0
set_option maxRecDepth 65536
set_option maxHeartbeats 100000000
theorem charge : Limit.pending launch init = 2136 := by decide +kernel
theorem ceiling {xs : List Choice} {s : State}
    (h : Legal true launch {groups := init} xs s) :
    cost s ≤ 2136 := by
  have h' := Limit.serial (p := launch) (gs := init) (by decide +kernel) (by decide +kernel)
    (by decide +kernel) (by rw [charge]; decide) h
  rw [charge] at h'
  exact h'
theorem out_of_reach {xs : List Choice} {s : State}
    (h : Legal true launch {groups := init} xs s) :
    launch.chip.ns (cost s) ≤ 1052 ∧ 10 * launch.chip.ns (cost s) < 9*1312 := by
  change Mul.chip.ns _ ≤ _ ∧ 10 * Mul.chip.ns _ < _
  unfold Mul.chip
  rw [clock_2032]
  unfold ceilD
  have q := ceiling h
  omega
#print axioms out_of_reach
end Plan26W0
end Fabric

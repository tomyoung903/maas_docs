import Witnesses
import Layers
namespace Retained

set_option maxHeartbeats 30000000
set_option maxRecDepth 16384

namespace StoreRange

theorem supports : Supports row0 458752 589824 1179648 786432 2621440 := by
  unfold Supports separation
  constructor
  · decide +kernel
  · decide

theorem stable : prepared 589825 596131 dataset prices = true := by decide +kernel

theorem exactBudget (δ e d : Nat) (pos : 0 < d) :
    (∃ c, accepts (dataset.map (relax δ)) c e d) ↔ budget δ e d := by
  constructor
  · rintro ⟨c,h⟩
    exact necessary supports (h _ (List.mem_map.mpr ⟨row0,first,rfl⟩))
  · intro ok
    exact ⟨589825,accommodate stable (by decide) (by decide) pos ok⟩

theorem threePercent (δ : Nat) :
    (∃ c, accepts (dataset.map (relax δ)) c 3 100) ↔ 71 ≤ δ := by
  rw [exactBudget _ _ _ (by decide)]
  unfold budget
  omega

theorem exactClock (δ : Nat) :
    (∃ c, accepts (dataset.map (relax δ)) c 0 1) ↔ 368 ≤ δ := by
  rw [exactBudget _ _ _ (by decide)]
  unfold budget
  omega

#print axioms exactBudget
#print axioms threePercent
#print axioms exactClock
end StoreRange

namespace BypassRange

theorem supports : Supports row0 229376 294912 589824 393216 1310720 := by
  unfold Supports separation
  constructor
  · decide +kernel
  · decide

theorem stable : prepared 294913 298111 dataset prices = true := by decide +kernel

theorem exactBudget (δ e d : Nat) (pos : 0 < d) :
    (∃ c, accepts (dataset.map (relax δ)) c e d) ↔ budget δ e d := by
  constructor
  · rintro ⟨c,h⟩
    exact necessary supports (h _ (List.mem_map.mpr ⟨row0,first,rfl⟩))
  · intro ok
    exact ⟨294913,accommodate stable (by decide) (by decide) pos ok⟩

theorem threePercent (δ : Nat) :
    (∃ c, accepts (dataset.map (relax δ)) c 3 100) ↔ 71 ≤ δ := by
  rw [exactBudget _ _ _ (by decide)]
  unfold budget
  omega

theorem exactClock (δ : Nat) :
    (∃ c, accepts (dataset.map (relax δ)) c 0 1) ↔ 368 ≤ δ := by
  rw [exactBudget _ _ _ (by decide)]
  unfold budget
  omega

#print axioms exactBudget
#print axioms threePercent
#print axioms exactClock
end BypassRange

end Retained

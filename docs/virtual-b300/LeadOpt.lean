import Plan27W0Done
import Plan27W2Done
import Attain

/-!
The policy reserving the first issue port reaches the same proven
optimum as the separate, non-idling tiebreaker. The input wave plans are
generated independently from routes.txt and definitionally equal.
-/
namespace Fabric.Mul
theorem convert {gs : Array Group} {n : Nat} (h : Cert.finishes setup gs n) :
    reaches false gs n := by
  obtain ⟨t,⟨xs,k⟩,done,eq⟩ := h
  exact ⟨xs,t,k,done,eq⟩

set_option maxHeartbeats 2000000
set_option maxRecDepth 6000
theorem lead : runs false 6816 ∧ ∀ t, runs false t → 6816 ≤ t :=
  best (convert Plan27W0.upper) (convert Plan27W2.upper)
#print axioms lead
end Fabric.Mul

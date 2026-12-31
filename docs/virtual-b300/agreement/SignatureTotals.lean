import SignatureCount
namespace Signatures
set_option maxHeartbeats 0
set_option maxRecDepth 32000

theorem exactTies : totalEqual clocks = 8401 := by
  rw [scoring]
  decide +kernel
theorem roundedTies : totalEqual nanos = 11175 := by
  rw [scoring]
  decide +kernel
theorem traceTies : totalEqual same = 1390 := by
  rw [scoring]
  decide +kernel
theorem hidden :
    totalEqual clocks - totalEqual tickOrHistory = 7011 ∧
    totalEqual nanos - totalEqual nsOrHistory = 9785 := by
  rw [same_counts.1,same_counts.2,exactTies,roundedTies,traceTies]
  decide

end Signatures
#print axioms Signatures.exactTies
#print axioms Signatures.roundedTies
#print axioms Signatures.traceTies
#print axioms Signatures.hidden

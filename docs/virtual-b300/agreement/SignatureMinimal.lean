import SignatureBook
namespace Signatures

set_option maxHeartbeats 0
set_option maxRecDepth 12000
theorem table : (pairs book).length = 1035 ∧ (pairs book).all test = true := by
  decide +kernel

/-- Among all subsets of the five observables, exactly those retaining both
    the grant and port signatures suffice to check all three signatures. -/
theorem minimal (m : View Bool) :
    sufficient book m ↔ m.grants = true ∧ m.locks = true := by
  constructor
  · intro h
    constructor
    · exact need_grants h inr0000 inr0001 (i:=16) (by decide)
        (by decide) (by decide) (by decide) (by decide) (by decide)
    · exact need_locks h inr00001 inr00002 (i:=17) (by decide)
        (by decide) (by decide) (by decide) (by decide) (by decide)
  · intro h
    exact enough table.2 h.1 h.2
end Signatures
#print axioms Signatures.table
#print axioms Signatures.minimal

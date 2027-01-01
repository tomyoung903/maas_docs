import ExposureTable
import ReplicaPart00
import ReplicaPart01
import ReplicaPart02
import ReplicaPart03
import ReplicaPart04
import ReplicaPart05
import ReplicaPart06
import ReplicaPart07
import ReplicaPart08
import ReplicaPart09
import ReplicaPart10
import ReplicaPart11
import ReplicaPart12
import ReplicaPart13
import ReplicaPart14
import ReplicaPart15
import ReplicaPart16
import ReplicaPart17
import ReplicaPart18
import ReplicaPart19
import ReplicaPart20
import ReplicaPart21
import ReplicaPart22
import ReplicaPart23
import ReplicaPart24
import ReplicaPart25
import ReplicaPart26
import ReplicaPart27
import ReplicaPart28
import ReplicaPart29
import ReplicaPart30
import ReplicaPart31
import ReplicaPart32
import ReplicaPart33
import ReplicaPart34
import ReplicaPart35
import ReplicaPart36
import ReplicaPart37

namespace PairedChange.Replica
set_option maxRecDepth 65536
set_option maxHeartbeats 80000000
def scaledSummary : Stats := ⟨456,4899,18012887,1425151,186437,2657119,true⟩
theorem receipt : score (cases.map scaled) = scaledSummary := by
  simp only [cases,List.map_append,combine,readR0,readR1,readR2,readR3,readR4,readR5,readR6,readR7,readR8,readR9,readR10,readR11,readR12,readR13,readR14,readR15,readR16,readR17,readR18,readR19,readR20,readR21,readR22,readR23,readR24,readR25,readR26,readR27,readR28,readR29,readR30,readR31,readR32,readR33,readR34,readR35,readR36,readR37]
  rfl
theorem cert : Sharp (cases.map scaled) scaledSummary := by
  rw [← receipt]
  apply global
  rw [receipt]
  decide
#print axioms receipt
#print axioms cert
end PairedChange.Replica

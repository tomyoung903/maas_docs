import BoardA
import BoardB
namespace Stamp

def panel := rowsA ++ rowsB

theorem confirmed : panel.all complete = true := by
  simp only [panel,List.all_append,checkedA,checkedB,Bool.and_self]

theorem joint (b : Bool) (t : Ratio) : allAt panel b t ↔ allAt rowsA b t ∧ allAt rowsB b t := by
  simp only [allAt,panel,List.mem_append]
  constructor
  · intro h
    exact ⟨fun i hi => h i (Or.inl hi),fun j hj => h j (Or.inr hj)⟩
  · rintro ⟨p,q⟩ i (h|h)
    · exact p i h
    · exact q i h

theorem fullPanel (t : Ratio) : allAt panel false t ↔ below ⟨11171,12934⟩ t := by
  rw [joint,fullA,fullB]
  exact ⟨And.left,fun h => ⟨h,compareChain (by decide) (by unfold below; decide) h⟩⟩

theorem trimmedPanel (t : Ratio) : allAt panel true t ↔ below ⟨7803,9334⟩ t := by
  rw [joint,trimA,trimB]
  exact ⟨And.left,fun h => ⟨h,compareChain (by decide) (by unfold below; decide) h⟩⟩

#print axioms confirmed
#print axioms fullPanel
#print axioms trimmedPanel
end Stamp

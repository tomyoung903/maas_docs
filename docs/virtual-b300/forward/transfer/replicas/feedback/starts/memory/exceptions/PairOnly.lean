import PairCover
import PairIndex
/-! For each of the 126 individually feasible inputs, test every possible
partner. Use unordered pairs, indexed in ascending order. -/
namespace Board.Decode.PairData
open Mixtures Pairs
set_option maxHeartbeats 4500000
set_option maxRecDepth 24000

theorem unique (i j : Fin 126) (le : i ≤ j) :
    goal [(item i).group,(item j).group] ↔ ¬ (i=45 ∧ j=54) := by
  constructor
  · rintro t ⟨rfl,rfl⟩
    exact fails t
  · intro ok
    apply cover valid links (mem i) (mem j)
    · rw [identifier ids,identifier ids]
      exact le
    · rw [identifier ids,identifier ids]
      rintro ⟨u,v⟩
      exact ok ⟨Fin.ext u,Fin.ext v⟩

theorem each (i : Fin 126) : goal [(item i).group] := by
  have yes := (unique i i (by omega)).mpr (by omega)
  obtain ⟨w,e,t,⟨⟨p,n,m,h⟩,q⟩,z⟩ := yes
  refine ⟨w,e,t,⟨⟨p,n,m,?_⟩,?_⟩,z⟩
  · intro s hs
    apply h
    simp only [parts,List.map_cons,List.map_nil,List.mem_cons,List.not_mem_nil,or_false] at hs ⊢
    exact .inl hs
  · refine ⟨q.1,?_⟩
    intro r hr
    apply q.2
    simp only [parts,List.map_cons,List.map_nil,List.flatten_cons,List.flatten_nil,
      List.append_nil,List.mem_append] at hr ⊢
    exact .inl hr

theorem minimal : (∀ i, goal [(item i).group]) ∧
    ¬goal [(item 45).group,(item 54).group] := ⟨each,fails⟩

theorem counts : 126 * 125 / 2 = (7875 : Nat) ∧ 7875-1 = (7874 : Nat) := by decide +kernel

#print axioms unique
#print axioms minimal
#print axioms counts
end Board.Decode.PairData

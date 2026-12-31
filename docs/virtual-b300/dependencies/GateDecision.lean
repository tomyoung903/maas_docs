import GateRegion
import FlowClosure

namespace Decision
open GateLaw CompiledRead AllPaths ProofSet

/-- An explicit statement that restates all limits in ticks. -/
def Conditions (q : Limits) :=
  AtMost (q.cap 1) 4 ∧ AtMost (q.cap 2) 4 ∧ AtMost (q.cap 3) 4 ∧
  (AtMost (q.cap 4) 40 ∨ AtMost (q.drop 4) 22) ∧
  (AtMost (q.cap 5) 27 ∨ AtMost (q.drop 5) 10)

theorem region (q : Limits) : Region q ↔ Conditions q := by
  simp [Region,Conditions,Works,capLimit,cutoff]

theorem completePanel (q : Limits) : Every q samples ↔ Conditions q := by
  rw [← region]
  refine ⟨?_,liftRegion samples AllPaths.covered q⟩
  intro h
  have p1 := required _ _ _ _ _ breaks1 edge1 q
    (h useab20416970d96f5f8befc58d (by simp only [samples,List.mem_cons]; exact Or.inl trivial))
  have p2 := required _ _ _ _ _ breaks2 edge2 q
    (h use1e9c298792f832a9db677377 (by simp only [samples,List.mem_cons]; exact Or.inr (Or.inl trivial)))
  have p3 := required _ _ _ _ _ breaks3 edge3 q
    (h use0c493a5ea92078250ab324e9 (by simp only [samples,List.mem_cons]; exact Or.inr (Or.inr (Or.inl trivial))))
  have p4 := required _ _ _ _ _ breaks4 edge4 q
    (h use57c7b875da259007996cb837 (by simp only [samples,List.mem_cons]; exact Or.inr (Or.inr (Or.inr (Or.inl trivial)))))
  have p5 := required _ _ _ _ _ breaks5 edge5 q
    (h use4c7ca24ba17c4725191d3395 (by simp only [samples,List.mem_cons]; exact Or.inr (Or.inr (Or.inr (Or.inr (Or.inl trivial))))))
  exact ⟨p1,p2,p3,p4,p5⟩

#print axioms completePanel
end Decision

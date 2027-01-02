import Library
namespace Observations.Trials
set_option maxHeartbeats 400000000
set_option maxRecDepth 20000

theorem baseTrue : baseList.all (validLoss book seeds robust) = true := by decide +kernel
theorem extraTrue : extraList.all (validLoss book both robust) = true := by decide +kernel
theorem subsetCheck : dominated baseList extraList = true := by decide +kernel
theorem pass0 : inspect book robust baseList extraList allBranches 0 = true := by decide +kernel
theorem pass1 : inspect book robust baseList extraList allBranches 1 = true := by decide +kernel
theorem pass2 : inspect book robust baseList extraList allBranches 2 = true := by decide +kernel
theorem pass3 : inspect book robust baseList extraList allBranches 3 = true := by decide +kernel
theorem pass4 : inspect book robust baseList extraList allBranches 4 = true := by decide +kernel
theorem pass5 : inspect book robust baseList extraList allBranches 5 = true := by decide +kernel
theorem pass6 : inspect book robust baseList extraList allBranches 6 = true := by decide +kernel
theorem pass7 : inspect book robust baseList extraList allBranches 7 = true := by decide +kernel
theorem pass8 : inspect book robust baseList extraList allBranches 8 = true := by decide +kernel
theorem pass9 : inspect book robust baseList extraList allBranches 9 = true := by decide +kernel
theorem pass10 : inspect book robust baseList extraList allBranches 10 = true := by decide +kernel
theorem pass11 : inspect book robust baseList extraList allBranches 11 = true := by decide +kernel
theorem pass12 : inspect book robust baseList extraList allBranches 12 = true := by decide +kernel
theorem pass13 : inspect book robust baseList extraList allBranches 13 = true := by decide +kernel
theorem pass14 : inspect book robust baseList extraList allBranches 14 = true := by decide +kernel
theorem pass15 : inspect book robust baseList extraList allBranches 15 = true := by decide +kernel
theorem pass16 : inspect book robust baseList extraList allBranches 16 = true := by decide +kernel
theorem pass17 : inspect book robust baseList extraList allBranches 17 = true := by decide +kernel
theorem pass18 : inspect book robust baseList extraList allBranches 18 = true := by decide +kernel
theorem pass19 : inspect book robust baseList extraList allBranches 19 = true := by decide +kernel
theorem pass20 : inspect book robust baseList extraList allBranches 20 = true := by decide +kernel
theorem pass21 : inspect book robust baseList extraList allBranches 21 = true := by decide +kernel
theorem pass22 : inspect book robust baseList extraList allBranches 22 = true := by decide +kernel
theorem pass23 : inspect book robust baseList extraList allBranches 23 = true := by decide +kernel
theorem checked : Inspected book robust baseList extraList allBranches := by
  have h : List.range 24 = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23] := by decide
  unfold Inspected
  rw [h]
  simp only [List.forall_mem_cons]
  exact ⟨pass0,pass1,pass2,pass3,pass4,pass5,pass6,pass7,pass8,pass9,pass10,pass11,pass12,pass13,pass14,pass15,pass16,pass17,pass18,pass19,pass20,pass21,pass22,pass23,by simp⟩

theorem everySeedSet {m : Picks} (valid : m ⊆ allCalls) :
    Retains book seeds m ↔ Hits m baseList :=
  seedExact robustSound quartetRange checked baseTrue valid

theorem everyMixedSet {m : Picks} (valid : m ⊆ allCalls) :
    Retains book both m ↔ Hits m extraList :=
  bothExact robustSound quartetRange checked extraTrue subsetCheck valid

#print axioms everySeedSet
#print axioms everyMixedSet
end Observations.Trials

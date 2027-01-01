import PanelB
namespace ThreeSizes.B
set_option maxHeartbeats 9300000
set_option maxRecDepth 64000
def proofSet := nine case_exp.key case_lerp_tensor.key case_mse.key
theorem unique : proofSet.Nodup ∧ proofSet.length=9 := by decide +kernel
theorem limit {w e q g : Int} (h : Feasible panel proofSet w e q g) :
    148492525*w ≤ 3348969869*e := by
  obtain ⟨ha,hb,hc⟩ := fromNine (a:=case_exp) (b:=case_lerp_tensor) (c:=case_mse)
    (by decide +kernel) (by decide +kernel) (by decide +kernel) h
  change 2* (5695*(w-e)-7473*q) - 3* (10048*(w+e)-15463*q) + (23168*(w-e)-35604*q) ≤ g ∧
    g ≤ 2* (5760*(w+e)-7274*q) - 3* (9952*(w-e)-15666*q) + (23841*(w+e)-35592*q) at ha
  change 2* (6209*(w-e)-10221*q) - 3* (21408*(w+e)-35609*q) + (38624*(w-e)-71169*q) ≤ g ∧
    g ≤ 2* (6528*(w+e)-7812*q) - 3* (20192*(w-e)-35621*q) + (40096*(w+e)-71156*q) at hb
  change 2* (5792*(w-e)-7891*q) - 3* (15680*(w+e)-16006*q) + (31648*(w-e)-53388*q) ≤ g ∧
    g ≤ 2* (5888*(w+e)-7842*q) - 3* (14720*(w-e)-16065*q) + (32704*(w+e)-53375*q) at hc
  omega
theorem refuted : ¬ Pass panel proofSet := by
  rintro ⟨w,e,q,g,_,v,h⟩
  have a := limit h
  have b := h.1.1
  omega
theorem sharp : Entire panel 3348969869 148492525 542385088 2917725298048 :=
  achieve checked (by unfold RationalBudget; omega) (by decide +kernel)
theorem exactBoundary : (¬ Pass panel proofSet) ∧
    (∀ k : List (Nat × Grid), k.length ≤ 8 → Pass panel k) ∧ proofSet.length = 9 :=
  ⟨refuted,fun _ h => belowNine h,unique.2⟩
end ThreeSizes.B

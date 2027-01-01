import PanelA
namespace ThreeSizes.A
set_option maxHeartbeats 9300000
set_option maxRecDepth 64000
def proofSet := nine case_sign.key case_lerp_tensor.key case_mse.key
theorem unique : proofSet.Nodup ∧ proofSet.length=9 := by decide +kernel
theorem limit {w e q g : Int} (h : Feasible panel proofSet w e q g) :
    2532816*w ≤ 58233457*e := by
  obtain ⟨ha,hb,hc⟩ := fromNine (a:=case_sign) (b:=case_lerp_tensor) (c:=case_mse)
    (by decide +kernel) (by decide +kernel) (by decide +kernel) h
  change 2* (5600*(w-e)-7471*q) - 3* (9921*(w+e)-15464*q) + (22720*(w-e)-35604*q) ≤ g ∧
    g ≤ 2* (5664*(w+e)-7266*q) - 3* (9888*(w-e)-15641*q) + (23296*(w+e)-35592*q) at ha
  change 2* (6144*(w-e)-10221*q) - 3* (21504*(w+e)-35609*q) + (38656*(w-e)-71169*q) ≤ g ∧
    g ≤ 2* (6464*(w+e)-7812*q) - 3* (20224*(w-e)-35621*q) + (39904*(w+e)-71156*q) at hb
  change 2* (5792*(w-e)-7891*q) - 3* (15520*(w+e)-16006*q) + (31584*(w-e)-53388*q) ≤ g ∧
    g ≤ 2* (5888*(w+e)-7842*q) - 3* (14591*(w-e)-16065*q) + (32512*(w+e)-53375*q) at hc
  omega
theorem refuted : ¬ Pass panel proofSet := by
  rintro ⟨w,e,q,g,_,v,h⟩
  have a := limit h
  have b := h.1.1
  omega
theorem sharp : Entire panel 58233457 2532816 10308401 37958061667 :=
  achieve checked (by unfold RationalBudget; omega) (by decide +kernel)
theorem exactBoundary : (¬ Pass panel proofSet) ∧
    (∀ k : List (Nat × Grid), k.length ≤ 8 → Pass panel k) ∧ proofSet.length = 9 :=
  ⟨refuted,fun _ h => belowNine h,unique.2⟩
end ThreeSizes.A

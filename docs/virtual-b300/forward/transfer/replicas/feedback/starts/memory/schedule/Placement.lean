import Comparison
namespace Dispatch.Gelu
set_option maxHeartbeats 3000000

-- There are eight more blocks than 166 per SM.
theorem counts : 24576 = 148*166+8 ∧ 8*167 + 140*166 = 24576 := by decide

theorem overloaded {T : Nat} {sms : List SM} (h : Board 994 T sms)
    (cap : Credits 994 sms) {s : SM} (has : s ∈ sms) (full : 168 ≤ s.n) :
    51831 ≤ T ∧ 10000*51998 < 10033*T := by
  have := cut ((project h).runs s has) (by omega) (m:=12) (cap s has)
  omega

-- Counting alone cannot guarantee the win. In the relaxation,
-- finishing by 51,742 implies that no SM can have 168 blocks.
theorem limit {T : Nat} {sms : List SM} (h : Board 994 T sms)
    (cap : Credits 994 sms) (time : T < 51831) :
    ∀ s ∈ sms, s.n ≤ 167 := by
  intro s has
  by_cases big : 168 ≤ s.n
  · have := (overloaded h cap has big).1
    omega
  · omega

theorem placementCompare {T : Nat} {sms : List SM} (h : Board 994 T sms) :
    10000*51709 < 10042*T ∧
    (Credits 994 sms →
      (10000*51742 < 10042*T ∧
       10000*51709 < 10036*T ∧
       51709 ≤ T + 182)) := by
  have q := finalCase h
  constructor
  · omega
  · intro cap
    have := (q.2 cap).1
    omega

theorem placementThreshold (r : Nat) :
    (100*51709 < 101*(50501+r) ↔ 697 ≤ r) ∧
    (100*51709 < 101*(50533+r) ↔ 665 ≤ r) ∧
    (100*51709 < 102*(50501+r) ↔ 195 ≤ r) ∧
    (100*51709 < 102*(50533+r) ↔ 163 ≤ r) := by omega

def Optimal (r T : Nat) := Legal r T ∧ ∀ t, Legal r t → T ≤ t

-- The three feasibility premises are tested by the accompanying
-- external trace checks. They are NOT assumed unconditionally by Lean.
theorem improvement (reference : Legal 994 51998) (primary : Legal 994 51742)
    (balanced : Legal 994 51709) :
    ¬ Optimal 994 51998 ∧ ¬ Optimal 994 51742 ∧
    Legal 994 51998 ∧ Legal 994 51742 ∧ Legal 994 51709 ∧
    (∀ T, Legal 994 T → 51527 ≤ T ∧ 10000*51709 < 10036*T) := by
  refine ⟨fun best => ?_,fun best => ?_,reference,primary,balanced,?_⟩
  · have := best.2 _ primary
    omega
  · have := best.2 _ balanced
    omega
  · rintro T ⟨sms,h,cap⟩
    exact ⟨((finalCase h).2 cap).1,((placementCompare h).2 cap).2.1⟩

#print axioms overloaded
#print axioms limit
#print axioms placementCompare
#print axioms placementThreshold
#print axioms improvement
end Dispatch.Gelu

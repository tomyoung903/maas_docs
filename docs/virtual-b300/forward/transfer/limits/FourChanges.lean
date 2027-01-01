import Resistance
/-! A hypothetical sensitivity example on an in-memory copy.
The original retained measurements remain unchanged. -/
namespace RankStudy.Units
set_option maxHeartbeats 105000000
set_option maxRecDepth 110000

def altered (a : Sample) :=
  let x := rawTimes a
  if a.address = 560 then ((x.set 0 1152).set 1 1152).set 4 1152
  else if a.address = 912 then x.set 0 1312 else x
def synthetic (a : Sample) :=
  if a.address = 560 then 1151 else if a.address = 912 then 1311 else ns a

def testMedian (a : Sample) :=
  let xs := altered a
  decide (xs.length = 21 ∧
    2*(xs.filter (fun z => decide (z < synthetic a))).length < xs.length ∧
    2*(xs.filter (fun z => decide (synthetic a < z))).length < xs.length)

theorem valueCheck : Edited altered synthetic := by
  have k : panel.all testMedian = true := by decide +kernel
  intro a ha
  have v := List.all_eq_true.mp k _ ha
  unfold testMedian at v
  dsimp only at v
  rw [decide_eq_true_eq] at v
  exact v

theorem editCount : count altered = 4 ∧ changes altered trial560 = 3 ∧
    changes altered trial912 = 1 := by decide +kernel

def alternative (i : Nat) := if i = 0 then 918000 else 890330
def verifySynthetic (a : Sample) :=
  decide (97*synthetic a*10 ≤ estimate fast a*662+alternative (board a) ∧
    estimate fast a*662+alternative (board a) ≤ 103*synthetic a*10)

theorem enough : After panel synthetic := by
  have z : panel.all verifySynthetic = true := by decide +kernel
  refine ⟨fast,10,fun _ => 662,alternative,fun _ => 0,by decide,?_⟩
  intro a ha
  have k := List.all_eq_true.mp z a ha
  rw [verifySynthetic,decide_eq_true_eq] at k
  exact k

theorem editBudget (n : Nat) :
    (∃ xs m, Edited xs m ∧ count xs ≤ n ∧ After panel m) ↔ 4 ≤ n := by
  constructor
  · rintro ⟨xs,m,h,k,z⟩
    by_cases p : count xs ≤ 4
    · have t := (necessaryChanges h z p).1
      omega
    · omega
  · intro p
    exact ⟨altered,synthetic,valueCheck,Nat.le_trans (Nat.le_of_eq editCount.1) p,enough⟩

#print axioms editBudget
#print axioms editCount
#print axioms enough
end RankStudy.Units

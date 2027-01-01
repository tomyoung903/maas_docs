import Bisection
namespace Grain
open ChoiceStudy
set_option maxHeartbeats 7800000
set_option maxRecDepth 12000

def m0 : Mark := ⟨392,0⟩
def m1 : Mark := ⟨400,0⟩
def m2 : Mark := ⟨408,0⟩
def m3 : Mark := ⟨416,0⟩
def m4 : Mark := ⟨750,0⟩
def m5 : Mark := ⟨433,0⟩
def m6 : Mark := ⟨441,0⟩
def m7 : Mark := ⟨449,0⟩
def m8 : Mark := ⟨392,1⟩

def leaf0 : Run 1 := last (fun _ => 587)
theorem leaf0ok (a : Pool) : validPlay a m0 m1 leaf0 := by
  apply lastOK
  · intro i
    decide +kernel
  intro i j z r t p h k u
  simp only [score,stamp,m0,m1,insideTime,meets] at p h k u
  by_cases c : z-i ≤ 4 <;> omega

def leaf1 : Run 1 := last (fun _ => 595)
theorem leaf1ok (a : Pool) : validPlay a m1 m2 leaf1 := by
  apply lastOK
  · intro i
    decide +kernel
  intro i j z r t p h k u
  simp only [score,stamp,m1,m2,insideTime,meets] at p h k u
  by_cases c : z-i ≤ 4 <;> omega

def leaf2 : Run 1 := last (fun _ => 603)
theorem leaf2ok (a : Pool) : validPlay a m2 m3 leaf2 := by
  apply lastOK
  · intro i
    decide +kernel
  intro i j z r t p h k u
  simp only [score,stamp,m2,m3,insideTime,meets] at p h k u
  by_cases c : z-i ≤ 4 <;> omega

def leaf3 : Run 1 := last (fun _ => 611)
theorem leaf3ok (a : Pool) : validPlay a m3 m4 leaf3 := by
  apply lastOK
  · intro i
    decide +kernel
  intro i j z r t p h k u
  simp only [score,stamp,m3,m4,insideTime,meets] at p h k u
  by_cases c : z-i ≤ 4 <;> omega

def leaf4 : Run 1 := last splitClock
theorem leaf4ok (a : Pool) : validPlay a m4 m5 leaf4 := by
  apply lastOK
  · intro i
    unfold splitClock;dsimp only;split <;> decide +kernel
  intro i j z r t p h k u
  simp only [score,stamp,m4,m5,insideTime,meets,splitClock] at p h k u
  split at u
  next v =>
    have m : z-i = 0 := by omega
    have d : (32512*i-500*750-4013)/125 + 292 < r := by omega
    omega
  next v =>
    have m : z-i = -2 := by omega
    have d : t ≤ (32512*i-500*750-4013)/125 := by omega
    omega

def leaf5 : Run 1 := last (fun _ => 563)
theorem leaf5ok (a : Pool) : validPlay a m5 m6 leaf5 := by
  apply lastOK
  · intro i
    decide +kernel
  intro i j z r t p h k u
  simp only [score,stamp,m5,m6,insideTime,meets] at p h k u
  by_cases c : z-i ≤ 3 <;> omega

def leaf6 : Run 1 := last (fun _ => 571)
theorem leaf6ok (a : Pool) : validPlay a m6 m7 leaf6 := by
  apply lastOK
  · intro i
    decide +kernel
  intro i j z r t p h k u
  simp only [score,stamp,m6,m7,insideTime,meets] at p h k u
  by_cases c : z-i ≤ 3 <;> omega

def leaf7 : Run 1 := last (fun _ => 579)
theorem leaf7ok (a : Pool) : validPlay a m7 m8 leaf7 := by
  apply lastOK
  · intro i
    decide +kernel
  intro i j z r t p h k u
  simp only [score,stamp,m7,m8,insideTime,meets] at p h k u
  by_cases c : z-i ≤ 3 <;> omega

def node02 : Run 2 := bisect m0 m1 leaf0 leaf1
theorem node02ok (a : Pool) : validPlay a m0 m2 node02 :=
  bisectOK (by decide +kernel) (leaf0ok a) (leaf1ok a)

def node24 : Run 2 := bisect m2 m3 leaf2 leaf3
theorem node24ok (a : Pool) : validPlay a m2 m4 node24 :=
  bisectOK (by decide +kernel) (leaf2ok a) (leaf3ok a)

def node46 : Run 2 := bisect m4 m5 leaf4 leaf5
theorem node46ok (a : Pool) : validPlay a m4 m6 node46 :=
  bisectOK (by decide +kernel) (leaf4ok a) (leaf5ok a)

def node68 : Run 2 := bisect m6 m7 leaf6 leaf7
theorem node68ok (a : Pool) : validPlay a m6 m8 node68 :=
  bisectOK (by decide +kernel) (leaf6ok a) (leaf7ok a)

def node04 : Run 3 := bisect m0 m2 node02 node24
theorem node04ok (a : Pool) : validPlay a m0 m4 node04 :=
  bisectOK (by decide +kernel) (node02ok a) (node24ok a)

def node48 : Run 3 := bisect m4 m6 node46 node68
theorem node48ok (a : Pool) : validPlay a m4 m8 node48 :=
  bisectOK (by decide +kernel) (node46ok a) (node68ok a)

def node08 : Run 4 := bisect m0 m4 node04 node48
theorem node08ok (a : Pool) : validPlay a m0 m8 node08 :=
  bisectOK (by decide +kernel) (node04ok a) (node48ok a)

def five : Plan 5 := ask (lowTest 392) fun i => node08 i i

theorem fiveOK (a : Pool) : legal a 5 five := by
  unfold five
  rw [legalNext]
  exact ⟨validMenu a _ (by decide +kernel), fun i => (node08ok a i i).1⟩

theorem fiveSplit {u v : World} (g : duel u v) : ¬ possiblePath u v 5 five := by
  unfold five
  rw [next]
  rintro ⟨i,l,r,t⟩
  apply (node08ok .prospect i i).2 u v g ⟨l,r⟩ ⟨l,r⟩ _ t
  simp only [score,m0,m8]
  omega

theorem preciseFive : apart five .slowpack .scalarpack := by
  intro u v g h p k
  exact fiveSplit ⟨g,h,by rw [p];rfl,k⟩

theorem pairBudget (a : Pool) (n : Nat) :
    (∃ d ≤ n, ∃ t : Plan d, legal a d t ∧ apart t .slowpack .scalarpack) ↔ 5 ≤ n := by
  constructor
  · rintro ⟨d,h,t,p,k⟩
    apply Classical.byContradiction
    intro i
    exact impossible p (by omega) k
  · exact fun i => ⟨5,i,five,fiveOK a,preciseFive⟩

#print axioms pairBudget
end Grain

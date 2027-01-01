import BoardClock
/-! Explicit all-row examples at the three rational lower bounds.
None of these choices changes the simulated baseline. -/
namespace RankStudy.Units
set_option maxHeartbeats 100000000
set_option maxRecDepth 47000

def includeAll (d : Delays) (g : Sample → Nat) (w e : Nat) (q u : Nat → Nat) :=
  panel.all (fun a => decide (ns a*w ≤ estimate d a*q (g a)+u (g a)+e ∧
    estimate d a*q (g a)+u (g a) ≤ ns a*w+e))

theorem verifyAll {d : Delays} {g : Sample → Nat} {w e : Nat} {q : Nat → Nat}
    (u : Nat → Nat) (h : includeAll d g w e q u = true) :
    Free d g w e q := by
  refine ⟨u,fun _ => 0,?_⟩
  intro a ha
  have v := List.all_eq_true.mp h a ha
  rw [decide_eq_true_eq] at v
  exact v

def singleCost := costs 622816 630240 620336 616432 586032 591568 613136 609856
def twoCosts := costs 1117800 1126032 1112504 1110264 1024555 1030411 1066496 1065792
def differentRate (i : Nat) := if i < 256 then 720 else 768
def oneCost (b : Nat) := if b = 0 then 20478 else 19882
def cardExample : Delays := ⟨1,1,12⟩

theorem exampleSingle : Free fast group 662 18240 (fun _ => 416) :=
  verifyAll singleCost (by decide +kernel)
theorem exampleTwo : Free fast group 1174 30592 differentRate :=
  verifyAll twoCosts (by decide +kernel)
theorem exampleCard : Free cardExample board 22 898 (fun _ => 14) :=
  verifyAll oneCost (by decide +kernel)

def Budget (g : Sample → Nat) (n k : Nat) (scales : (Nat → Nat) → Prop) :=
  ∃ (d : Delays) (w e : Nat) (q : Nat → Nat), Positive d ∧ 0<w ∧
    (∀ i, 0 < q i) ∧ scales q ∧ e*k ≤ n*w ∧ Free d g w e q
def shared (q : Nat → Nat) := ∃ s, q = fun _ => s
def perDevice (q : Nat → Nat) := ∃ a b, q = fun i => if i < 256 then a else b
def anyRates (_ : Nat → Nat) := True

theorem raiseBudget {n k w e x y : Nat} (p : 0<w) (h : e*k ≤ n*w)
    (b : x*w ≤ y*e) : x*k ≤ y*n := by
  apply (Nat.le_of_mul_le_mul_right _ p)
  calc
    x*k*w = x*w*k := Nat.mul_right_comm _ _ _
    _ ≤ y*e*k := Nat.mul_le_mul_right k b
    _ = y*(e*k) := Nat.mul_assoc _ _ _
    _ ≤ y*(n*w) := Nat.mul_le_mul_left y h
    _ = y*n*w := (Nat.mul_assoc _ _ _).symm

theorem single {n k : Nat} : Budget group n k shared ↔ 9120*k ≤ 331*n := by
  constructor
  · rintro ⟨d,w,e,q,_,p,_,⟨s,rfl⟩,u,h⟩
    exact raiseBudget p u (oneScaleLimit h).1
  · intro b
    refine ⟨fast,662,18240,fun _ => 416,by unfold Positive;decide,by decide,
      fun _ => Nat.succ_pos _,⟨_,rfl⟩,?_,exampleSingle⟩
    rw [Nat.mul_comm n];omega

theorem either {n k : Nat} {f : (Nat → Nat) → Prop} (i : f differentRate) :
    Budget group n k f ↔ 15296*k ≤ 587*n := by
  constructor
  · rintro ⟨d,w,e,q,_,p,_,_,u,h⟩
    exact raiseBudget p u (gridLimit h).1
  · intro b
    refine ⟨fast,1174,30592,differentRate,by unfold Positive;decide,by decide,
      ?_,i,?_,exampleTwo⟩
    · intro j;unfold differentRate;split <;> decide
    · rw [Nat.mul_comm n];omega

theorem twoScales {n k : Nat} :
    Budget group n k perDevice ↔ 15296*k ≤ 587*n := either ⟨720,768,rfl⟩

theorem eightScales {n k : Nat} :
    Budget group n k anyRates ↔ 15296*k ≤ 587*n := either trivial

theorem boardOnly {n k : Nat} {f : (Nat → Nat) → Prop} (i : f (fun _ => 14)) :
    Budget board n k f ↔ 449*k ≤ 11*n := by
  constructor
  · rintro ⟨d,w,e,q,_,p,_,_,u,h⟩
    exact raiseBudget p u (cardLimit p h).1
  · intro b
    refine ⟨cardExample,22,898,fun _ => 14,by unfold Positive;decide,
      by decide,fun _ => Nat.succ_pos _,i,?_,exampleCard⟩
    rw [Nat.mul_comm n];omega

theorem oneOffset {n k : Nat} :
    Budget board n k shared ↔ 449*k ≤ 11*n := boardOnly ⟨14,rfl⟩
theorem separateClocks {n k : Nat} :
    Budget board n k anyRates ↔ 449*k ≤ 11*n := boardOnly trivial

#print axioms single
#print axioms twoScales
#print axioms eightScales
#print axioms oneOffset
#print axioms separateClocks
end RankStudy.Units

import Percent
namespace RankStudy.Units
set_option maxHeartbeats 100000000
set_option maxRecDepth 60000

def allRelative (d : Delays) (w e q : Nat) (u : Sample → Nat) :=
  panel.all (fun a => decide (ns a*w ≤ estimate d a*q+u a+ns a*e ∧
    estimate d a*q+u a ≤ ns a*w+ns a*e))

theorem relativeChecked {d : Delays} {w e q : Nat} {u : Sample → Nat}
    (t : allRelative d w e q u = true) :
    Relative panel d w e (fun _ => q) u (fun _ => 0) := by
  intro a ha
  have h := List.all_eq_true.mp t a ha
  rw [decide_eq_true_eq] at h
  exact h

def one (b : Nat) := if b = 0 then 293289920 else 283491712
def addA (b : Nat) := if b = 0 then 59761980 else 0
def addN (n : Nat) := if n ≤ 64 then 1223754020 else 1254210906
def dep (i : Nat) :=
  if i < 256 then 658584000 else if i ≤ 320 then 618000000 else 643654632

def mid : Delays := ⟨25,24,24⟩

theorem sharpThree :
    Relative panel fast 319223 10089 (fun _ => 211232) (byBoard one) (byBoard (fun _ => 0)) :=
  relativeChecked (by decide +kernel)
theorem sharpFour :
    Relative panel mid (254*5023) 43279 (fun _ => 125*5023)
      (plusGrid addA addN) (plusGrid (fun _ => 0) (fun _ => 0)) :=
  relativeChecked (by decide +kernel)
theorem sharpTwo :
    Relative panel joint (254*2559) 18639 (fun _ => 125*2559)
      (byGroup dep) (byGroup (fun _ => 0)) :=
  relativeChecked (by decide +kernel)

theorem positiveSettings : Positive fast ∧ Positive mid ∧ Positive joint := by
  unfold Positive
  decide

theorem failAnyRate {d : Delays} {w e : Nat} {q f h : Nat → Nat}
    (p : 0<w) (t : 100*e ≤ 3*w) :
    ¬ Relative three d w e q (byBoard f) (byBoard h) := by
  intro r
  have k := (threeLimit r).1
  omega

theorem failSharedGrid {d : Delays} {m e : Nat} {a b c f : Nat → Nat}
    (p : 0<m) (t : 100*e ≤ 3*(254*m)) :
    ¬ Relative four d (254*m) e (fun _ => 125*m) (plusGrid a b) (plusGrid c f) := by
  intro r
  have k := fourLimit r
  omega

theorem passDependent : 100*18639 < 3*(254*2559) ∧
    Relative panel joint (254*2559) 18639 (fun _ => 125*2559)
      (byGroup dep) (byGroup (fun _ => 0)) :=
  ⟨by decide,sharpTwo⟩

#print axioms sharpThree
#print axioms sharpFour
#print axioms sharpTwo
#print axioms failAnyRate
#print axioms failSharedGrid
#print axioms passDependent
end RankStudy.Units

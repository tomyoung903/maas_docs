import Reversal
/-! Precision needed for a prospective falsification. Observations have
a common additive offset and independent errors. Compare the frozen
Pipe delays to the family that passes the archived order test. -/
namespace RankStudy.Forward
set_option maxRecDepth 36000
set_option maxHeartbeats 2800000
open SmallGrid

theorem asinhHigh {d : Delays} (h : Pass panel d) : time d fn27 ≤ 886 := by
  have w : corners.all (fun x => decide (time x fn27 ≤ 886)) = true := by decide +kernel
  obtain ⟨x,hx,u⟩ := upperCorners h
  have k := of_decide_eq_true (List.all_eq_true.mp w _ hx)
  exact Nat.le_trans (clocks _ u.1 u.2.1 u.2.2) k

theorem originalGap (n : Nat) : ticks original 27 n = ticks original 56 n + 381 := by
  change 1001 + shortClock .even n = 620 + shortClock .even n + 381
  omega

theorem familyGap {d : Delays} (h : Pass panel d) (n : Nat) :
    ticks d 27 n ≤ ticks d 56 n + 266 := by
  change time d fn27 + shortClock .even n ≤ time d (flat 620) + shortClock .even n + 266
  rw [flatTime]
  have := asinhHigh h
  omega

theorem point : Positive corner ∧ Pass panel corner :=
  positiveCorner (show corner ∈ corners by simp [corners])

theorem attainedGap (n : Nat) : ticks corner 27 n = ticks corner 56 n + 266 := by
  change 886 + shortClock .even n = 620 + shortClock .even n + 266
  omega

theorem deviations : ids.all (fun j => decide (score corner j ≤ score original j ∧
    score original j ≤ score corner j + 115)) = true := by decide +kernel

theorem distanceBound {j : Nat} (i : Tracked j) (n : Nat) :
    ticks corner j n ≤ ticks original j n ∧
    ticks original j n ≤ ticks corner j n + 115 := by
  have h := of_decide_eq_true (List.all_eq_true.mp deviations _ (inIds i))
  unfold score at h
  unfold ticks
  omega

/-- Offsets and errors in quarter ticks. A shared p can be included in o. -/
def Reads (d : Delays) (n j o e y : Nat) :=
  4*ticks d j n+o ≤ y+e ∧ y ≤ 4*ticks d j n+o+e

def Distinct (n e : Nat) :=
  ∀ d, Positive d → Pass panel d → ∀ o u a b,
    Reads original n 27 o e a → Reads original n 56 o e b →
    Reads d n 27 u e a → Reads d n 56 u e b → False

theorem separate (n e : Nat) (p : e < 115) : Distinct n e := by
  intro d _ h o u a b x y r s
  have i := originalGap n
  have j := familyGap h n
  unfold Reads at *
  omega

theorem oneAmbiguous (n j e : Nat) :
    ∃ o u y, Reads original n j o e y ∧ Reads corner n j u e y := by
  refine ⟨4*ticks corner j n,4*ticks original j n,
    4*ticks corner j n + 4*ticks original j n,?_⟩
  unfold Reads
  omega

/-- These two offsets are fixed once for every query and grid size.
Any adaptive or repeated sequence can be given the same answers. -/
theorem allAmbiguous (e : Nat) (p : 115 ≤ e) :
    ∀ j, Tracked j → ∀ n, ∃ y, Reads original n j 0 e y ∧ Reads corner n j 230 e y := by
  intro j h n
  have := distanceBound h n
  refine ⟨min (4*ticks original j n) (4*ticks corner j n+230)+115,?_⟩
  unfold Reads
  omega

theorem precise (n e : Nat) : Distinct n e ↔ e < 115 := by
  constructor
  · intro h
    apply Nat.lt_of_not_ge
    intro p
    obtain ⟨a,b,c⟩ := allAmbiguous e p 27 (by unfold Tracked;decide) n
    obtain ⟨x,y,z⟩ := allAmbiguous e p 56 (by unfold Tracked;decide) n
    exact h _ point.1 point.2 _ _ _ _ b y c z
  · exact separate n e

#print axioms precise
#print axioms allAmbiguous
#print axioms attainedGap
end RankStudy.Forward

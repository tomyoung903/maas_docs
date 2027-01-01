import Discriminate
/-! A collision using only admitted read lags. Both models use the
same launch offset, even zero. The counter can have its own phase
on every launch. There is no assumption about a random distribution. -/
namespace RankStudy.Forward
open Stamp
set_option maxHeartbeats 2200000
set_option maxRecDepth 20000

def answer (j n o : Nat) :=
  (max (500*ticks original j n+o) (500*(ticks corner j n+58)+o))/32512

theorem overlap (x y : Nat) (a : x < y+32512) (b : y < x+32512) :
    recorded 32512 x (max x y/32512) ∧ recorded 32512 y (max x y/32512) := by
  rw [possible (by decide : 0<32512),possible (by decide : 0<32512)]
  omega

/-- The original timeline uses p=0, the alternative uses p=58.
Both are within the allowed 0 through 140 extra read ticks. -/
theorem indistinguishable {j : Nat} (t : Tracked j) (n o : Nat) :
    recorded 32512 (500*ticks original j n+o) (answer j n o) ∧
    recorded 32512 (500*(ticks corner j n+58)+o) (answer j n o) := by
  have h := distanceBound t n
  apply overlap <;> omega

theorem sharedTranscript (o : Nat) :
    ∃ f : Nat → Nat → Nat, Positive corner ∧ Pass panel corner ∧
      ∀ j, Tracked j → ∀ n, SmallGrid.ticksOK n →
      recorded 32512 (500*ticks original j n+o) (f j n) ∧
      recorded 32512 (500*(ticks corner j n+58)+o) (f j n) :=
  ⟨fun j n => answer j n o,point.1,point.2,fun _ t n _ => indistinguishable t n o⟩

#print axioms sharedTranscript
end RankStudy.Forward

import Ceilings
import LeadOpt

/-!
Compare any non-idling schedule for a small input with any legal complete
schedule for the large multiply. Grant the same nonnegative startup to both.
Express startup in arbitrary fractions of a nanosecond using integer
numerators and a common positive denominator. No fitted value is needed.
-/
namespace Fabric.Exclusion
open Limit Audit
theorem big {now : Bool} {t : Nat} (h : Mul.runs now t) : 3355 ≤ Mul.chip.ns t := by
  have ht := Mul.floor h
  unfold Mul.chip
  rw [clock_2032]
  unfold ceilD
  omega

/-- One of two one-sided errors must cross the indicated relative threshold.
    The left prediction undershoots, or the right prediction overshoots.
    Measured times and model outputs have units of whole nanoseconds.
    Startup numerator is in units of 1/d ns. -/
def apart (f g u v a b z d : Nat) : Prop :=
  a*u*d + b*(f*d+z) ≤ b*u*d ∨
  a*v*d + b*v*d ≤ b*(g*d+z)

theorem broad {f g : Nat} (hf : f ≤ 386) (hg : 3355 ≤ g) (z d : Nat) :
    apart f g 1248 3552 665 4800 z d := by
  have h := Nat.mul_le_mul_right d hf
  have k := Nat.mul_le_mul_right d hg
  unfold apart
  omega

theorem narrow {f g : Nat} (hf : f ≤ 1052) (hg : 3355 ≤ g) (z d : Nat) :
    apart f g 1312 3552 63 4864 z d := by
  have h := Nat.mul_le_mul_right d hf
  have k := Nat.mul_le_mul_right d hg
  unfold apart
  omega

theorem common {xs : List Choice} {s : State} {now : Bool} {t : Nat}
    (sm : Legal true Plan9W0.launch {groups := Plan9W0.init} xs s)
    (lg : Mul.runs now t) (z d : Nat) (_positive : 0 < d) :
    apart (Plan9W0.launch.chip.ns (cost s)) (Mul.chip.ns t) 1248 3552 665 4800 z d :=
  broad (Plan9W0.out_of_reach sm).1 (big lg) z d

theorem same_program {xs : List Choice} {s : State} {now : Bool} {t : Nat}
    (sm : Legal true Plan26W0.launch {groups := Plan26W0.init} xs s)
    (lg : Mul.runs now t) (z d : Nat) (_positive : 0 < d) :
    apart (Plan26W0.launch.chip.ns (cost s)) (Mul.chip.ns t) 1312 3552 63 4864 z d :=
  narrow (Plan26W0.out_of_reach sm).1 (big lg) z d

/-- Same exclusion before nanosecond rounding, in units of 1/254 ns. -/
theorem raw {xs : List Choice} {s : State} {now : Bool} {t : Nat}
    (sm : Legal true Plan9W0.launch {groups := Plan9W0.init} xs s)
    (lg : Mul.runs now t) (z d : Nat) (_positive : 0 < d) :
    apart (cost s*125) (t*125) (1248*254) (3552*254) 168784 1219200 z d := by
  have h := Nat.mul_le_mul_right d (Plan9W0.ceiling sm)
  have k := Nat.mul_le_mul_right d (Mul.floor lg)
  unfold apart
  rw [Nat.mul_assoc (cost s),Nat.mul_comm 125 d,← Nat.mul_assoc (cost s),
      Nat.mul_assoc t,Nat.mul_comm 125 d,← Nat.mul_assoc t]
  omega
#print axioms raw
#print axioms common
#print axioms same_program
end Fabric.Exclusion

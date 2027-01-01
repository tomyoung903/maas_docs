import UnitConvex
/-! A common affine scale with a free additive offset per board
and grid. A and B use the same three instruction delays. -/
namespace RankStudy.Units
set_option maxHeartbeats 100000000
set_option maxRecDepth 90000

def costs (a b c d e f g h : Nat) : Nat → Nat
  | 37 => a
  | 64 => b
  | 147 => c
  | 148 => d
  | 293 => e
  | 320 => f
  | 403 => g
  | 404 => h
  | _ => 0

def checkAt (d : Delays) (w q r : Nat) (f : Nat → Nat) :=
  panel.all (fun a => decide (a.k*(2*w)+r ≤ estimate d a*(2*q)+f (group a)+2*w ∧
    estimate d a*(2*q)+f (group a)+r ≤ (a.k+1)*(2*w)))

theorem canUse {d : Delays} {w q r : Nat} (f : Nat → Nat)
    (t : checkAt d w q r f = true) : Can d w q r :=
  ⟨f,fun a ha => of_decide_eq_true (List.all_eq_true.mp t a ha)⟩

def slow : Delays := ⟨4,21,10⟩
def fast : Delays := ⟨1,1,1⟩

theorem left : Can slow 58 1 0 :=
  canUse (costs 3576 3594 3582 3581 3359 3396 3520 3484) (by decide +kernel)
theorem inLeft : Can slow 55 1 1 :=
  canUse (costs 3329 3352 3326 3320 3127 3157 3277 3250) (by decide +kernel)
theorem inRight : Can fast 55 1 1 :=
  canUse (costs 3332 3352 3329 3327 3127 3170 3278 3250) (by decide +kernel)
theorem right : Can fast 546 11 0 :=
  canUse (costs 31706 32116 31589 31295 29942 30181 31252 31148) (by decide +kernel)

theorem complete {w q : Nat} (p : 0 < w) :
    SomeFit w q ↔ w < 58*q ∧ 546*q < 11*w := by
  constructor
  · rintro ⟨d,_,h⟩
    exact bounds p h
  · rintro ⟨a,b⟩
    rcases Nat.le_total (55*q) w with t|t
    · exact ⟨slow,by unfold Positive; decide,low left inLeft p a t⟩
    · exact ⟨fast,by unfold Positive; decide,high inRight right p t b⟩

/-- f = n/m MHz and a 32 ns counter period.
q/w = 1000/(32*f). The limits in MHz are 34125/22 and 3625/2. -/
theorem frequency {n m : Nat} (p : 0 < n) :
    SomeFit (32*n) (1000*m) ↔ 34125*m < 22*n ∧ 2*n < 3625*m := by
  rw [complete (by omega : 0 < 32*n)]
  omega

/-- W = n/m ns and a 2032 MHz model clock. -/
theorem period {n m : Nat} (p : 0 < n) :
    SomeFit (254*n) (125*m) ↔ 68250*m < 2794*n ∧ 127*n < 3625*m := by
  rw [complete (by omega : 0 < 254*n)]
  omega

theorem atLeast29 {n m : Nat} (p : 0 < n) (h : 29*m ≤ n) :
    ¬ SomeFit (254*n) (125*m) := by
  rw [period p]
  omega

#print axioms complete
#print axioms frequency
#print axioms period
end RankStudy.Units

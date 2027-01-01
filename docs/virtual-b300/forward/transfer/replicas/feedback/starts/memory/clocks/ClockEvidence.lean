import GeluPair
import ObservedAll
import ObservedPrimary
import ObservedDiagnostic
import ObservedAtAdd
import ObservedAtGelu
import ObservedAtMul
import ObservedAtSilu
import ObservedAtTanhgelu
import ObservedFiSwiglu
import ObservedVCombine
import ObservedPair
open Std
namespace Timing
-- Even with no absolute frequency limits, a fastest/slowest ratio of
-- 2400/1800 does not suffice on any of the seven operator panels.
theorem reject {xs : List Reading} {k r : Rat}
    (h : exactRatio xs k) (d : r < k) : ¬ fits xs r := by
    intro p
    exact Rat.not_le.mpr d ((h r).mp p)

theorem noBand :
    ¬ fits (sample ObservedAtAdd.rows) (4/3) ∧
    ¬ fits (sample ObservedAtGelu.rows) (4/3) ∧
    ¬ fits (sample ObservedAtMul.rows) (4/3) ∧
    ¬ fits (sample ObservedAtSilu.rows) (4/3) ∧
    ¬ fits (sample ObservedAtTanhgelu.rows) (4/3) ∧
    ¬ fits (sample ObservedFiSwiglu.rows) (4/3) ∧
    ¬ fits (sample ObservedVCombine.rows) (4/3) := by
  exact ⟨reject ObservedAtAdd.exactAll (by decide +kernel),
    reject ObservedAtGelu.exactAll (by decide +kernel),
    reject ObservedAtMul.exactAll (by decide +kernel),
    reject ObservedAtSilu.exactAll (by decide +kernel),
    reject ObservedAtTanhgelu.exactAll (by decide +kernel),
    reject ObservedFiSwiglu.exactAll (by decide +kernel),
    reject ObservedVCombine.exactAll (by decide +kernel)⟩

-- Every valid rate test involves ordinary times as well as scaled times.
def withClocks (xs : List Reading) (r : Rat) :=
  ∃ f t : Rat, 1 ≤ r ∧ 0 < f ∧ 0 ≤ t ∧ ∀ i ∈ xs, physical i r f t

theorem ordinary {xs : List Reading} {r : Rat} (good : ∀ i ∈ xs, valid i) :
    withClocks xs r ↔ fits xs r := by
  constructor
  · rintro ⟨f,t,p,q,n,h⟩
    exact ⟨f,t*f,p,q,Rat.mul_nonneg n (Rat.le_of_lt q),
      fun i hi => (crossing (good _ hi) p q).mpr (h i hi)⟩
  · rintro ⟨f,y,p,q,n,h⟩
    refine ⟨f,y/f,p,q,(leDiv q).mpr (by rw [Rat.mul_zero];exact n),?_⟩
    intro i hi
    apply (crossing (good _ hi) p q).mp
    rw [Rat.div_mul_cancel (Rat.ne_of_gt q)]
    exact h i hi

open ObservedAll in
theorem fullPanel (r : Rat) :
    withClocks (sample rows) r ↔ 30871 / 11451 ≤ r := by
  have good := (pass (s:=earned) (by decide +kernel) enough).2
  exact (ordinary good).trans (exactAll r)

#print axioms ordinary
#print axioms fullPanel
#print axioms noBand
#print axioms ObservedAll.noPair
#print axioms decidesEveryRatio
end Timing

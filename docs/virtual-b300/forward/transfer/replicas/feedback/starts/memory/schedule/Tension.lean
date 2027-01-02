import Placement
namespace Dispatch.Gelu
set_option maxHeartbeats 3000000

-- ns, the thirteen first positions in the recorded triplets.
def seen : List Nat :=
  [29920,29504,29664,29568,29824,29536,29761,29633,29728,29600,29600,29599,29504]
theorem sample : seen.length = 13 ∧ 29504 ∈ seen ∧
    (∀ x ∈ seen, 29504 ≤ x ∧ x ≤ 29920) ∧
    29600 ∈ seen ∧ seen.countP (fun x => decide (x < 29600)) ≤ 6 ∧
    seen.countP (fun x => decide (29600 < x)) ≤ 6 := by decide +kernel

-- We use the EARLIEST observation, allow 32 ns, and omit offsets.
-- Even being no earlier than this easy threshold is necessary to fit.
def couldReach (ticks MHz ns : Nat) := (ns-32)*MHz ≤ 1000*ticks
theorem need {t mhz ns : Nat} (low : 1800 ≤ mhz)
    (past : ns ∈ seen) (ok : couldReach t mhz ns) :
    53050 ≤ t ∧ (2032 ≤ mhz → 59888 ≤ t) := by
  have h := (sample.2.2.1 ns past).1
  have cmp : ∀ f, f ≤ mhz → 29472*f ≤ 1000*t := by
    intro f le
    unfold couldReach at ok
    exact Nat.le_trans (Nat.mul_le_mul (by omega : 29472 ≤ ns-32) le) ok
  have := cmp 1800 low
  exact ⟨by omega,fun q => by have := cmp 2032 q;omega⟩

theorem missBy {extra mhz ns : Nat} (low : 1800 ≤ mhz)
    (past : ns ∈ seen) (ok : couldReach (51709+extra) mhz ns) :
    1341 ≤ extra ∧ (2032 ≤ mhz → 8179 ≤ extra) := by
  obtain ⟨a,b⟩ := need low past ok
  omega

-- Either a timing premise fails or more than 2.59% excess time is
-- needed over this candidate. This is a one-input condition on the
-- model, not a bound on the actual B300 scheduler.
theorem tension {t mhz ns : Nat} (low : 1800 ≤ mhz)
    (past : ns ∈ seen) (ok : couldReach t mhz ns) :
    10259*51709 < 10000*t ∧ 51998 < t ∧
    (2032 ≤ mhz → 11581*51709 < 10000*t) := by
  obtain ⟨a,b⟩ := need low past ok
  omega

theorem optimalityGap {t mhz ns best : Nat} (low : 1800 ≤ mhz)
    (past : ns ∈ seen) (ok : couldReach t mhz ns)
    (bal : Legal 994 51709) (opt : Optimal 994 best) :
    10259*best < 10000*t := by
  have x := (tension low past ok).1
  have y := opt.2 _ bal
  omega

theorem integerSharp :
    couldReach (51709+1341) 1800 29504 ∧ ¬ couldReach (51709+1340) 1800 29504 ∧
    couldReach (51709+8179) 2032 29504 ∧ ¬ couldReach (51709+8178) 2032 29504 := by
  unfold couldReach
  decide

#print axioms sample
#print axioms need
#print axioms missBy
#print axioms tension
#print axioms optimalityGap
#print axioms integerSharp
end Dispatch.Gelu

import Noise
namespace Forecast.Range
def triple : Pick := fun i => i=1 ∨ i=0 ∨ i=11

-- The upper and lower clocks affect conversion only. Sum four seed ticks.
-- In units of 1/(1800*H) ns, one sum contributes 250*1800 through
-- 250*H units. A common translation turns ±32 into [0,64].
theorem addcmul (a b e : Nat) (ab : a ≤ b) :
    fit WithThree.costs (firstN 8) triple a b e ↔ family WithThree.costs 12 a b e := by
  constructor
  · exact fun h => (WithThree.tight a b e ab).mpr (WithThree.need0 a b e h)
  · rintro ⟨h,t,g⟩
    refine ⟨h,t,?_⟩
    intro r hr i hi
    exact g r hr i (by unfold firstN;unfold triple at hi;omega)

theorem compare (high : Nat) (hh : 1800 ≤ high) :
    let a := 250*1800
    let b := 250*high
    let e := 64*1800*high
    (pairs WithThree.costs 12 a b e ↔ 2004 ≤ high) ∧
    (family WithThree.costs 12 a b e ↔ 2015 ≤ high) ∧
    (family ReadMax.costs 12 a b e ↔ 2117 ≤ high) ∧
    (family Combined.costs 24 a b e ↔ 2121 ≤ high) := by
  dsimp only
  have ab : 250*1800 ≤ 250*high := by omega
  have q := Pairwise.tight (250*1800) (250*high) (64*1800*high) ab
  have w := WithThree.tight (250*1800) (250*high) (64*1800*high) ab
  have f := ReadMax.tight (250*1800) (250*high) (64*1800*high) ab
  have j := Combined.tight (250*1800) (250*high) (64*1800*high) ab
  change pairs WithThree.costs _ _ _ _ ↔ _ at q
  rw [q,w,f,j]
  omega

theorem exactlyThree (high : Nat) (lo : 2004 ≤ high) (hi : high ≤ 2014) :
    let a := 250*1800
    let b := 250*high
    let e := 64*1800*high
    (∀ i j, i < 12 → j < 12 → fit WithThree.costs (firstN 8) (two i j) a b e) ∧
      ¬fit WithThree.costs (firstN 8) triple a b e := by
  obtain ⟨pair,allEight,_⟩ := compare high (by omega)
  exact ⟨sharedTwo (pair.mpr lo),fun h =>
    absurd (allEight.mp ((addcmul _ _ _ (by omega)).mp h)) (by omega)⟩

theorem exactlyThreeZero (high : Nat) (lo : 2015 ≤ high) (hi : high ≤ 2025) :
    (∀ i j, i < 12 → j < 12 → fit WithThree.costs (firstN 8) (two i j) 1800 high 0) ∧
      ¬fit WithThree.costs (firstN 8) triple 1800 high 0 := by
  have p : pairs WithThree.costs 12 1800 high 0 :=
    (Pairwise.tight 1800 high 0 (by omega)).mpr (by omega)
  refine ⟨sharedTwo p,fun h => ?_⟩
  have := WithThree.need0 1800 high 0 h
  omega

#print axioms addcmul
#print axioms compare
#print axioms exactlyThree
#print axioms exactlyThreeZero
end Forecast.Range

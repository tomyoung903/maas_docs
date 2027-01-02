import Size
namespace Observations.Trials
set_option maxHeartbeats 500000000
set_option maxRecDepth 50000

theorem counts {c : Picks} {ds : List Loss}
    (e : ∀ {m : Picks}, m ⊆ allCalls → (Retains book c m ↔ Hits m ds)) (k : Nat) :
    weight 1 visit (fun m => Retains book c m ∧ m.length = k) =
      fixed visit k (ds.map Loss.gone) := by
  refine Eq.trans (replaceWeight ?_ 1) (fixedCorrect exactOrder.1 _ _)
  intro m sub
  exact and_congr ((e (sub.trans exactOrder.2.1)).trans asClauses) Iff.rfl

theorem jointCounts {c : Picks} {ds : List Loss}
    (e : ∀ {m : Picks}, m ⊆ allCalls → (Retains book c m ↔ Hits m ds)) (k : Nat) :
    weight 1 visit (fun m => (Retains book mean m ∧ Retains book c m) ∧ m.length = k) =
      fixed visit k (combined ds) := by
  refine Eq.trans (replaceWeight ?_ 1) (fixedCorrect exactOrder.1 _ _)
  intro m sub
  have a := sub.trans exactOrder.2.1
  exact and_congr ((and_congr (exactMean a) (e a)).trans jointFormula.symm) Iff.rfl

theorem seedFour : weight 1 visit
    (fun m => Retains book seeds m ∧ m.length = 4) = 8 := by
  rw [counts everySeedSet]
  decide +kernel

theorem mixedFour : weight 1 visit
    (fun m => Retains book both m ∧ m.length = 4) = 8 := by
  rw [counts everyMixedSet]
  decide +kernel

theorem seedFive : weight 1 visit
    (fun m => (Retains book mean m ∧ Retains book seeds m) ∧ m.length = 5) = 16 := by
  rw [jointCounts everySeedSet]
  decide +kernel

theorem mixedFive : weight 1 visit
    (fun m => (Retains book mean m ∧ Retains book both m) ∧ m.length = 5) = 14 := by
  rw [jointCounts everyMixedSet]
  decide +kernel

#print axioms seedFour
#print axioms mixedFour
#print axioms seedFive
#print axioms mixedFive
end Observations.Trials

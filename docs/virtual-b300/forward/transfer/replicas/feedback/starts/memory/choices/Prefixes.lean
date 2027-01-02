import Complete
namespace Observations.Trials
set_option maxHeartbeats 300000000
set_option maxRecDepth 22000

-- A prefix includes every earlier execution of the same workload.
def runFirst (a b : Nat) : Picks :=
  (List.range a) ++ ((List.range b).map (·+12))
def solves (m : Picks) (ds : List Loss) :=
  ds.all fun d => m.any fun i => decide (i ∈ d.gone)
theorem solvesExact {m : Picks} {ds : List Loss} :
    solves m ds = true ↔ Hits m ds := by
  simp [solves,Hits,List.all_eq_true,List.any_eq_true]

def criterionFor (a b : Nat) := 6 ≤ b ∨ (3 ≤ a ∧ 5 ≤ b)
instance (a b : Nat) : Decidable (criterionFor a b) := by
  unfold criterionFor; infer_instance
def checkPrefix (a b : Nat) :=
  let m := runFirst a b
  decide (m ⊆ allCalls ∧ (triple ⊆ m ↔ 10 ≤ b) ∧
          (solves m baseList = true ↔ criterionFor a b) ∧
          (solves m extraList = true ↔ criterionFor a b))
theorem prefixCheck :
    (List.range 13).all (fun a => (List.range 13).all (checkPrefix a)) = true := by
  decide +kernel

theorem exactPrefixes {a b : Nat} (ha : a ≤ 12) (hb : b ≤ 12) :
    (Retains book mean (runFirst a b) ↔ 10 ≤ b) ∧
    (Retains book seeds (runFirst a b) ↔ criterionFor a b) ∧
    (Retains book both (runFirst a b) ↔ criterionFor a b) := by
  have t := prefixCheck
  simp only [List.all_eq_true,List.mem_range] at t
  have s := t a (by omega) b (by omega)
  simp only [checkPrefix,decide_eq_true_eq,solvesExact] at s
  obtain ⟨valid,u,v,w⟩ := s
  exact ⟨(exactMean valid).trans u, (everySeedSet valid).trans v,
    (everyMixedSet valid).trans w⟩

#print axioms exactPrefixes
end Observations.Trials

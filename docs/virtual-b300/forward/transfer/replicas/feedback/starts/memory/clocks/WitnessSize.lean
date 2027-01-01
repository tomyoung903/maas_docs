import Minimum
open Lean.Grind Std
namespace Timing

noncomputable def threshold (xs : List Reading) : Rat := by
  classical
  exact if h : ∃ k, exactRatio xs k then Classical.choose h else 1

theorem chooses {xs : List Reading} (ne : xs ≠ []) (good : ∀ x ∈ xs, valid x) :
    exactRatio xs (threshold xs) := by
  have t := attained ne good
  unfold threshold
  split
  next p => exact Classical.choose_spec p
  next p => contradiction

theorem localThreshold {xs : List Reading} (good : ∀ x ∈ xs, valid x)
    {i j k : Reading} (hi : i ∈ xs) (hj : j ∈ xs) (hk : k ∈ xs) :
    exactRatio [i,j,k] (threshold [i,j,k]) := by
  have h : ∀ v ∈ [i,j,k], v ∈ xs := by simp [hi,hj,hk]
  exact chooses (by simp) (fun v p => good v (h v p))

-- One fixed set of at most three original launches decides *all* ratios.
theorem sameTriple {xs : List Reading} (ne : xs ≠ []) (good : ∀ i ∈ xs, valid i) :
    ∃ a ∈ xs, ∃ b ∈ xs, ∃ c ∈ xs, ∃ k,
       exactRatio xs k ∧ exactRatio [a,b,c] k := by
  let cost := fun v : (Reading × Reading) × (Reading × Reading) =>
    threshold [v.1.1,v.1.2,v.2.1]
  obtain ⟨⟨⟨a,b⟩,c,d⟩,h,top⟩ := biggest _ (pairNE (pairNE ne)) cost
  obtain ⟨u,v⟩ := member.mp h
  obtain ⟨ha,hb⟩ := member.mp u
  obtain ⟨hc,_⟩ := member.mp v
  have e := localThreshold good ha hb hc
  refine ⟨a,ha,b,hb,c,hc,threshold [a,b,c],?_,e⟩
  intro r
  rw [three ne good]
  constructor
  · intro t
    exact (e r).mp (t a ha b hb c hc)
  · intro t i hi j hj k hk
    apply (localThreshold good hi hj hk r).mpr
    have p := top ((i,j),(k,k))
      (member.mpr ⟨member.mpr ⟨hi,hj⟩,member.mpr ⟨hk,hk⟩⟩)
    dsimp only [cost] at p
    exact Rat.le_trans p t

theorem decidesEveryRatio {xs : List Reading} (ne : xs ≠ []) (good : ∀ i ∈ xs, valid i) :
    ∃ a ∈ xs, ∃ b ∈ xs, ∃ c ∈ xs, ∀ r, fits xs r ↔ fits [a,b,c] r := by
  obtain ⟨a,ha,b,hb,c,hc,k,h,g⟩ := sameTriple ne good
  exact ⟨a,ha,b,hb,c,hc,fun r => (h r).trans (g r).symm⟩
#print axioms sameTriple
#print axioms decidesEveryRatio
end Timing

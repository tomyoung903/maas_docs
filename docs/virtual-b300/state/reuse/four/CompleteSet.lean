import Probes
import Sensitivity

namespace Retained
open StackLaw LRU SectorLife SectorLife.WarmClock
variable {S I : Type}

/-- A feasible clock must exhibit disjoint histories with the specified
scratch counts and the same visible start, priming and price scale.
The traces need not access scratch in any preferred order. -/
def realized (m : Machine S I) (s : S) (n c : Nat) (h : Hist I)
    (pool : Stack) (w : Case) (e d : Nat) :=
  ∃ (clock : S → Nat) (den : Nat), 0 < den ∧
    ∀ r ∈ w.arms, ∃ tr : Stack, Apart pool tr ∧ distinct tr = r.need ∧
      ∃ y, r.lo ≤ y ∧ y ≤ r.hi ∧
        near e d den (clock (readout m s n c h tr)) ⟨y,y⟩

theorem admissible {m : Machine S I} {pool : Stack} {s : S} {n c : Nat} {h : Hist I}
    (safe : confined m pool) (prior : ∀ i, tags (m.line i) (h i) ⊆ pool)
    (loaded : ∀ i, none ∈ h i) {w : Case} (size : pool.length = w.tags) {e d : Nat}
    (valid : realized m s n c h pool w e d) : fits w c e d := by
  obtain ⟨price,den,pos,agree⟩ := valid
  obtain ⟨f,eq⟩ := factors price m safe s n c h prior loaded
  refine ⟨f,den,pos,fun r hr => ?_⟩
  obtain ⟨tr,dis,amount,y,lo,hi,hit⟩ := agree r hr
  rw [eq tr dis,amount,size] at hit
  exact ⟨y,lo,hi,hit⟩

theorem noSchedule {m : Machine S I} {pool : Stack} {s : S} {n c : Nat} {h : Hist I}
    (safe : confined m pool) (prior : ∀ i, tags (m.line i) (h i) ⊆ pool)
    (loaded : ∀ i, none ∈ h i) {w : Case} (size : pool.length = w.tags)
    (sample : w = StoreRange.four ∨ w = BypassRange.four) :
    ¬realized m s n c h pool w 3 100 := by
  intro success
  have fit := admissible safe prior loaded size success
  rcases sample with rfl|rfl
  · exact StoreRange.miss3 _ fit
  · exact BypassRange.miss3 _ fit

theorem sensitivityFloor {m : Machine S I} {pool : Stack} {s : S} {n c : Nat} {h : Hist I}
    (safe : confined m pool) (prior : ∀ i, tags (m.line i) (h i) ⊆ pool)
    (loaded : ∀ i, none ∈ h i) {w : Case} (size : pool.length = w.tags)
    {u v x y z δ e d : Nat} (six : Supports w u v x y z)
    (valid : realized m s n c h pool (relax δ w) e d) :
    budget δ e d :=
  necessary six (admissible (w:=relax δ w) safe prior loaded size valid)

#print axioms noSchedule
#print axioms sensitivityFloor
end Retained

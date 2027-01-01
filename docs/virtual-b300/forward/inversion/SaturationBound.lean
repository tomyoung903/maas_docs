import InversionFIFO
/-! What does a window derived from average bandwidth actually guarantee?
Here one load occupies a whole position for at least 434 cycles. This
section needs no choice of issue policy and imposes no instruction costs. -/
namespace Inversion.Loads
structure Assignment (k : Nat) where
  atTick : Nat → Nat
  owner : Nat → Nat
  legal : ∀ i, owner i < k
  held : ∀ i j, i < j → owner i = owner j → atTick i+434 ≤ atTick j

/-- Each position and block of 434 ticks can contain at most one admission. -/
theorem count {k : Nat} (a : Assignment k) (n t : Nat)
    (h : ∀ i, i < n → a.atTick i / 434 < t) : n ≤ k*t := by
  let key := fun i => k*(a.atTick i / 434) + a.owner i
  have earlier (i u : Nat) (v : a.atTick i / 434 < u) : key i < k*u := by
    have b := Nat.mul_le_mul_left k v
    rw [Nat.mul_succ] at b
    have := a.legal i
    unfold key
    omega
  have nodup : ((List.range n).map key).Nodup := by
    rw [List.Nodup,List.pairwise_map]
    apply List.pairwise_lt_range.imp
    intro i j lt e
    have same : a.atTick i / 434 = a.atTick j / 434 := by
      rcases Nat.lt_trichotomy (a.atTick i / 434) (a.atTick j / 434) with v | v | v
      · have z := earlier i _ v
        unfold key at *
        omega
      · exact v
      · have z := earlier j _ v
        unfold key at *
        omega
    unfold key at e
    rw [same] at e
    have := a.held i j lt (Nat.add_left_cancel e)
    omega
  have sub : (List.range n).map key ⊆ List.range (k*t) := by
    intro x mem
    obtain ⟨i,m,rfl⟩ := List.mem_map.mp mem
    exact List.mem_range.mpr (earlier i t (h _ (List.mem_range.mp m)))
  simpa using nodup.length_le_of_subset sub

theorem occupancy {k : Nat} (a : Assignment k) (n T : Nat)
    (h : ∀ i, i < n → a.atTick i+434 ≤ T) : 434*n ≤ k*T := by
  have g := count a n (T/434) (fun i h' => by have := h i h';omega)
  calc
    _ ≤ 434*(k*(T/434)) := Nat.mul_le_mul_left 434 g
    _ = k*(434*(T/434)) := Nat.mul_left_comm 434 k _
    _ ≤ _ := Nat.mul_le_mul_left k (Nat.mul_div_le T 434)

/-- Even arbitrary finite startup time cannot keep 3,200 positions from
falling behind an infinite sequence of requests at HBM service rate. -/
theorem demand {k : Nat} (a : Assignment k) (lag : Nat)
    (rate : ∀ i, a.atTick i * den ≤ lag + i * H) : 3201 ≤ k := by
  by_cases h : 3201 ≤ k
  · exact h
  have n := count a (3200*(lag+1)+1) (lag+1) (by
    intro i e
    have := rate i
    unfold den H at this
    omega)
  have := Nat.mul_le_mul_right (lag+1) (show k ≤ 3200 by omega)
  omega

theorem parameters :
    148 * 21 = 3108 ∧ 148 * 22 = 3256 ∧
    346 * (148 * 32 * 2032) < 7672320 * 434 ∧
    7672320 * 434 ≤ 347 * (148 * 32 * 2032) ∧
    347/16 = 21 ∧ 347%16 = 11 ∧
    148*21*512*2032 < 7672320*434 ∧
    3201 = 148*21+93 ∧ 3201*16 ≤ 148*347 := by decide

#print axioms count
#print axioms occupancy
#print axioms demand
#print axioms parameters
end Inversion.Loads

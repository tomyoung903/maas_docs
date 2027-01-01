import Std
/-!
Budget in decimal MB/s and time in ns. A fully charged 32-byte sector
costs 32,000 units. A sector may be absent from that bill for many
reasons. This argument does not identify a cache, an address hash or
a service order. A sector's identity is its normalized position.
-/
namespace Traffic
def deficit (n rate span : Nat) := n - (span * rate) / 32000
def Fits (n rate span extra : Nat) : Prop :=
  ∃ paid outside : List Nat,
    (∀ i, i < n → i ∈ paid ++ outside) ∧
    paid.length * 32000 ≤ span * rate ∧ outside.length ≤ extra

variable {n rate span extra : Nat}

theorem necessary {paid outside : List Nat}
    (all : ∀ i, i < n → i ∈ paid ++ outside)
    (cost : paid.length * 32000 ≤ span * rate) :
    deficit n rate span ≤ outside.length := by
  have sub : List.range n ⊆ paid ++ outside :=
    fun {_} v => all _ (List.mem_range.mp v)
  have count := List.nodup_range.length_le_of_subset sub
  rw [List.length_range,List.length_append] at count
  have bound := (Nat.le_div_iff_mul_le (by decide : 0 < 32000)).mpr cost
  unfold deficit
  omega

/-- Exact for this capacity constraint alone. Other resources can only
    exclude more executions. This is not a hardware sufficiency claim. -/
theorem exact_budget : Fits n rate span extra ↔ deficit n rate span ≤ extra := by
  constructor
  · rintro ⟨_,_,cover,budget,room⟩
    exact Nat.le_trans (necessary cover budget) room
  · intro d
    let k := span * rate / 32000
    refine ⟨(List.range n).take k,(List.range n).drop k,?_,?_,?_⟩
    · intro i hi
      rw [List.take_append_drop]
      exact List.mem_range.mpr hi
    · rw [List.length_take]
      exact (Nat.le_div_iff_mul_le (by decide : 0 < 32000)).mp (Nat.min_le_left k _)
    · rw [List.length_drop,List.length_range]
      exact d

/-- This applies to any timed service list, including duplicates and
    requests outside the input. The result counts distinct input sectors. -/
def omitted (n : Nat) (paid : List Nat) :=
  (List.range n).filter (fun i => decide (i ∉ paid))
theorem minimum_omitted (paid : List Nat)
    (cost : paid.length * 32000 ≤ span * rate) :
    deficit n rate span ≤ (omitted n paid).length := by
  apply necessary _ cost
  intro i hi
  rw [List.mem_append]
  by_cases h : i ∈ paid
  · exact Or.inl h
  · exact Or.inr (by simp [omitted,hi,h])

/-- Allow an upper limit on bandwidth and an upper limit on how long the
    service might really have had. Read-only accounting ignores all stores. -/
theorem relax {rateLimit spanLimit : Nat} (paid : List Nat)
    (cost : paid.length * 32000 ≤ span * rate)
    (bw : rate ≤ rateLimit) (tm : span ≤ spanLimit) :
    deficit n rateLimit spanLimit ≤ (omitted n paid).length :=
  minimum_omitted paid (Nat.le_trans cost (Nat.mul_le_mul tm bw))

theorem no_cold {paid : List Nat} (cover : ∀ i, i < n → i ∈ paid)
    (cost : paid.length * 32000 ≤ span * rate) :
    n*32000 ≤ span*rate := by
  have sub : List.range n ⊆ paid := fun {_} v => cover _ (List.mem_range.mp v)
  have count := List.nodup_range.length_le_of_subset sub
  rw [List.length_range] at count
  exact Nat.le_trans (Nat.mul_le_mul_right _ count) cost

#print axioms exact_budget
#print axioms minimum_omitted
#print axioms relax
end Traffic

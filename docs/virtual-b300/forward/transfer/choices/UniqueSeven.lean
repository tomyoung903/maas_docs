import SevenData
namespace ChoiceStudy.Archive
set_option maxHeartbeats 3500000

theorem covered {xs : List Nat} (l : xs ⊆ List.range 140) (h : forces studies xs) :
    ∃ x ∈ [88,97], ∃ y ∈ [18,19,107,130,135], mask x y ⊆ xs := by
  have required : ∀ z, (∃ i ∈ [z], i ∈ xs) → z ∈ xs := by
    intro z r
    simpa using r
  have a := required _ (mustHit group0 l h)
  have b := required _ (mustHit group1 l h)
  have c := required _ (mustHit group2 l h)
  have d := required _ (mustHit group3 l h)
  have e := required _ (mustHit group4 l h)
  obtain ⟨x,hx,f⟩ := mustHit group5 l h
  obtain ⟨y,hy,g⟩ := mustHit group6 l h
  refine ⟨x,hx,y,hy,?_⟩
  intro i j
  simp only [mask,List.mem_cons,List.not_mem_nil,or_false] at j
  rcases j with rfl|rfl|rfl|rfl|rfl|rfl|rfl <;> assumption

theorem distinct {x y : Nat} (hx : x ∈ [88,97]) (hy : y ∈ [18,19,107,130,135]) :
    (mask x y).Nodup := by
  simp only [List.mem_cons,List.not_mem_nil,or_false] at hx hy
  rcases hx with rfl|rfl <;> rcases hy with rfl|rfl|rfl|rfl|rfl <;> simp [mask]

theorem minimum {xs : List Nat} (l : xs ⊆ List.range 140) (h : forces studies xs) :
    7 ≤ xs.length := by
  obtain ⟨x,hx,y,hy,s⟩ := covered l h
  exact (distinct hx hy).length_le_of_subset s

theorem unique {xs : List Nat} (l : xs ⊆ List.range 140) (h : forces studies xs)
    (size : xs.length ≤ 7) : ∀ i, i ∈ xs ↔ i ∈ chosen := by
  obtain ⟨x,hx,y,hy,s⟩ := covered l h
  have q := noSpace (distinct hx hy) s size
  simp only [List.mem_cons,List.not_mem_nil,or_false] at hx hy
  rcases hx with rfl|rfl <;> rcases hy with rfl|rfl|rfl|rfl|rfl
  · exact (failed drop88_18 q h).elim
  · exact (failed drop88_19 q h).elim
  · exact fun _ => ⟨fun a => q a,fun a => s a⟩
  · exact (failed drop88_130 q h).elim
  · exact (failed drop88_135 q h).elim
  · exact (failed drop97_18 q h).elim
  · exact (failed drop97_19 q h).elim
  · exact (failed drop97_107 q h).elim
  · exact (failed drop97_130 q h).elim
  · exact (failed drop97_135 q h).elim

theorem seven :
    forces studies chosen ∧ reaches studies chosen ∧
    forces studies (List.range 140) ∧ reaches studies (List.range 140) ∧
    (∀ xs, xs ⊆ List.range 140 → forces studies xs → 7 ≤ xs.length ∧
      (xs.length = 7 → ∀ i, i ∈ xs ↔ i ∈ chosen)) := by
  exact ⟨sufficientSeven,attained _,full,attained _,fun _ p q =>
    ⟨minimum p q,fun eq => unique p q (Nat.le_of_eq eq)⟩⟩

#print axioms minimum
#print axioms unique
#print axioms seven
end ChoiceStudy.Archive

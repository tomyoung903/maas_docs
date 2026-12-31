import WindowGrid
/-!
For this program even the full permutation of simultaneous queue requests
can be forgotten when computing the end of the grid. The precise test is
a maximum of local drains and store-suffix cuts. No capacity is learned.
-/
namespace Distributed
open VectorCompose VectorTail
variable {ps : Group} {xs : Batch}
set_option maxRecDepth 8000

theorem late {t B : Nat} (g : grid ps) (d : drain ps ≤ B)
    (h : t ≥ 6521 ∨ B < 7632) (lo : t ≥ 1640) :
    keep (after t) (work ps) ≤ 5624 := by
  have fixed : ∀ p ∈ ps, keep (after t) (events p) ≤ 38 := by
    intro p mem
    have f := spacing g mem
    rcases h with h|h
    · exact Nat.le_trans (mono _ _ _ h).1 f.2.2.1
    · have da := (limits ps _).mp d _ mem
      exact Nat.le_trans (mono _ _ _ lo).1 (f.2.2.2 (by omega))
  have e := sumLimit fixed
  rw [countSM g] at e
  exact e

theorem fill (a n B : Nat)
    (h : (a ≤ 1639 ∧ n ≤ 8192 ∧ 2750 ≤ B) ∨
         (a ≤ 6520 ∧ n ≤ 8192 ∧ 7632 ≤ B) ∨
         (n ≤ 5624 ∧ a+767 ≤ B)) :
    a*den+clock.l+n*clock.h ≤ B*den := by
  change a*1077046875+48719232+n*146050000 ≤ B*1077046875
  omega

theorem readSlack {t B : Nat} (g : grid ps) (d : drain ps ≤ B)
    (lo : 2750 ≤ B)
    (hit : ∃ x ∈ work ps, after t x = true ∧ x.2 = false) :
    t*den+clock.l+keep (after t) (work ps)*clock.h ≤ B*den := by
  apply fill
  have total : keep (after t) (work ps) ≤ 8192 :=
    Nat.le_trans (List.length_filter_le _ _) (Nat.le_of_eq (totalJobs g))
  by_cases a : t ≤ 1639
  · exact Or.inl ⟨a,total,lo⟩
  right
  by_cases b : t ≤ 6520 ∧ 7632 ≤ B
  · exact Or.inl ⟨b.1,total,b.2⟩
  right
  refine ⟨late g d (by omega) (by omega),?_⟩
  obtain ⟨x,hx,afterT,hread⟩ := hit
  obtain ⟨p,mem,hp⟩ := List.mem_flatMap.mp hx
  have fif := List.all_eq_true.mp (spacing g mem).2.1 x hp
  have dp := (limits ps _).mp d _ mem
  simp only [after,hread,Bool.false_or,decide_eq_true_eq] at afterT fif
  omega

theorem onlyWrites {B : Nat} (g : grid ps) (d : drain ps ≤ B)
    (w : Writes B (work ps)) : Envelope B (work ps) := by
  intro t pos
  by_cases h : ∃ x ∈ work ps, after t x = true ∧ x.2 = false
  · exact readSlack g d (noEarlier g d w) h
  have size : keep (after t) (work ps) ≤ keep (store t) (work ps) := by
    apply smaller
    intro x mem yes
    cases r : x.2 with
    | true => simp [store,r,yes]
    | false => exact False.elim (h ⟨x,mem,yes,r⟩)
  have cut := w t (by omega)
  exact Nat.le_trans (Nat.add_le_add (Nat.le_refl _) (Nat.mul_le_mul_right _ size)) cut

theorem exactCompletion (g : grid ps) (h : calendar (work ps) xs) (B : Nat) :
    elapsed ps xs ≤ B ↔ drain ps ≤ B ∧ Writes B (work ps) := by
  unfold elapsed
  rw [Nat.max_le]
  constructor
  · rintro ⟨d,z⟩
    exact ⟨d,(writePerm h.1 B).mp (fun _ p => floorBound z p)⟩
  · rintro ⟨d,w⟩
    refine ⟨d,topBound h.2 ?_⟩
    unfold Envelope
    simp only [moved _ h.1]
    exact onlyWrites g d w

theorem tieFree {ys : Batch} (g : grid ps) (a : calendar (work ps) xs)
    (b : calendar (work ps) ys) : elapsed ps xs = elapsed ps ys :=
  Nat.le_antisymm
    ((exactCompletion g a _).mpr ((exactCompletion g b _).mp (Nat.le_refl _)))
    ((exactCompletion g b _).mpr ((exactCompletion g a _).mp (Nat.le_refl _)))

theorem bound (g : grid ps) (h : calendar (work ps) xs) : 2750 ≤ elapsed ps xs := by
  obtain ⟨d,w⟩ := (exactCompletion g h _).mp (Nat.le_refl _)
  exact noEarlier g d w

#print axioms exactCompletion
#print axioms tieFree
#print axioms bound
end Distributed

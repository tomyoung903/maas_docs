import KeepFour
namespace Grain.Three
open ChoiceStudy
set_option maxHeartbeats 12000000
set_option maxRecDepth 24000

theorem initialCover (a : Pool) : complete [section26,section27,section28,section29] a = true := by
  cases a <;> decide +kernel

theorem noFive {a : Pool} {t : Plan 5} (v : legal a 5 t) : ¬ resolves t := by
  have u := v
  rw [legal] at u
  obtain ⟨m,h,c⟩ := choice initialCover u.1
  simp only [List.mem_cons,List.not_mem_nil,or_false] at h
  rcases h with rfl|rfl|rfl|rfl
  · exact firstAmbiguous v c box40Safe
  · exact firstAmbiguous v c box41Safe
  · exact firstAmbiguous v c box42Safe
  · exact firstAmbiguous v c box43Safe

theorem completeBudget (a : Pool) (n : Nat) :
    (∃ d ≤ n, ∃ t : Plan d, legal a d t ∧ resolves t) ↔ 6 ≤ n := by
  constructor
  · rintro ⟨d,h,t,v,r⟩
    have l := minimumAdaptive v r
    by_cases b : d = 5
    · subst d
      exact False.elim (noFive v r)
    omega
  · exact fun h => ⟨6,h,six,sixOK a,sixSplit⟩

#print axioms noFive
#print axioms completeBudget
end Grain.Three

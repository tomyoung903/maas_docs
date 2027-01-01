import TagPad32
import Forgetting
namespace TagPad32
open ScenarioCodes ScenarioCodes.Forgetting
set_option maxRecDepth 100000
set_option maxHeartbeats 40000000
theorem gap {d e : Nat} {f : Nat → Nat} (forget : f 14 = f 15)
    (fit : Realizable (study[137]?.getD []) f d e) : d*1301 ≤ e*5333 := by
  have witness : (⟨15,9951,11680⟩ : MaskCut.Band) ∈ study[137]?.getD [] := by decide +kernel
  have other : (⟨14,5312,6048⟩ : MaskCut.Band) ∈ study[137]?.getD [] := by decide +kernel
  have h := lower fit witness other forget.symm
  change d*3903 ≤ e*15999 at h
  omega
#print axioms gap
theorem fail3row0 : number rows0 3 = 16 := by decide +kernel
theorem fail3row1 : number rows1 3 = 17 := by decide +kernel
theorem fail3row2 : number rows2 3 = 8 := by decide +kernel
theorem fail3row3 : number rows3 3 = 7 := by decide +kernel
theorem fail3row4 : number rows4 3 = 2 := by decide +kernel
theorem fail3row5 : number rows5 3 = 12 := by decide +kernel
theorem fail3row6 : number rows6 3 = 10 := by decide +kernel
theorem fail3row7 : number rows7 3 = 8 := by decide +kernel
theorem fail3row8 : number rows8 3 = 4 := by decide +kernel
theorem fail3row9 : number rows9 3 = 7 := by decide +kernel
theorem fail3row10 : number rows10 3 = 12 := by decide +kernel
theorem fail3row11 : number rows11 3 = 12 := by decide +kernel
theorem fail3row12 : number rows12 3 = 8 := by decide +kernel
theorem fail3row13 : number rows13 3 = 18 := by decide +kernel
theorem fail3row14 : number rows14 3 = 17 := by decide +kernel
theorem fail3row15 : number rows15 3 = 5 := by decide +kernel
theorem fail3row16 : number rows16 3 = 21 := by decide +kernel
theorem fail3row17 : number rows17 3 = 15 := by decide +kernel
theorem fail3row18 : number rows18 3 = 6 := by decide +kernel
theorem fail3row19 : number rows19 3 = 15 := by decide +kernel
theorem fail3row20 : number rows20 3 = 10 := by decide +kernel
theorem fail3row21 : number rows21 3 = 5 := by decide +kernel
theorem bad3 : number study 3 = 235 := by
  simp only [study,joined,fail3row0,fail3row1,fail3row2,fail3row3,fail3row4,fail3row5,fail3row6,fail3row7,fail3row8,fail3row9,fail3row10,fail3row11,fail3row12,fail3row13,fail3row14,fail3row15,fail3row16,fail3row17,fail3row18,fail3row19,fail3row20,fail3row21]
theorem pairs3 : ∃ s : Table, s.Sublist study ∧ s.length = 235 ∧
    ∀ g ∈ s, ∀ f : Nat → Nat, f 14 = f 15 → f 17 = f 18 → f 20 = f 21 →
        ¬Realizable g f 100 3 := by
  obtain ⟨sub,bad⟩ := subpanel 100 3 study
  exact ⟨_,sub,bad3,fun g h f a b c => bad g h f (equalPairs a b c)⟩
#print axioms pairs3
theorem fail10row0 : number rows0 10 = 11 := by decide +kernel
theorem fail10row1 : number rows1 10 = 8 := by decide +kernel
theorem fail10row2 : number rows2 10 = 0 := by decide +kernel
theorem fail10row3 : number rows3 10 = 4 := by decide +kernel
theorem fail10row4 : number rows4 10 = 0 := by decide +kernel
theorem fail10row5 : number rows5 10 = 12 := by decide +kernel
theorem fail10row6 : number rows6 10 = 5 := by decide +kernel
theorem fail10row7 : number rows7 10 = 1 := by decide +kernel
theorem fail10row8 : number rows8 10 = 3 := by decide +kernel
theorem fail10row9 : number rows9 10 = 5 := by decide +kernel
theorem fail10row10 : number rows10 10 = 0 := by decide +kernel
theorem fail10row11 : number rows11 10 = 8 := by decide +kernel
theorem fail10row12 : number rows12 10 = 3 := by decide +kernel
theorem fail10row13 : number rows13 10 = 0 := by decide +kernel
theorem fail10row14 : number rows14 10 = 3 := by decide +kernel
theorem fail10row15 : number rows15 10 = 0 := by decide +kernel
theorem fail10row16 : number rows16 10 = 11 := by decide +kernel
theorem fail10row17 : number rows17 10 = 0 := by decide +kernel
theorem fail10row18 : number rows18 10 = 0 := by decide +kernel
theorem fail10row19 : number rows19 10 = 0 := by decide +kernel
theorem fail10row20 : number rows20 10 = 1 := by decide +kernel
theorem fail10row21 : number rows21 10 = 0 := by decide +kernel
theorem bad10 : number study 10 = 75 := by
  simp only [study,joined,fail10row0,fail10row1,fail10row2,fail10row3,fail10row4,fail10row5,fail10row6,fail10row7,fail10row8,fail10row9,fail10row10,fail10row11,fail10row12,fail10row13,fail10row14,fail10row15,fail10row16,fail10row17,fail10row18,fail10row19,fail10row20,fail10row21]
theorem pairs10 : ∃ s : Table, s.Sublist study ∧ s.length = 75 ∧
    ∀ g ∈ s, ∀ f : Nat → Nat, f 14 = f 15 → f 17 = f 18 → f 20 = f 21 →
        ¬Realizable g f 100 10 := by
  obtain ⟨sub,bad⟩ := subpanel 100 10 study
  exact ⟨_,sub,bad10,fun g h f a b c => bad g h f (equalPairs a b c)⟩
#print axioms pairs10
end TagPad32

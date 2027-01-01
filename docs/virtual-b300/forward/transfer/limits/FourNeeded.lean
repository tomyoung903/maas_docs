import PercentSharp

/-! Any three records in the panel still admit a shared grid law
at 3 percent. Four shifted groups create the first possible cycle. -/
namespace RankStudy.Units
set_option maxHeartbeats 2800000
set_option maxRecDepth 54000

def tag4 (a : Sample) := (if board a = 0 then 0 else 2)+(if a.n ≤ 64 then 0 else 1)
def base4 (i b : Nat) :=
  if b = 0 then (if i%2 = 0 then 14929368 else 40584000) else 0
def delta4 (i n : Nat) :=
  if (i < 2 ∧ 64 < n) ∨ i = 2 then 643654632 else 618000000

def check4 (a : Sample) := (List.range 4).all (fun i => decide
  (i ≠ tag4 a → plusGrid (base4 i) (delta4 i) a = byGroup dep a))

theorem shifted : panel.all check4 = true := by decide +kernel

theorem few {xs : List Sample} (n : xs.length < 4) :
    ∃ i ∈ List.range 4, i ∉ xs.map tag4 := by
  apply Classical.byContradiction
  intro h
  have sub : List.range 4 ⊆ xs.map tag4 := by
    intro i hi
    apply Classical.byContradiction
    intro k
    exact h ⟨i,hi,k⟩
  have l : (List.range 4).length ≤ (xs.map tag4).length :=
    List.nodup_range.length_le_of_subset sub
  rw [List.length_range,List.length_map] at l
  omega

theorem underFour {xs : List Sample} (sub : xs ⊆ panel) (n : xs.length < 4) :
    ∃ f g, Relative xs joint (254*2559) 18639 (fun _ => 125*2559)
      (plusGrid f g) (plusGrid (fun _ => 0) (fun _ => 0)) := by
  obtain ⟨i,hi,miss⟩ := few n
  refine ⟨base4 i,delta4 i,?_⟩
  intro a ha
  have k := List.all_eq_true.mp (List.all_eq_true.mp shifted a (sub ha)) i hi
  have ne : i ≠ tag4 a := by
    intro e
    exact miss (List.mem_map.mpr ⟨a,ha,e.symm⟩)
  have z := (of_decide_eq_true k) ne
  unfold Accurate
  rw [z]
  exact sharpTwo _ (sub ha)

#print axioms underFour
end RankStudy.Units

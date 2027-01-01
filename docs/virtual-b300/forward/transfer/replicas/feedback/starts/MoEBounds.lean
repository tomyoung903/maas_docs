import States
namespace LaunchState
set_option maxHeartbeats 2000000

-- vLLM MoE sum at 2256 rows of width 4096. Bounds are in ns;
-- s is a positive scaling factor for arbitrary rational units.
def first (s E A c : Int) := band (16800*s) (17984*s) E A c
def second (s E A c : Int) := band (14912*s) (15968*s) E A c
def third (s E A c : Int) := band (9888*s) (10400*s) E A c

theorem flat (s E A c : Int) (a : 0 ≤ A)
    (h : second s E A c) (j : third s E A c) : 448*s ≤ E := by
  have v := impossible _ _ _ _ _ _ _ a h j
  omega

-- Sharp for a real-valued count. Denominator five suffices.
theorem flatTight : second 5 (5*448) 0 130176 ∧ third 5 (5*448) 0 130176 := by
  unfold second third band;omega

-- Whole cycles. Either the count is at most 26035, in which
-- case the maximum time difference is too small, or the count
-- is so large the third launch alone violates the allowance.
theorem discrete (s E A c : Int) (pos : 0 < s) (a : 0 ≤ A)
    (h : second s E A (c*s)) (j : third s E A (c*s)) : 32257*s ≤ 72*E := by
  unfold second third band at *
  by_cases k : c ≤ 26035
  · have v := Int.mul_le_mul_of_nonneg_right k (Int.le_of_lt pos)
    omega
  · have v := Int.mul_le_mul_of_nonneg_right (show 26036 ≤ c by omega) (Int.le_of_lt pos)
    omega

theorem discreteTight :
    second 72 32257 7 (26035*72) ∧ third 72 32257 7 (26035*72) := by
  unfold second third band;omega

theorem integerGap (s E A c d : Int) (pos : 0 < s) (a : 0 ≤ A) (e : E ≤ 32*s)
    (h : second s E A (c*s)) (j : third s E A (d*s)) : 1748 ≤ c-d := by
  have v := costGap _ _ _ _ _ _ _ _ h j
  by_cases bad : 1748 ≤ c-d
  · exact bad
  have n := Int.mul_le_mul_of_nonneg_right (show c-d ≤ 1747 by omega) (Int.le_of_lt pos)
  rw [Int.sub_mul] at n
  omega

theorem integerGapTight :
    second 1 32 0 26784 ∧ third 1 32 0 25036 ∧ (26784:Int) - 25036 = 1748 := by
  unfold second third band;omega

theorem threeNecessary {α : Type} (m : Machine α) (x : α)
    (s E A : Int) (a : 0 ≤ A) (pos : 0 < s) (e : E < 448*s)
    (h : first s E A (m.cost x))
    (j : second s E A (m.cost (m.step x)))
    (k : third s E A (m.cost (m.step (m.step x)))) :
    distinct x (m.step x) (m.step (m.step x)) :=
  three m x a h j k (by omega) (by omega)

#print axioms flat
#print axioms discrete
#print axioms integerGap
#print axioms threeNecessary
end LaunchState

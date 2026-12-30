import SameBound
/-!
A necessary condition for escaping the wave lower bound. Group duration
covers the group's first start through the last completion. For a launch
of b ticks, let o be an upper bound on the excess of the sum of group
durations over b. For intervals covering the whole launch, that excess
counts simultaneous coverage, with a triple-covered tick counted twice.
No cost saving is inferred merely from seeing two blocks in flight.
-/
namespace Same

theorem declared_bounds {l a x y z : Nat} (w : ∃ b₀, represents l a b₀)
    (u : batch l (7104,x)) (v : batch l (7104,y)) (t : batch l (2176,z)) :
    2940 ≤ x ∧ 2940 ≤ y ∧ 936 ≤ z ∧ l+641 ≤ z ∧ a+6128 ≤ x+y+z := by
  obtain ⟨_,h⟩ := w
  have hh := (shape h).1
  unfold smallTime at hh
  unfold batch at u v t
  simp only at u v t
  omega

/-- Every partition allowed by waveMachine. The actual large input can
    be shorter than the sum of group durations by up to o ticks. -/
theorem required_saving {l a b total d p q o : Nat} {ws : List (Nat × Nat)}
    (m : waveMachine l a total ws) (actual : total ≤ b+o) (ok : correction d a b p q)
    (small : band 3 p (1312*d)) (large : band 3 q (3552*d)) :
    414 ≤ o ∧ (3 ≤ ws.length → 835 ≤ o) := by
  obtain ⟨pos,nonneg,pair⟩ := ok
  have h : a ≤ 4096 ∧ b ≤ a + 4848 := by
    have aux : a*d < 4097*d ∧ b*d < (a+4849)*d := by
      unfold band at small large
      simp only [Nat.add_mul,Nat.mul_assoc] at pair nonneg ⊢
      omega
    have ca := Nat.lt_of_mul_lt_mul_right aux.1
    have cb := Nat.lt_of_mul_lt_mul_right aux.2
    omega
  have g := wave_limit m
  omega

theorem required_saving_for_grid {l a b x y z d p q o : Nat}
    (w : ∃ b₀, represents l a b₀)
    (u : batch l (7104,x)) (v : batch l (7104,y)) (t : batch l (2176,z))
    (actual : x+y+z ≤ b+o) (ok : correction d a b p q)
    (small : band 3 p (1312*d)) (large : band 3 q (3552*d)) :
    1280 ≤ o := by
  have g := declared_bounds w u v t
  obtain ⟨pos,nonneg,pair⟩ := ok
  have aux : b*d < (a+4849)*d := by
    unfold band at small large
    simp only [Nat.add_mul,Nat.mul_assoc] at pair ⊢
    omega
  have cb := Nat.lt_of_mul_lt_mul_right aux
  omega

/-- For the actual two full groups and tail, even overlap is unable
    to make the original closed group schedules fit unless the *sum*
    of their durations exceeds the large forecast by at least 1,781 ticks.
    Overlapping groups can change their individual times, so the preceding
    1,280-tick bound needs fewer assumptions. -/
theorem fixed_durations {l a b total d p q o : Nat}
    (m : modeled l a total) (actual : total ≤ b+o) (ok : correction d a b p q)
    (small : band 3 p (1312*d)) (large : band 3 q (3552*d)) :
    1781 ≤ o := by
  obtain ⟨pos,nonneg,pair⟩ := ok
  have aux : a*d < 4097*d ∧ b*d < (a+4849)*d := by
    unfold band at small large
    simp only [Nat.add_mul,Nat.mul_assoc] at pair nonneg ⊢
    omega
  have ca := Nat.lt_of_mul_lt_mul_right aux.1
  have cb := Nat.lt_of_mul_lt_mul_right aux.2
  have g := gaps m
  omega

#print axioms required_saving
#print axioms required_saving_for_grid
#print axioms fixed_durations
end Same

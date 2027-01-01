import Lasso
namespace LaunchState.Repeated
set_option maxHeartbeats 1800000

structure Rule where
  position : Nat
  lower : Int
  upper : Int

def accepts (r : List Rule) (t : Nat) (x : Int) :=
  0 ≤ x ∧ ∀ a ∈ r, t = a.position → a.lower ≤ x ∧ x ≤ a.upper

def choice (slot : Nat → Nat) (u : Nat) : List Rule → Int
  | [] => 0
  | a::xs => if slot a.position = u then max a.lower (choice slot u xs) else choice slot u xs

theorem positive (f : Nat → Nat) (u : Nat) (rs : List Rule) : 0 ≤ choice f u rs := by
  induction rs with
  | nil => exact Int.le_refl _
  | cons a t ih => rw [choice];split <;> omega

theorem boundedBy (f : Nat → Nat) (u : Nat) (rs : List Rule) (x : Int) :
    choice f u rs ≤ x ↔
    0 ≤ x ∧ (∀ a ∈ rs, f a.position = u → a.lower ≤ x) := by
  induction rs with
  | nil => simp [choice]
  | cons a t ih =>
    by_cases h : f a.position = u
    · simp only [choice,h,↓reduceIte,Int.max_le,ih,List.forall_mem_cons,true_implies]
      exact ⟨fun g => ⟨g.2.1,g.1,g.2.2⟩,fun g => ⟨g.2.1,g.1,g.2.2⟩⟩
    · simp [choice,h,ih]

def compatible (f : Nat → Nat) (rs : List Rule) :=
  ∀ b ∈ rs, 0 ≤ b.upper ∧ ∀ a ∈ rs, f a.position = f b.position → a.lower ≤ b.upper

theorem shared (f : Nat → Nat) (rs : List Rule) :
    (∃ c : Nat → Int, ∀ t, accepts rs t (c (f t))) ↔ compatible f rs := by
  constructor
  · rintro ⟨c,h⟩ b hb
    have u := (h b.position).2 b hb rfl
    refine ⟨Int.le_trans (h b.position).1 u.2,?_⟩
    intro a ha eq
    have l := ((h a.position).2 a ha rfl).1
    rw [eq] at l
    exact Int.le_trans l u.2
  · intro g
    refine ⟨fun k => choice f k rs,fun t => ⟨positive _ _ _,?_⟩⟩
    intro a ha eq
    subst t
    have l := (boundedBy f (f a.position) rs _).mp (Int.le_refl _)
    exact ⟨l.2 _ ha rfl,(boundedBy f (f a.position) rs _).mpr (g a ha)⟩

theorem finiteTest (k : Nat) (rs : List Rule) :
    bounded k (accepts rs) ↔ ∃ i j, i < j ∧ j ≤ k ∧ compatible (index i j) rs := by
  simp only [enumeration,candidate,shared]

#print axioms finiteTest
end LaunchState.Repeated

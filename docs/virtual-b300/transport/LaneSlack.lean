import ServiceCut
namespace SectorTransport
variable {w b a d : Nat} {xs : List Job}

def excess (p : Job → Nat) (b : Nat) : List Job → Nat
  | [] => 0
  | x::ys => max (x.release + work p (x::ys) - b) (excess p b ys)

theorem fits_plus (p : Job → Nat) (xs : List Job) (b d : Nat) :
    Cuts p (b+d) xs ↔ excess p b xs ≤ d := by
  induction xs with
  | nil => simp [Cuts,excess]
  | cons x xs ih => rw [Cuts,ih,excess]; omega

theorem relax (ok : Window w b a xs) (delta : Nat) : Window w (b+delta) a xs := by
  induction xs generalizing a with
  | nil => simp [Window] at *; omega
  | cons x xs ih => exact ⟨ok.1,ok.2.1,ih ok.2.2⟩

theorem exact_excess (p : Job → Nat) (ok : Window w b 0 xs) :
    finish p xs - b = excess p b xs := by
  have iff (delta : Nat) : finish p xs ≤ b+delta ↔ excess p b xs ≤ delta :=
    (alone p (relax ok delta)).trans (fits_plus _ _ _ _)
  have h := (iff (excess p b xs)).mpr (Nat.le_refl _)
  have v := (iff (finish p xs - b)).mp (by omega)
  omega

/-- The relative test is sharp. A lane can absorb as many excess credits
    as the corresponding suffix left unused in the pooled schedule. -/
def SlackOK (p : Job → Nat) (b d : Nat) : List Job → Prop
  | [] => True
  | x::ys =>
      work p (x::ys) - work Job.cost (x::ys) ≤
        b - (x.release + work Job.cost (x::ys)) + d ∧ SlackOK p b d ys

theorem replace_cut (p : Job → Nat) (h : Cuts Job.cost b xs) :
    Cuts p (b+d) xs ↔ SlackOK p b d xs := by
  induction xs with
  | nil => simp [Cuts,SlackOK]
  | cons x ys ih =>
    rw [Cuts] at h
    rw [Cuts,SlackOK,ih h.2]
    exact and_congr (by omega) Iff.rfl

theorem exact_slack (ok : Window w b 0 xs) (pooledDone : finish Job.cost xs ≤ b) :
    clears w (b+d) xs ↔ ∀ j, j < w → SlackOK (charge w j) b d xs := by
  simp only [by_cut (relax ok d),replace_cut _ ((alone _ ok).mp pooledDone)]

/-- Any failed deadline has one contiguous tail and one lane that suffice
    to explain the failure. -/
theorem bad_tail (p : Job → Nat) (ok : Window w b 0 xs) (late : b < finish p xs) :
    ∃ a x tail, xs = a ++ x::tail ∧ b < x.release + work p (x::tail) := by
  have cut : ¬ Cuts p b xs := fun h => Nat.not_le_of_lt late ((alone p ok).mpr h)
  clear late ok
  induction xs with
  | nil => exact False.elim (cut True.intro)
  | cons x xs ih =>
    rw [Cuts] at cut
    by_cases h : b < x.release + work p (x::xs)
    · exact ⟨[],x,xs,rfl,h⟩
    obtain ⟨a,y,z,e,v⟩ := ih (fun next => cut ⟨by omega,next⟩)
    exact ⟨x::a,y,z,by rw [e]; rfl,v⟩

theorem bad_lane (ok : Window w b 0 xs) (late : ¬clears w b xs) :
    ∃ j, j < w ∧ ∃ a x tail, xs = a ++ x::tail ∧
       b < x.release + work (charge w j) (x::tail) := by
  apply Classical.byContradiction
  intro h
  apply late
  intro i hi
  apply Nat.le_of_not_lt
  intro v
  exact h ⟨i,hi,bad_tail _ ok v⟩
#print axioms exact_excess
#print axioms exact_slack
#print axioms bad_lane
end SectorTransport

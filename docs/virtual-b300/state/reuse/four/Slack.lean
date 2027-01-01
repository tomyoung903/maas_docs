import Retained

/-! Exact sensitivity to independently expanding all timing intervals.
All times are positive integer nanoseconds. Only the fitted prices
can be fractional. Every result is a feasibility test, not a clock. -/
namespace Retained
open SectorLife.WarmClock

def extend (δ : Nat) (r : Entry) : Entry :=
  ⟨r.need,max 1 (r.lo-δ),r.hi+δ⟩
def relax (δ : Nat) (w : Case) : Case := ⟨w.tags,w.arms.map (extend δ)⟩

/-- Multiplying by d encodes the relative error e/d. -/
def covers (δ e d u v : Nat) := d*u ≤ d*v + e*(u+v) + 2*(d*δ)
theorem relaxIff {δ e d u v : Nat} (nz : 0 < v) :
    (d-e)*max 1 (u-δ) ≤ (d+e)*(v+δ) ↔ covers δ e d u v := by
  unfold covers
  by_cases h : u ≤ δ
  · have m : max 1 (u-δ) = 1 := by omega
    rw [m,Nat.mul_one]
    have p := Nat.mul_le_mul_left d h
    have g := Nat.mul_le_mul_left (d+e) (by omega : 1 ≤ v+δ)
    rw [Nat.mul_one] at g
    omega
  · have m : max 1 (u-δ) = u-δ := by omega
    rw [m,Nat.sub_mul,Nat.mul_sub,Nat.mul_sub,Nat.add_mul]
    simp only [Nat.mul_add]
    have p := Nat.mul_le_mul_left d (Nat.le_of_not_le h)
    have r := Nat.mul_le_mul_left e (Nat.le_of_not_le h)
    omega

def budget (δ e d : Nat) :=
  d*608 ≤ e*15584 + 2*(d*δ) ∧ d*736 ≤ e*22688 + 2*(d*δ)

/-- For a certificate entry k is the largest unexpanded lower endpoint
in the group and h an upper endpoint from the same group. -/
def dominated (k h : Nat) : Prop :=
  k ≤ h ∨ (k ≤ h+608 ∧ 15584 ≤ k+h) ∨ (k ≤ h+736 ∧ 22688 ≤ k+h)
instance (k h : Nat) : Decidable (dominated k h) := by unfold dominated;infer_instance

theorem squeeze {δ e d k h : Nat}
    (ok : budget δ e d) (certified : dominated k h) : covers δ e d k h := by
  unfold covers
  rcases certified with one|⟨a,b⟩|⟨a,b⟩
  · have le := Nat.mul_le_mul_left d one;omega
  · have le := Nat.mul_le_mul_left d a
    rw [Nat.mul_add] at le
    have ge := Nat.mul_le_mul_left e b
    have := ok.1;omega
  · have le := Nat.mul_le_mul_left d a
    rw [Nat.mul_add] at le
    have ge := Nat.mul_le_mul_left e b
    have := ok.2;omega

def ready (l h : Nat) (w : Case) (v : Book) :=
  decide (h < l+w.tags) && w.arms.all fun r =>
    let k := lookup (label l h w.tags r.need) v
    decide (0 < r.lo ∧ r.lo ≤ k ∧ r.lo ≤ r.hi ∧ dominated k r.hi)

def prepared (l h : Nat) : List Case → List Book → Bool
  | [],[] => true
  | w::ws,v::vs => ready l h w v && prepared l h ws vs
  | _,_ => false

theorem supply {l h c δ e d : Nat} {w : Case} {v : Book}
    (certified : ready l h w v = true) (lo : l ≤ c) (hi : c ≤ h)
    (pos : 0 < d) (ok : budget δ e d) : fits (relax δ w) c e d := by
  simp only [ready,Bool.and_eq_true,List.all_eq_true,decide_eq_true_eq] at certified
  let f := fun k => (d-e)*max 1 (lookup (recover l h w.tags c k) v-δ)
  refine ⟨f,d,pos,fun r hr => ?_⟩
  change r ∈ w.arms.map (extend δ) at hr
  obtain ⟨x,hx,rfl⟩ := List.mem_map.mp hr
  obtain ⟨a,b,m,t⟩ := certified.2 x hx
  let k := lookup (label l h w.tags x.need) v
  let z := max 1 (k-δ)
  let y := min z (x.hi+δ)
  change x.lo ≤ k at b
  have good : (d-e)*z ≤ (d+e)*(x.hi+δ) :=
    (relaxIff (Nat.lt_of_lt_of_le a m)).mpr (squeeze ok t)
  have lower : max 1 (x.lo-δ) ≤ y := by unfold y z;omega
  have upper : y ≤ x.hi+δ := Nat.min_le_right _ _
  refine ⟨y,lower,upper,?_⟩
  change near e d d (f (key w.tags c x.need)) ⟨y,y⟩
  unfold f
  rw [recoverKey lo hi certified.1]
  have lt : (d-e)*y ≤ (d-e)*z := Nat.mul_le_mul_left _ (Nat.min_le_left _ _)
  have gt : (d-e)*z ≤ (d+e)*y := by
    unfold y
    by_cases h' : z ≤ x.hi+δ
    · rw [Nat.min_eq_left h'];exact Nat.mul_le_mul_right _ (by omega)
    · rw [Nat.min_eq_right (by omega)];exact good
  exact weaken (Nat.le_refl _) lt gt

theorem accommodate {l h c δ e d : Nat} {ws : List Case} {vs : List Book}
    (certified : prepared l h ws vs = true) (lo : l ≤ c) (hi : c ≤ h)
    (pos : 0 < d) (ok : budget δ e d) :
    accepts (ws.map (relax δ)) c e d := by
  induction ws generalizing vs with
  | nil => simp [accepts]
  | cons w xs ih =>
    cases vs with
    | nil => contradiction
    | cons v ys =>
      simp only [prepared,Bool.and_eq_true] at certified
      intro t ht
      rcases List.mem_cons.mp ht with m|m
      · subst t;exact supply certified.1 lo hi pos ok
      · exact ih certified.2 _ m

#print axioms relaxIff
#print axioms accommodate
end Retained

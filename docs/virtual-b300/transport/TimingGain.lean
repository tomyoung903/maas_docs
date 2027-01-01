import Std
/-!
For measured duration y, the gain from replacing p by q, as a fraction,
is (|p-y|-|q-y|)/y. Test any rational bound g/k without division. A
lower bound only needs the two endpoints and p if p lies inside. The
upper bound swaps p and q. All arguments below are integers, so time
can use any common integer unit, including a subdivision of a nanosecond.
-/
namespace TimingGain
def dev (p y : Int) := max (p-y) (y-p)
def AtLeast (p q k g y : Int) := k * (dev p y - dev q y) ≥ g*y
def Endpoints (p q k g a b : Int) :=
  AtLeast p q k g a ∧ AtLeast p q k g b ∧ (a ≤ p → p ≤ b → AtLeast p q k g p)

variable {p q k g a b y : Int}

theorem affine {m c : Int} (l : a ≤ y) (r : y ≤ b)
    (ha : 0 ≤ c + m*a) (hb : 0 ≤ c + m*b) : 0 ≤ c + m*y := by
  by_cases pos : 0 ≤ m
  · exact Int.le_trans ha (Int.add_le_add_left (Int.mul_le_mul_of_nonneg_left l pos) c)
  · have h := Int.mul_le_mul_of_nonneg_left r (show 0 ≤ -m by omega)
    rw [Int.neg_mul,Int.neg_mul] at h
    omega

theorem both (scale : 0 ≤ k) :
    AtLeast p q k g y ↔
      0 ≤ k * (dev p y - (q - y)) - g*y ∧
      0 ≤ k * (dev p y - (y - q)) - g*y := by
  have A := Int.mul_le_mul_of_nonneg_left (show q-y ≤ dev q y from Int.le_max_left _ _) scale
  have B := Int.mul_le_mul_of_nonneg_left (show y-q ≤ dev q y from Int.le_max_right _ _) scale
  unfold AtLeast
  simp only [Int.mul_sub] at *
  cases Int.le_total (q-y) (y-q) with
  | inl e => simp only [dev,Int.max_eq_right e,Int.mul_sub] at *;omega
  | inr e => simp only [dev,Int.max_eq_left e,Int.mul_sub] at *;omega

theorem leftSide (scale : 0 ≤ k) (side : y ≤ p) :
    AtLeast p q k g y ↔
      0 ≤ k*(p-q) + (-g)*y ∧
      0 ≤ k*(p+q) + (-2*k-g)*y := by
  rw [both scale,dev,Int.max_eq_left (by omega : y-p ≤ p-y)]
  constructor <;> rintro ⟨h,r⟩ <;> constructor <;> grind

theorem rightSide (scale : 0 ≤ k) (side : p ≤ y) :
    AtLeast p q k g y ↔
      0 ≤ k*(-p-q) + (2*k-g)*y ∧
      0 ≤ k*(q-p) + (-g)*y := by
  rw [both scale,dev,Int.max_eq_right (by omega : p-y ≤ y-p)]
  constructor <;> rintro ⟨h,r⟩ <;> constructor <;> grind

theorem exact_lower (scale : 0 ≤ k) (l : a ≤ b) :
    (∀ y, a ≤ y → y ≤ b → AtLeast p q k g y) ↔ Endpoints p q k g a b := by
  constructor
  · intro all
    exact ⟨all a (by omega) l,all b l (by omega),all p⟩
  · rintro ⟨A,B,M⟩ y low high
    by_cases side : y ≤ p
    · have right : AtLeast p q k g (min p b) := by
        by_cases t : p ≤ b
        · rw [Int.min_eq_left t];exact M (by omega) t
        · rw [Int.min_eq_right (by omega : b ≤ p)];exact B
      have a1 := (leftSide scale (by omega : a ≤ p)).mp A
      have a2 := (leftSide scale (Int.min_le_left p b)).mp right
      exact (leftSide scale side).mpr ⟨affine low (by omega) a1.1 a2.1,affine low (by omega) a1.2 a2.2⟩
    · have first : AtLeast p q k g (max p a) := by
        by_cases t : a ≤ p
        · rw [Int.max_eq_left t];exact M t (by omega)
        · rw [Int.max_eq_right (by omega : p ≤ a)];exact A
      have a1 := (rightSide scale (Int.le_max_left p a)).mp first
      have a2 := (rightSide scale (by omega : p ≤ b)).mp B
      exact (rightSide scale (by omega : p ≤ y)).mpr
        ⟨affine (by omega) high a1.1 a2.1,affine (by omega) high a1.2 a2.2⟩

theorem exact_upper (scale : 0 ≤ k) (l : a ≤ b) :
    (∀ y, a ≤ y → y ≤ b → k * (dev p y - dev q y) ≤ g*y) ↔
      Endpoints q p k (-g) a b := by
  rw [← exact_lower scale l]
  simp only [AtLeast,Int.neg_mul,Int.mul_sub]
  constructor <;> intro h y lo hi <;> specialize h y lo hi <;> omega

#print axioms exact_lower
#print axioms exact_upper
end TimingGain

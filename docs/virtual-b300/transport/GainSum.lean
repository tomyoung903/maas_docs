import TimingGain

/-!
Each row represents one case. The reported lower and upper bounds on the
improvement in absolute percentage error are in units of 1/k of the
target time, before conversion to percent. The signed difference is
rounded out only at the endpoints. The score itself is never rounded.
-/
namespace TimingGain
def gain (p q k y : Int) := k * (dev p y - dev q y)
def floorOf (p q k a b : Int) :=
  let outside := min (gain p q k a / a) (gain p q k b / b)
  if a ≤ p ∧ p ≤ b then min outside (gain p q k p / p) else outside

theorem bestFloor {p q k a b g : Int} (pos : 0 < a) (sorted : a ≤ b) (scale : 0 ≤ k) :
    g ≤ floorOf p q k a b ↔ ∀ y, a ≤ y → y ≤ b → g*y ≤ gain p q k y := by
  change _ ↔ ∀ y, a ≤ y → y ≤ b → AtLeast p q k g y
  rw [exact_lower scale sorted]
  simp only [Endpoints,AtLeast,floorOf]
  have pb : 0 < b := by omega
  split
  · rename_i h
    have pp : 0 < p := by omega
    simp only [Int.le_min,Int.le_ediv_iff_mul_le pos,Int.le_ediv_iff_mul_le pb,
      Int.le_ediv_iff_mul_le pp,gain,ge_iff_le]
    omega
  · simp only [Int.le_min,Int.le_ediv_iff_mul_le pos,Int.le_ediv_iff_mul_le pb,gain,ge_iff_le]
    omega

structure Row where
  id : Nat
  lo : Int
  hi : Int
  p : Int
  q : Int
  deriving Repr

def Row.lower (r : Row) (k : Int) := floorOf r.p r.q k r.lo r.hi
def Row.upper (r : Row) (k : Int) := -floorOf r.q r.p k r.lo r.hi
def lower (k : Int) (rows : List Row) := (rows.map (fun r => r.lower k)).sum
def upper (k : Int) (rows : List Row) := (rows.map (fun r => r.upper k)).sum

/-- Each selected duration y r is an independent positive integer in the interval.
    A total with numerator n and positive denominator d represents the sum of the
    exact unrounded differences divided by their respective selected times. -/
def total (y : Row → Int) : List Row → Int × Int
  | [] => (0,1)
  | r :: rs =>
    let pair := total y rs
    ((dev r.p (y r) - dev r.q (y r)) * pair.2 + y r * pair.1,y r * pair.2)

theorem aggregate {k : Int} (scale : 0 ≤ k) (rows : List Row) (y : Row → Int)
    (obs : ∀ r ∈ rows, 0 < r.lo ∧ r.lo ≤ y r ∧ y r ≤ r.hi) :
    0 < (total y rows).2 ∧
    lower k rows * (total y rows).2 ≤ k*(total y rows).1 ∧
    k*(total y rows).1 ≤ upper k rows * (total y rows).2 := by
  induction rows with
  | nil => simp [total,lower,upper]
  | cons r rs ih =>
    obtain ⟨pos,lo,hi⟩ := obs r (by simp)
    have valid : 0 < y r := by omega
    have sorted : r.lo ≤ r.hi := by omega
    obtain ⟨d,l,h⟩ := ih (fun s sm => obs s (by simp [sm]))
    have G : r.lower k * y r ≤ gain r.p r.q k (y r) :=
      (bestFloor pos sorted scale).mp (Int.le_refl _) (y r) lo hi
    have H : gain r.p r.q k (y r) ≤ r.upper k * y r := by
      have U : floorOf r.q r.p k r.lo r.hi * y r ≤ gain r.q r.p k (y r) :=
        (bestFloor pos sorted scale).mp (Int.le_refl _) (y r) lo hi
      simp only [gain,Row.upper,Int.neg_mul,Int.mul_sub] at *
      omega
    have v := Int.mul_le_mul_of_nonneg_right G (Int.le_of_lt d)
    have w := Int.mul_le_mul_of_nonneg_right H (Int.le_of_lt d)
    have x := Int.mul_le_mul_of_nonneg_left l (Int.le_of_lt valid)
    have z := Int.mul_le_mul_of_nonneg_left h (Int.le_of_lt valid)
    rw [show lower k (r::rs) = r.lower k + lower k rs by simp [lower],
        show upper k (r::rs) = r.upper k + upper k rs by simp [upper]]
    simp only [total,gain] at v w ⊢
    refine ⟨Int.mul_pos valid d,?_,?_⟩
    · have sum := Int.add_le_add v x
      grind
    · have sum := Int.add_le_add w z
      grind

#print axioms bestFloor
#print axioms aggregate
end TimingGain

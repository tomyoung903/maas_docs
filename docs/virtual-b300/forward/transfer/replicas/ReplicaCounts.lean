import HomeCopies
namespace StackLaw.Copies
set_option maxHeartbeats 2200000

/-- Each warp supplies four 128-byte tags. Two go to each home.
A read also installs the other two on the requesting side. -/
def budget : Nat := 132644864 / 2 / 128
def units : Nat := budget / 8
def charge (n a p : Nat) := 4 * n * (a+1) * 2 + 4 * p * a * 2
def maximum (n a : Nat) := charge n a n

theorem numbers : budget = 518144 ∧ units = 64768 ∧ budget * 2 * 128 = 132644864 := by
  decide +kernel

theorem boundLaw (n a p : Nat) : charge n a p = (n * (a + 1) + p * a) * 8 := by
  simp [charge,Nat.add_mul,Nat.mul_comm,Nat.mul_assoc,Nat.mul_left_comm]
  congr 1
  omega

theorem worst (n a : Nat) : maximum n a = (n * (2*a+1))*8 := by
  unfold maximum
  rw [boundLaw,←Nat.mul_add]
  have eq : a+1+a=2*a+1 := by omega
  rw [eq]

theorem fitTest (n a : Nat) : maximum n a ≤ budget ↔ n * (2*a+1) ≤ units := by
  rw [worst]
  unfold budget units budget
  omega

theorem coldTest (n a p : Nat) : budget < charge n a p ↔ units < n * (a+1) + p*a := by
  rw [boundLaw]
  unfold budget units budget
  omega

theorem increasing (n a : Nat) {i p : Nat} (h : i ≤ p) : charge n a i ≤ charge n a p := by
  rw [boundLaw,boundLaw]
  exact Nat.mul_le_mul_right _ (Nat.add_le_add_left (Nat.mul_le_mul_right _ h) _)

abbrev Part := Bool
def caps (_ : Part) := budget

theorem byCount {α : Type} (n a floor : Nat) (p : Tree Part α)
    (split : Part → Nat) (count : ∀ i, (coldWord i p).length = charge n a (split i))
    (nd : ∀ i, (coldWord i p).Nodup) (ge : ∀ i, floor ≤ split i)
    (high : units < n*(a+1)+floor*a) (r : Nat) :
    walk caps (after caps p r) p = (coldResult p, update (trace p) (blank Part)) := by
  apply everyCold caps p nd _ r
  intro i
  rw [count]
  exact Nat.lt_of_lt_of_le ((coldTest _ _ _).mpr high) (increasing n a (ge i))

theorem byUnion {α : Type} (n a : Nat) (p : Tree Part α)
    (home possible : Ranks Part) (nd : ∀ i, (coldWord i p).Nodup)
    (cover : ∀ i, home i ⊆ coldWord i p) (within : ∀ i, coldWord i p ⊆ possible i)
    (ok : admitted home possible p) (bound : ∀ i, (possible i).length ≤ maximum n a)
    (low : n*(2*a+1) ≤ units) (r : Nat) :
    (walk caps (after caps p (r+1)) p).1 = ideal p :=
  (everyHot home possible caps p nd cover within
    (fun i => Nat.le_trans (bound i) ((fitTest n a).mpr low)) ok r).1

/-- Only the smaller of two initial-placement counts is needed.
The first m blocks visit consecutive logical SM IDs modulo 148. -/
def initial (m : Nat) := min (m/2) (74*(m/148)+(m%148-74))
theorem initialBound (m : Nat) :
    initial m ≤ m/2 ∧ initial m ≤ m - m/2 ∧
    initial m ≤ 74*(m/148)+min (m%148) 74 ∧
    initial m ≤ 74*(m/148)+(m%148-74) := by
  unfold initial
  omega

theorem boundary (p : Nat) (h : p ≤ 16384) :
    (budget < charge 16384 2 p ∧ budget < charge 16384 2 (16384-p)) ↔
    7809 ≤ p ∧ p ≤ 8575 := by
  rw [coldTest,coldTest]
  unfold units budget
  omega

#print axioms byCount
#print axioms byUnion
#print axioms initialBound
#print axioms boundary
end StackLaw.Copies

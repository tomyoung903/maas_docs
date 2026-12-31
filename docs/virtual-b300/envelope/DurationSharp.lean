import DurationComplete
namespace DurationOrder
variable {I J : Type} (a : Domain I J) (x : I → Vec J) (lo hi : I → Nat)

/-- Relative tolerance e/d expands the lower end down, the upper end up.
    The resulting law is in d times the old time unit. Its denominator
    can absorb d. For e ≥ d the lower end is zero. -/
def Within (e d : Nat) :=
  Compatible x (fun i => (d-e)*lo i) (fun i => (d+e)*hi i)

def left (i j : I) (k : J) := lo i*x j k
def right (i j : I) (k : J) := hi j*x i k

def allows (e d p q : Nat) := d*(p-q) ≤ e*(p+q)
def admits (e d : Nat) (i j : I) (k : J) :=
  allows e d (left x lo i j k) (right x hi i j k)

theorem gap (e d p q : Nat) :
    (d-e)*p ≤ (d+e)*q ↔ allows e d p q := by
  unfold allows
  rw [Nat.sub_mul,Nat.add_mul,Nat.mul_sub,Nat.mul_add]
  omega

variable (pos : ∀ i j, 0 < x i j)
include a pos
theorem pairTest (e d : Nat) :
    Within x lo hi e d ↔ ∀ i j, ∃ k, admits x lo hi e d i j k := by
  unfold Within
  rw [complete a _ _ _ pos]
  simp only [Local,admits,left,right,Nat.mul_assoc,gap]

omit a pos in
theorem weaken {e d E D p q : Nat}
    (u : 0 < d) (le : D*e ≤ d*E) (h : allows e d p q) : allows E D p q := by
  apply Nat.le_of_mul_le_mul_left _ u
  calc
    d*(D*(p-q)) = D*(d*(p-q)) := by ac_rfl
    _ ≤ D*(e*(p+q)) := Nat.mul_le_mul_left _ h
    _ = (D*e)*(p+q) := by ac_rfl
    _ ≤ (d*E)*(p+q) := Nat.mul_le_mul_right _ le
    _ = _ := by ac_rfl

omit a pos in
theorem mustPay {e d E D p q : Nat} (u : 0 < p+q)
    (cost : E*(p+q) ≤ D*(p-q)) (h : allows e d p q) : d*E ≤ D*e := by
  apply Nat.le_of_mul_le_mul_right _ u
  calc
    d*E*(p+q) = d*(E*(p+q)) := by ac_rfl
    _ ≤ d*(D*(p-q)) := Nat.mul_le_mul_left _ cost
    _ = D*(d*(p-q)) := by ac_rfl
    _ ≤ D*(e*(p+q)) := Nat.mul_le_mul_left _ h
    _ = _ := by ac_rfl

/-- Certificate of the exact least admissible tolerance E/D.
    A single ordered pair witnesses the lower bound, and any passing
    coordinate per ordered pair establishes attainability. -/
theorem sharp (E D : Nat) (u : 0 < D) (i j : I)
    (critical : ∀ k, let p := left x lo i j k; let q := right x hi i j k
                      0 < p+q ∧ E*(p+q) ≤ D*(p-q))
    (pass : ∀ r s, ∃ k, admits x lo hi E D r s k)
    (e d : Nat) : Within x lo hi e d ↔ d*E ≤ D*e := by
  rw [pairTest a x lo hi pos]
  constructor
  · intro h
    obtain ⟨k,w⟩ := h i j
    exact mustPay (critical k).1 (critical k).2 w
  · intro le r s
    obtain ⟨k,w⟩ := pass r s
    exact ⟨k,weaken u le w⟩

omit a pos in
theorem singleton (i : I) (k : J) (p : 0 < x i k) (h : lo i ≤ hi i) :
    Compatible (fun _ : Unit => x i) (fun _ => lo i) (fun _ => hi i) := by
  refine ⟨projection k (lo i),x i k,p,fun _ => ?_⟩
  change x i k*lo i ≤ lo i*x i k ∧ lo i*x i k ≤ x i k*hi i
  rw [Nat.mul_comm (lo i) (x i k)]
  exact ⟨Nat.le_refl _,Nat.mul_le_mul_left _ h⟩

theorem minimal (order : ∀ i, lo i ≤ hi i) (bad : ¬ Compatible x lo hi) :
    ∃ i j, i ≠ j ∧ ∀ k, hi j*x i k < lo i*x j k := by
  have fail : ¬ Local x lo hi := fun h => bad (sufficient a x lo hi pos h)
  unfold Local at fail
  obtain ⟨i,h⟩ := Classical.not_forall.mp fail
  obtain ⟨j,t⟩ := Classical.not_forall.mp h
  refine ⟨i,j,?_,fun k => Nat.lt_of_not_le (fun w => t ⟨k,w⟩)⟩
  intro e
  subst j
  obtain ⟨k,_⟩ := List.exists_mem_of_ne_nil a.cols a.someCol
  exact t ⟨k,Nat.mul_le_mul_right _ (order i)⟩

#print axioms pairTest
#print axioms sharp
#print axioms singleton
#print axioms minimal
end DurationOrder

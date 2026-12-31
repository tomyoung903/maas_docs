import DurationComplete
/-!
Finite compatibility when one nonnegative extra charge is shared.
The prediction at row i is (F(X_i)+z*m_i)/d with d positive.
All endpoints are integers after a common change of units.
-/
namespace PriceIntervals
open DurationOrder
variable {I J K : Type}
def median (a b c : Nat) := max (min a b) (min (max a b) c)

def Band (f : Nat → Prop) :=
  ∀ a b c, f a → f b → min a b ≤ c → c ≤ max a b → f c

theorem between (u v w : Nat) :
    (min u v ≤ median u v w ∧ median u v w ≤ max u v) ∧
    (min u w ≤ median u v w ∧ median u v w ≤ max u w) ∧
    (min v w ≤ median u v w ∧ median u v w ≤ max v w) := by
  unfold median
  omega

theorem helly (W : K → Nat → Prop)
    (int : ∀ k, Band (W k))
    (pair : ∀ a b, ∃ p, W a p ∧ W b p)
    (xs : List K) : ∃ p, ∀ i ∈ xs, W i p := by
  induction xs with
  | nil => exact ⟨0,by simp⟩
  | cons a xs ih =>
    obtain ⟨u,hu⟩ := ih
    induction xs with
    | nil =>
      obtain ⟨p,w,_⟩ := pair a a
      exact ⟨p,by simpa using w⟩
    | cons b xs sub =>
      obtain ⟨v,hv⟩ := sub (fun i h => hu i (List.mem_cons_of_mem b h))
      obtain ⟨w,ha,hb⟩ := pair a b
      obtain ⟨ab,ac,bc⟩ := between u v w
      refine ⟨median u v w,?_⟩
      intro i mem
      rcases List.mem_cons.mp mem with eq|mem
      · subst i
        exact int a _ _ _ (hv a List.mem_cons_self) ha bc.1 bc.2
      rcases List.mem_cons.mp mem with eq|mem
      · subst i
        exact int b _ _ _ (hu b List.mem_cons_self) hb ac.1 ac.2
      exact int i _ _ _ (hu i (List.mem_cons_of_mem _ mem))
        (hv i (List.mem_cons_of_mem _ mem)) ab.1 ab.2

theorem line (m n a b u v z : Nat)
    (i : m+u*a ≤ n+u*b) (j : m+v*a ≤ n+v*b)
    (h : min u v ≤ z) (k : z ≤ max u v) :
    m+z*a ≤ n+z*b := by
  have up (x : Nat) (fit : m+x*a ≤ n+x*b) (ss : a ≤ b) (y : x ≤ z) :
      m+z*a ≤ n+z*b := by
    have t := Nat.mul_le_mul_left (z-x) ss
    have l : x*a+(z-x)*a = z*a := by rw [← Nat.add_mul];congr 1;omega
    have r : x*b+(z-x)*b = z*b := by rw [← Nat.add_mul];congr 1;omega
    omega
  have down (x : Nat) (fit : m+x*a ≤ n+x*b) (ss : b ≤ a) (y : z ≤ x) :
      m+z*a ≤ n+z*b := by
    have t := Nat.mul_le_mul_left (x-z) ss
    have l : z*a+(x-z)*a = x*a := by rw [← Nat.add_mul];congr 1;omega
    have r : z*b+(x-z)*b = x*b := by rw [← Nat.add_mul];congr 1;omega
    omega
  rcases Nat.le_total a b with le|le
  · by_cases low : u ≤ z
    · exact up u i le low
    · exact up v j le (by omega)
  · by_cases high : z ≤ u
    · exact down u i le high
    · exact down v j le (by omega)

variable (x : I → Vec J) (l h m : I → Nat) (D : Nat)

def ticket (i j : I) (price : Nat) (k : J) :=
  D*l i*x j k + price*(m j*x i k) ≤ D*h j*x i k + price*(m i*x j k)

def edge (i j : I) (price : Nat) :=
  price*m i ≤ D*h i ∧ price*m j ≤ D*h j ∧ ∃ k, ticket x l h m D i j price k

theorem rearrange (i j : I) (price : Nat) (k : J)
    (safe : price*m j ≤ D*h j) :
    ticket x l h m D i j price k ↔
    (D*l i-price*m i)*x j k ≤ (D*h j-price*m j)*x i k := by
  have s := Nat.mul_le_mul_right (x i k) safe
  unfold ticket
  rw [← Nat.mul_assoc price,← Nat.mul_assoc price,Nat.sub_mul,Nat.sub_mul]
  omega

theorem improve (i j : I) (k t : J)
    (better : x j t*x i k ≤ x j k*x i t)
    (p : 0 < x i k) (z : Nat) (safe : z*m j ≤ D*h j)
    (pass : ticket x l h m D i j z k) : ticket x l h m D i j z t := by
  rw [rearrange _ _ _ _ _ _ _ _ _ safe] at pass ⊢
  apply Nat.le_of_mul_le_mul_right _ p
  calc
    _ = (D*l i-z*m i)*(x j t*x i k) := by ac_rfl
    _ ≤ (D*l i-z*m i)*(x j k*x i t) := Nat.mul_le_mul_left _ better
    _ = ((D*l i-z*m i)*x j k)*x i t := by ac_rfl
    _ ≤ ((D*h j-z*m j)*x i k)*x i t := Nat.mul_le_mul_right _ pass
    _ = _ := by ac_rfl

theorem band (p : ∀ i k, 0 < x i k) (i j : I) :
    Band (edge x l h m D i j) := by
  intro u v z a b low high
  obtain ⟨ua,ub,k,ku⟩ := a
  obtain ⟨va,vb,t,tv⟩ := b
  have safe (i : I) (hu : u*m i ≤ D*h i) (hv : v*m i ≤ D*h i) : z*m i ≤ D*h i := by
    by_cases h : z ≤ u
    · exact Nat.le_trans (Nat.mul_le_mul_right _ h) hu
    · exact Nat.le_trans (Nat.mul_le_mul_right _ (show z ≤ v by omega)) hv
  refine ⟨safe i ua va,safe j ub vb,?_⟩
  rcases Nat.le_total (x j t*x i k) (x j k*x i t) with d|d
  · have tu := improve x l h m D i j k t d (p i k) u ub ku
    exact ⟨t,line _ _ _ _ u v z tu tv low high⟩
  · have kv := improve x l h m D i j t k d (p i t) v vb tv
    exact ⟨k,line _ _ _ _ u v z ku kv low high⟩

#print axioms between
#print axioms helly
#print axioms rearrange
#print axioms improve
#print axioms band
end PriceIntervals

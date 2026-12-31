import Std

/-!
A bisection rule for a cost function on integer cutoffs. Larger changes
are better. Negate the function first to find a decrease. No monotonicity,
convexity or smoothness is required. A single midpoint observation per
recursive step is enough if the endpoints are retained.
-/
namespace OneChange

def choose (f : Nat → Int) (a n : Nat) : Prop :=
  (f (a+n) - f (a+n/2)) * (n/2 : Nat) ≤
    (f (a+n/2) - f a) * (n-n/2 : Nat)

instance (f : Nat → Int) (a n : Nat) : Decidable (choose f a n) := by
  unfold choose
  infer_instance

def seek (f : Nat → Int) (a n : Nat) : Nat → Nat
  | 0 => a
  | k+1 =>
      if n ≤ 1 then a
      else if choose f a n then seek f a (n/2) k
      else seek f (a+n/2) (n-n/2) k

theorem part {u v r s x : Int} (pos : 0 < r) (pos' : 0 ≤ s)
    (better : v*r ≤ u*s) (sub : u ≤ r*x) : u+v ≤ (r+s)*x := by
  have b : v ≤ s*x := by
    apply Int.le_of_mul_le_mul_right _ pos
    calc
      _ ≤ u*s := better
      _ ≤ r*x*s := Int.mul_le_mul_of_nonneg_right sub pos'
      _ = _ := by ac_rfl
  rw [Int.add_mul]
  exact Int.add_le_add sub b

theorem result (f : Nat → Int) (a n k : Nat) (hp : 0 < n) (h : n ≤ 2^k) :
    let i := seek f a n k
    a ≤ i ∧ i < a+n ∧ f (a+n)-f a ≤ (n : Int)*(f (i+1)-f i) := by
  induction k generalizing a n with
  | zero =>
    have : n = 1 := by simp at h; omega
    subst n
    simp [seek]
  | succ k ih =>
    simp only [seek]
    split
    · have : n = 1 := by omega
      subst n
      simp
    rw [Nat.pow_succ] at h
    have p : 0 < (n/2 : Nat) := by omega
    have q : 0 < (n-n/2 : Nat) := by omega
    have e : a + n/2 + (n-n/2) = a+n := by omega
    have z : ((n/2 : Nat) : Int) + ((n-n/2 : Nat) : Int) = (n : Int) := by omega
    split
    · next t =>
      obtain ⟨u,v,w⟩ := ih a (n/2) p (by omega)
      refine ⟨u,by omega,?_⟩
      unfold choose at t
      have b := part (by omega) (by omega) t w
      rw [z] at b
      omega
    · next t =>
      obtain ⟨u,v,w⟩ := ih (a+n/2) (n-n/2) q (by omega)
      rw [e] at w
      refine ⟨by omega,by omega,?_⟩
      unfold choose at t
      have b := part (by omega) (by omega) (Int.le_of_lt (Int.lt_of_not_ge t)) w
      rw [Int.add_comm _ ((n/2 : Nat) : Int),z] at b
      omega

def probes (f : Nat → Int) (a n : Nat) : Nat → List Nat
  | 0 => []
  | k+1 =>
      if n ≤ 1 then []
      else (a+n/2) :: (if choose f a n then probes f a (n/2) k
        else probes f (a+n/2) (n-n/2) k)

theorem budget (f : Nat → Int) (a n k : Nat) : (probes f a n k).length ≤ k := by
  induction k generalizing a n with
  | zero => simp [probes]
  | succ k ih =>
    simp only [probes]
    split
    · simp
    split <;> simp [ih]

theorem enough (f g : Nat → Int) (a n k : Nat)
    (lo : f a = g a) (hi : f (a+n) = g (a+n))
    (same : ∀ i ∈ probes f a n k, f i = g i) :
    seek f a n k = seek g a n k := by
  induction k generalizing a n with
  | zero => rfl
  | succ k ih =>
    by_cases h : n ≤ 1
    · simp [seek,h]
    simp only [probes, ite_eq_right h] at same
    have mid := same (a+n/2) List.mem_cons_self
    have eq : choose f a n ↔ choose g a n := by
      unfold choose
      rw [lo,hi,mid]
    simp only [seek, ite_eq_right h, ← eq]
    by_cases c : choose f a n
    · simp only [ite_eq_left c] at same ⊢
      exact ih _ _ lo mid (fun i t => same i (List.mem_cons_of_mem _ t))
    simp only [ite_eq_right c] at same ⊢
    apply ih _ _ mid
    · rw [show a+n/2+(n-n/2) = a+n by omega]; exact hi
    exact fun i t => same i (List.mem_cons_of_mem _ t)

#print axioms result
#print axioms budget
#print axioms enough
end OneChange

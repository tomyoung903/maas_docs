import DurationOrder
namespace DurationOrder
variable {I J : Type} (a : Domain I J)
    (x : I → Vec J) (lo hi : I → Nat)
    (pos : ∀ i j, 0 < x i j)

include a pos
/-- A strict separation on all coordinates, including the constant
    coordinate if present, cannot disappear in one shared law. -/
theorem required (ok : Compatible x lo hi) : Local x lo hi := by
  obtain ⟨f,d,p,h⟩ := ok
  obtain ⟨m,v,div⟩ := multiple a x pos
  intro i j
  apply Classical.byContradiction
  intro bad
  have strict (k : J) : hi j*x i k < lo i*x j k :=
    Nat.lt_of_not_le (fun w => bad ⟨k,w⟩)
  have dom (k : J) : (m*hi j+1)*x i k ≤ m*lo i*x j k := by
    have e := Nat.mul_le_mul_left m (show hi j*x i k + 1 ≤ lo i*x j k from strict k)
    have ub := Nat.le_of_dvd v (div i k)
    rw [Nat.add_mul,Nat.one_mul,Nat.mul_assoc,Nat.mul_assoc]
    rw [Nat.mul_add,Nat.mul_one] at e
    omega
  have u := Nat.le_trans (Nat.mul_le_mul_left _ (h i).1)
    (Nat.le_trans (ratio f _ _ _ _ dom) (Nat.mul_le_mul_left _ (h j).2))
  rw [Nat.add_mul,Nat.one_mul] at u
  have comm : m*hi j*(d*lo i) = m*lo i*(d*hi j) := by ac_rfl
  rw [comm] at u
  have large : 0 < lo i := by
    obtain ⟨k,_⟩ := List.exists_mem_of_ne_nil a.cols a.someCol
    have w := strict k
    by_cases e : lo i = 0
    · rw [e,Nat.zero_mul] at w; omega
    · omega
  have := Nat.mul_pos p large
  omega

/-- Finite interpolation only establishes that a bound is sharp. The
    proof is existential. No coefficients are used to forecast a kernel. -/
theorem sufficient (ok : Local x lo hi) : Compatible x lo hi := by
  obtain ⟨d,p,w⟩ := multiple a x pos
  let g (i : I) (k : J) := projection k (lo i*(d/x i k))
  have self (i : I) (k : J) : (g i k).get (x i) = d*lo i := by
    change lo i*(d/x i k)*x i k = _
    calc
      _ = (x i k*(d/x i k))*lo i := by ac_rfl
      _ = _ := by rw [Nat.mul_div_cancel' (w i k)]
  have other (i j : I) : ∃ k, (g i k).get (x j) ≤ d*hi j := by
    obtain ⟨k,e⟩ := ok i j
    refine ⟨k,?_⟩
    change lo i*(d/x i k)*x j k ≤ _
    calc
      _ = d/x i k*(lo i*x j k) := by ac_rfl
      _ ≤ d/x i k*(hi j*x i k) := Nat.mul_le_mul_left _ e
      _ = (x i k*(d/x i k))*hi j := by ac_rfl
      _ = _ := by rw [Nat.mul_div_cancel' (w i k)]
  have low (i : I) : ∃ f : Law J, ∀ z,
      (∀ k ∈ a.cols, f.get z ≤ (g i k).get z) ∧
      ∃ k ∈ a.cols, f.get z = (g i k).get z := least (g i) a.cols a.someCol
  let fs := fun i => Classical.choose (low i)
  have spec := fun i => Classical.choose_spec (low i)
  obtain ⟨f,m⟩ := most fs a.rows a.someRow
  refine ⟨f,d,p,fun i => ?_⟩
  obtain ⟨all,r,_,eq⟩ := m (x i)
  constructor
  · obtain ⟨k,_,e⟩ := (spec i (x i)).2
    rw [self i k] at e
    exact Nat.le_trans (Nat.le_of_eq e.symm) (all i (a.allRow i))
  · obtain ⟨k,h⟩ := other r i
    rw [eq]
    exact Nat.le_trans ((spec r (x i)).1 k (a.allCol k)) h

theorem complete : Compatible x lo hi ↔ Local x lo hi :=
  ⟨required a x lo hi pos,sufficient a x lo hi pos⟩

#print axioms required
#print axioms sufficient
#print axioms complete
end DurationOrder

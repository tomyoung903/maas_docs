import DurationSharp
namespace DurationOrder
variable {I J K : Type} (a : Domain I J) (x : I → Vec J)
  (lo hi : I → Nat) (z : I → Vec K)

/-- The next model could expose any finite family of additional signals. -/
def extend (i : I) : Vec (J ⊕ K) := Sum.elim (x i) (z i)

def withOne (v : I → Nat) (i : I) : Vec (J ⊕ Unit) :=
  extend x (fun t (_ : Unit) => v t) i

def more (extra : List K) (cover : ∀ k, k ∈ extra) : Domain I (J ⊕ K) where
  rows := a.rows
  cols := a.cols.map Sum.inl ++ extra.map Sum.inr
  someRow := a.someRow
  someCol := by
    have := a.someCol
    simp [this]
  allRow := a.allRow
  allCol := by
    intro k
    cases k with
    | inl j => exact List.mem_append.mpr (.inl (List.mem_map.mpr ⟨j,a.allCol j,rfl⟩))
    | inr u => exact List.mem_append.mpr (.inr (List.mem_map.mpr ⟨u,cover u,rfl⟩))

def rescue (e d : Nat) (i j : I) (v : I → Nat) :=
    (d-e)*lo i*v j ≤ (d+e)*hi j*v i

include a
theorem need (e d : Nat) (i j : I)
    (miss : ∀ k, ¬ admits x lo hi e d i j k)
    (pos : ∀ i k, 0 < x i k) (zp : ∀ i k, 0 < z i k)
    (extra : List K) (cover : ∀ k, k ∈ extra)
    (fits : Within (extend x z) lo hi e d) :
    ∃ k, rescue lo hi e d i j (fun t => z t k) := by
  have all : ∀ i k, 0 < extend x z i k := by
    intro n k
    cases k with
    | inl b => exact pos n b
    | inr b => exact zp n b
  have dom := more a extra cover
  obtain ⟨k,w⟩ := (pairTest dom _ _ _ all e d).mp fits i j
  cases k with
  | inl c => exact False.elim (miss c w)
  | inr c =>
    refine ⟨c,?_⟩
    unfold rescue
    rw [Nat.mul_assoc,Nat.mul_assoc]
    exact (gap _ _ _ _).mpr w

theorem enough (e d : Nat) (v : I → Nat)
    (pos : ∀ i k, 0 < x i k) (vp : ∀ i, 0 < v i)
    (ok : ∀ i j, (∃ k, admits x lo hi e d i j k) ∨ rescue lo hi e d i j v) :
    Within (withOne x v) lo hi e d := by
  have all : ∀ i k, 0 < withOne x v i k := by
    intro i k
    cases k with
    | inl b => exact pos i b
    | inr _ => exact vp i
  apply (pairTest (more a [()] (by simp)) _ _ _ all e d).mpr
  intro i j
  rcases ok i j with ⟨k,h⟩|h
  · exact ⟨.inl k,h⟩
  · refine ⟨.inr (), (gap _ _ _ _).mp ?_⟩
    unfold rescue at h
    rw [Nat.mul_assoc,Nat.mul_assoc] at h
    exact h

/-- A bounded signal can only help if the required ratio lies within
    its range. The comparison is at a single fixed ordered pair. -/
theorem spanNeeded (e d : Nat) (i j : I) (p q : Nat)
    (miss : ∀ k, ¬ admits x lo hi e d i j k)
    (pos : ∀ i k, 0 < x i k) (zp : ∀ i k, 0 < z i k)
    (extra : List K) (cover : ∀ k, k ∈ extra)
    (equality : q*((d-e)*lo i) = p*((d+e)*hi j))
    (positive : 0 < (d+e)*hi j)
    (fits : Within (extend x z) lo hi e d) :
    ∃ k, p*z j k ≤ q*z i k := by
  obtain ⟨k,h⟩ := need a x lo hi z e d i j miss pos zp extra cover fits
  refine ⟨k,Nat.le_of_mul_le_mul_left ?_ positive⟩
  calc
    _ = (p*((d+e)*hi j))*z j k := by ac_rfl
    _ = q*((d-e)*lo i)*z j k := by rw [equality]
    _ = q*((d-e)*lo i*z j k) := by ac_rfl
    _ ≤ q*((d+e)*hi j*z i k) := Nat.mul_le_mul_left q h
    _ = _ := by ac_rfl
#print axioms need
#print axioms enough
#print axioms spanNeeded
end DurationOrder

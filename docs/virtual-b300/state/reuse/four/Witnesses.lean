import Slack
namespace Retained
open SectorLife.WarmClock

/-- The six arms used for the two independent necessary inequalities.
The first four already exclude 3% with no padding or with 32 ns.
The only count assumptions are the gaps and order in separation. -/
def evidence (u v x y z : Nat) : Group :=
  [⟨0,7393,7488⟩,⟨u,8096,9471⟩,⟨v,8704,10208⟩,
   ⟨x,11040,11488⟩,⟨y,10016,10976⟩,⟨z,11712,12096⟩]
def separation (T u v x y z : Nat) : Prop :=
  T+u ≤ v ∧ v ≤ x ∧ T+v ≤ y ∧ y ≤ z
def Supports (w : Case) (u v x y z : Nat) :=
  evidence u v x y z ⊆ w.arms ∧ separation w.tags u v x y z

theorem necessary {w : Case} {u v x y z c δ e d : Nat}
    (fact : Supports w u v x y z) (fit : fits (relax δ w) c e d) :
    budget δ e d := by
  obtain ⟨mem,s1,s2,s3,s4⟩ := fact
  have row (r : Entry) (inSet : r ∈ evidence u v x y z) :
      extend δ r ∈ (relax δ w).arms := List.mem_map.mpr ⟨r,mem inSet,rfl⟩
  have one : (d-e)*max 1 (8096-δ) ≤ (d+e)*(7488+δ) ∨
      (d-e)*max 1 (11040-δ) ≤ (d+e)*(10208+δ) :=
    obstruction fit (row ⟨0,7393,7488⟩ (by simp [evidence]))
      (row ⟨u,8096,9471⟩ (by simp [evidence]))
      (row ⟨v,8704,10208⟩ (by simp [evidence]))
      (row ⟨x,11040,11488⟩ (by simp [evidence])) s1 (Nat.zero_le u) s2
  have two : (d-e)*max 1 (8704-δ) ≤ (d+e)*(7488+δ) ∨
      (d-e)*max 1 (11712-δ) ≤ (d+e)*(10976+δ) :=
    obstruction fit (row ⟨0,7393,7488⟩ (by simp [evidence]))
      (row ⟨v,8704,10208⟩ (by simp [evidence]))
      (row ⟨y,10016,10976⟩ (by simp [evidence]))
      (row ⟨z,11712,12096⟩ (by simp [evidence])) s3 (Nat.zero_le v) s4
  rw [relaxIff (by decide),relaxIff (by decide)] at one two
  unfold budget
  unfold covers at one two
  omega

/-- Any common fraction of promoted stores, rounded down by count.
Read tags always promote. Target writes can be rounded up instead,
or be fewer. No fraction is inferred from the observations. -/
def floorPart (n d N a : Nat) := d*a ≤ N*n ∧ N*n < d*(a+1)
theorem fraction {n d t a b i j k : Nat} (denom : 0 < d)
    (target : d*t ≤ 35876*n + d)
    (p : floorPart n d 229376 a) (q : floorPart n d 294912 b)
    (r : floorPart n d 589824 i) (s : floorPart n d 393216 j)
    (u : floorPart n d 1310720 k) :
    separation (35968+t) (229376+a) (294912+b) (589824+i) (393216+j) (1310720+k) := by
  unfold floorPart at *
  simp only [Nat.mul_add,Nat.mul_one] at *
  unfold separation
  refine ⟨Nat.le_of_mul_le_mul_left ?_ denom,Nat.le_of_mul_le_mul_left ?_ denom,
    Nat.le_of_mul_le_mul_left ?_ denom,Nat.le_of_mul_le_mul_left ?_ denom⟩ <;>
    simp only [Nat.mul_add] <;> omega

#print axioms necessary
#print axioms fraction
end Retained

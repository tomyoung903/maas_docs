import Std
namespace Forecast
set_option maxHeartbeats 3600000
abbrev Matrix := Array (Array Nat)
def value (v : Matrix) (r i : Nat) : Nat := (v[r]?.getD #[])[i]?.getD 0

-- Times and overheads measured in a common unit. The clock acts only on
-- conversion. One offset per hypothesis is shared across all positions.
def explains (v : Matrix) (n lo hi : Nat) (h t : Nat → Nat) : Prop :=
  ∀ r, r < 8 → ∀ i, i < n →
    value v r i * lo + h r ≤ t i ∧ t i ≤ value v r i * hi + h r

def possible (v : Matrix) (n lo hi : Nat) : Prop :=
  ∃ h t, explains v n lo hi h t

def check (v : Matrix) (n lo hi : Nat) (h t : Array Nat) : Bool :=
  (List.range 8).all fun r => (List.range n).all fun i =>
    decide (value v r i * lo + (h[r]?.getD 0) ≤ (t[i]?.getD 0) ∧
            (t[i]?.getD 0) ≤ value v r i * hi + (h[r]?.getD 0))
theorem useTable {v : Matrix} {n lo hi : Nat} {h t : Array Nat}
    (ok : check v n lo hi h t = true) :
    explains v n lo hi (fun r => h[r]?.getD 0) (fun i => t[i]?.getD 0) := by
  simpa only [check,List.all_eq_true,List.mem_range,decide_eq_true_eq,explains] using ok

theorem enlarge {v : Matrix} {n a b low high : Nat} {h t : Nat → Nat}
    (p : explains v n a b h t) (ha : 0 < a) (ratio : b * low ≤ a * high) :
    possible v n low high := by
  refine ⟨fun r => (h r * low) / a,fun i => (t i * low) / a,?_⟩
  intro r hr i hi
  obtain ⟨l,u⟩ := p r hr i hi
  have norm (w x c : Nat) :
      (w*a*c + x) / a = w*c + x / a := by
    rw [Nat.mul_right_comm w a c,Nat.add_comm,Nat.add_mul_div_right _ _ ha,Nat.add_comm]
  constructor
  · have left := Nat.div_le_div_right (Nat.mul_le_mul_right low l) (c:=a)
    rw [Nat.add_mul,norm] at left
    exact left
  · have right := Nat.mul_le_mul_right low u
    have bound := Nat.mul_le_mul_left (value v r i) ratio
    rw [← Nat.mul_assoc,← Nat.mul_assoc,Nat.mul_right_comm (value v r i) a high] at bound
    rw [Nat.add_mul] at right
    have fin := Nat.div_le_div_right (Nat.le_trans right (Nat.add_le_add_right bound (h r*low))) (c:=a)
    rw [Nat.add_comm (value v r i * high * a),Nat.add_mul_div_right _ _ ha,Nat.add_comm] at fin
    exact fin
#print axioms enlarge
end Forecast

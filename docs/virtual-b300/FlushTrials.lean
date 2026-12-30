import FlushBound
namespace FlushRows
def shortTimes : List Nat := [2784, 2752, 2816, 2752, 2816, 2784, 2784, 2752, 2720, 2815, 2721, 2784, 2720, 2753, 2752, 2752, 2752, 2752, 2752, 2816, 2784, 2784, 2816, 2752, 2784, 2848, 2720, 2752, 2720, 2752, 2816]
def longTimes : List Nat := [5888, 5824, 5920, 5792, 5824, 5889, 5952, 5792, 5792, 5824, 5760, 5856, 5984, 5857, 5824, 5824, 5888, 5760, 5920, 5824, 6016, 5920, 5761, 5792, 5760, 5888, 6049, 5824, 5824, 5792, 5952]
def median31 (l : List Nat) (m : Nat) : Bool :=
  l.length == 31 && (l.filter (· ≤ m)).length ≥ 16 && (l.filter (m ≤ ·)).length ≥ 16

theorem observed :
    median31 shortTimes 2752 = true ∧ median31 longTimes 5824 = true ∧
    2720 ∈ shortTimes ∧ 6049 ∈ longTimes ∧
    shortTimes.all (fun x => 2720 ≤ x) = true ∧
    longTimes.all (fun y => y ≤ 6049) = true := by decide +kernel

theorem all_pairs {j a b d p q x y u v : Nat}
    (m : (j,a,b) ∈ data) (pos : d > 0) (extra : nondecreasing d a b p q)
    (small : u ∈ shortTimes) (big : v ∈ longTimes)
    (left : u*d ≤ x + 2*d) (right : y ≤ v*d + 2*d) :
    ¬ (within3 p x ∧ within3 q y) := by
  have su : 2720 ≤ u := of_decide_eq_true (List.all_eq_true.mp observed.2.2.2.2.1 u small)
  have sv : v ≤ 6049 := of_decide_eq_true (List.all_eq_true.mp observed.2.2.2.2.2 v big)
  have sl := Nat.mul_le_mul_right d su
  have sr := Nat.mul_le_mul_right d sv
  exact no_three m pos extra (by omega) (by omega)

#print axioms observed
#print axioms all_pairs
end FlushRows

import SenseData
/-!
Validation only. All times below are profiler activity durations in ns.
Each round has two graphs, in randomized order. Each graph runs six times.
Position zero means FlashInfer ran first in that round. The predecessor of
its first launch is FlashInfer iff vLLM was first in the preceding round.
-/
namespace Sense
set_option maxRecDepth 9000
set_option maxHeartbeats 8000000

def atFront := ((initial :: turns.map Turn.position).zip turns).filter
    fun p => p.2.position == 0
def same := (atFront.filter fun p => p.1 == 1).map fun p => p.2.first
def other := (atFront.filter fun p => p.1 == 0).map fun p => p.2.first

theorem groups : turns.length = 41 ∧ atFront.length = 22 ∧
    same.length = 12 ∧ other.length = 10 ∧
    (same.all fun n => 6944 ≤ n && n ≤ 7168) = true ∧
    (other.all fun n => 11137 ≤ n && n ≤ 11552) = true ∧
    6944 ∈ same ∧ 7168 ∈ same ∧ 11137 ∈ other ∧ 11552 ∈ other := by decide +kernel

theorem split {a b : Nat} (ha : a ∈ same) (hb : b ∈ other) :
    6944 ≤ a ∧ a ≤ 7168 ∧ 11137 ≤ b ∧ b ≤ 11552 := by
  obtain ⟨_,_,_,_,l,h,_⟩ := groups
  have x := List.all_eq_true.mp l _ ha
  have y := List.all_eq_true.mp h _ hb
  simp at x y
  omega

/-- For any prediction n/d, its relative error on one of u and v is
    at least (h-l)/(h+l). The inequalities use exact cross-products. -/
theorem conflict {u v l h : Nat} (a : u ≤ l) (b : h ≤ v) (n d : Nat) :
    2*h*u*d ≤ (h+l)*n ∨ (h+l)*n ≤ 2*l*v*d := by
  have left := Nat.mul_le_mul_right d (Nat.mul_le_mul_left (2*h) a)
  have right := Nat.mul_le_mul_right d (Nat.mul_le_mul_left (2*l) b)
  have eq : 2*h*l*d = 2*l*h*d := by rw [Nat.mul_right_comm 2 h l]
  omega

/-- This applies to every one of the 120 pairs, even allowing independent
    errors of 111 ns on both observations. Lower bound 3747 / 18305. -/
theorem robust {a b u v : Nat} (ha : a ∈ same) (hb : b ∈ other)
    (x : u ≤ a+111) (y : b ≤ v+111) (n d : Nat) :
    22052*u*d ≤ 18305*n ∨ 18305*n ≤ 14558*v*d := by
  have z := split ha hb
  exact conflict (l:=7279) (h:=11026) (by omega) (by omega) n d

/-- At the two extremes every single estimate misses by at least 72/289.
    Both endpoints are observations at the same round position. -/
theorem lower (n d : Nat) :
    ∃ a ∈ same, ∃ b ∈ other, 361*a*d ≤ 289*n ∨ 289*n ≤ 217*b*d := by
  obtain ⟨_,_,_,_,_,_,l,_,_,h⟩ := groups
  exact ⟨6944,l,11552,h,by omega⟩

/-- A matching constant estimate. This is a sharp impossibility threshold
    for a predictor with no history. It is never used as a machine input. -/
theorem tight {a : Nat} (h : a ∈ same ++ other) :
    217*a ≤ 2506784 ∧ 2506784 ≤ 361*a := by
  obtain ⟨_,_,_,_,_,_,l,_,_,u⟩ := groups
  rcases List.mem_append.mp h with x | x
  · have k := split x u
    omega
  · have k := split l x
    omega

def below (p : Nat × List Nat) (n : Nat) := decide (n*7672320 < p.1*24576*1000)
def countBelow (p : Nat × List Nat) := (p.2.filter (below p)).length
def belowFull (p : Nat × List Nat) (n : Nat) := decide (n*2032 < Swi.floorTicks p.1 * 1000)

theorem totals : runs.length = 31 ∧ (runs.all fun p => p.2.length == 41) = true ∧
    (runs.map countBelow).sum = 444 ∧
    (runs.filter fun p => countBelow p == 41).length = 9 ∧
    (runs.filter fun p => countBelow p ≥ 21).length = 11 ∧
    (runs.filter fun p => (p.2.filter (belowFull p)).length ≥ 21).length = 12 := by
  decide +kernel

theorem sample : (2832,turns.map Turn.sixth) ∈ runs ∧
    (turns.all fun p => p.sixth ≤ 7392) = true ∧
    (turns.map Turn.sixth).contains 7392 = true ∧
    2832*8*Swi.demand = 69599232 := by
  rw [Swi.volume.1]
  decide +kernel

/-- Give the memory traffic all the measured time. Even if there are no
    instruction costs, a budget of 7,672.32 B/ns cannot pay all the bytes. -/
theorem missing {p : Turn} (h : p ∈ turns) (paid : Nat) (f : 1000*paid ≤ 7672320*p.sixth) :
    paid + 12885443 ≤ 2832*8*Swi.demand := by
  have x := List.all_eq_true.mp sample.2.1 p h
  simp at x
  rw [Swi.volume.1]
  omega

/-- Stress test with a more permissive 9 TB/s and 111 extra nanoseconds. -/
theorem generous {p : Turn} (h : p ∈ turns) (paid : Nat) (f : paid ≤ 9000*(p.sixth+111)) :
    paid + 2072232 ≤ 2832*8*Swi.demand := by
  have x := List.all_eq_true.mp sample.2.1 p h
  simp at x
  rw [Swi.volume.1]
  omega

#print axioms robust
#print axioms lower
#print axioms tight
#print axioms totals
#print axioms missing
#print axioms generous
end Sense

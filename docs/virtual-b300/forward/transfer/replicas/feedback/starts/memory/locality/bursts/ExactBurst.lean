import ThirtyTwo
namespace SourceTime.Burst.Fast
set_option maxHeartbeats 1800000

def largest (v : Nat → Nat) (xs : List Nat) :=
    xs.foldr (fun i s => max (v i) s) 0
theorem dominates {xs : List Nat} {i : Nat} (m : i ∈ xs) (v : Nat → Nat) :
    v i ≤ largest v xs := by
  induction xs with
  | nil => contradiction
  | cons a xs ih =>
    rw [largest,List.foldr_cons]
    rcases List.mem_cons.mp m with e | h
    · rw [e];exact Nat.le_max_left _ _
    · exact Nat.le_trans (ih h) (Nat.le_max_right _ _)
theorem atMost {v : Nat → Nat} {t : Nat} (w : ∀ j, v j ≤ t) (xs : List Nat) :
    largest v xs ≤ t := by
  induction xs with
  | nil => exact Nat.zero_le _
  | cons a xs ih => exact Nat.max_le.mpr ⟨w a,ih⟩

-- Executable entry points. n is the index of the last read.
def service (k n : Nat) := largest (value k n) (tests k n)
def complete (k n : Nat) := due (service k n)

theorem exactService {k : Nat} (hk : 0<k) (n : Nat) :
    service k n = soon k n := by
  obtain ⟨j,m,a⟩:=covers hk n
  exact Nat.le_antisymm (atMost (valid hk n) _) (Nat.le_trans a (dominates m _))

theorem optimal {k : Nat} (hk : 0<k) (n : Nat) (x : Prefix k n) :
    (tests k n).length ≤ 32 ∧
    finish (optimum hk).t d n = complete k n ∧ complete k n ≤ finish x.t d n := by
  rw [complete,exactService hk n]
  exact ⟨count k n,minimum hk x⟩

theorem largeBurst :
    complete 7337 999999999999999999999999999999 = 135613845321795565170362359026 := by decide +kernel
#print axioms optimal
#print axioms largeBurst
end SourceTime.Burst.Fast

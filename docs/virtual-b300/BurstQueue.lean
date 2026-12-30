import OrderedClock
/-!
Given any serialized sequence of positive requests, the last service
credit equals the maximum of a finite set of suffixes. Each suffix is
priced at the issue of its first request plus the service of all bytes
from that point onward. No assumption about how the order arose.
-/
namespace BurstQueue
open Fabric
structure Request where
  time : Nat
  bytes : Nat
  deriving Inhabited, Repr

def demand (xs : List Request) := (xs.map Request.bytes).sum
def send (c : Chip) (z : Nat) (xs : List Request) :=
  xs.foldl (fun q r => reserve c q r.time r.bytes) z

def latest (c : Chip) : List Request → Nat
  | [] => 0
  | x::xs => max (x.time*c.rate+demand (x::xs)*c.khz) (latest c xs)

theorem wait_or_busy (c : Chip) (z : Nat) (xs : List Request) :
    send c z xs = max (z+demand xs*c.khz) (latest c xs) := by
  induction xs generalizing z with
  | nil => simp [send,demand,latest]
  | cons x xs ih =>
    change send c (reserve c z x.time x.bytes) xs = _
    rw [ih,latest]
    have hh : demand (x::xs) = x.bytes+demand xs := rfl
    rw [hh,Nat.add_mul]
    unfold reserve
    omega

theorem exact (c : Chip) (xs : List Request) : send c 0 xs = latest c xs := by
  rw [wait_or_busy]
  cases xs with
  | nil => simp [latest,demand]
  | cons x xs => rw [latest]; omega

/-- An arbitrary cut gives a lower bound on final service. -/
theorem suffix_floor (c : Chip) (a : List Request) (x : Request) (b : List Request) :
    x.time*c.rate + demand (x::b)*c.khz ≤ send c 0 (a ++ x::b) := by
  rw [exact]
  induction a with
  | nil => exact Nat.le_max_left _ _
  | cons y ys ih =>
    change _ ≤ latest c (y :: (ys ++ x::b))
    rw [latest]
    exact Nat.le_trans ih (Nat.le_max_right _ _)

theorem critical_cut (c : Chip) (xs : List Request) (ne : xs ≠ []) :
    ∃ a x b, xs = a ++ x :: b ∧
        send c 0 xs = x.time*c.rate + demand (x::b)*c.khz := by
  rw [exact]
  induction xs with
  | nil => contradiction
  | cons x xs ih =>
    by_cases h : latest c xs ≤ x.time*c.rate + demand (x::xs)*c.khz
    · exact ⟨[],x,xs,rfl, by rw [latest]; omega⟩
    · have nx : xs ≠ [] := by
        intro e
        subst xs
        simp [latest] at h
      obtain ⟨a,y,b,eq,e⟩ := ih nx
      refine ⟨x::a,y,b,by rw [eq]; rfl,?_⟩
      rw [latest]
      omega

#print axioms wait_or_busy
#print axioms critical_cut
#print axioms suffix_floor
end BurstQueue

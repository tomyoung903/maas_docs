import LandingBytes
/-!
The prior theorem fixes the calendar of existing reservations. Here the next
consumer of the port can move. The four return ticks are stipulated inputs
to the reservation rule. They are not claimed to come from an actual CTA.
-/
namespace ReturnDelay.Counterexample
open Routed Routed.Port UnitSlot

def calendar (b : ByteArray) (m : UInt8) (issue : Nat) : List Nat → ByteArray
  | [] => b
  | x :: xs =>
    let t := earliest b issue x 1 m
    calendar (reserve b t 1 m) m issue xs

def times := [1,2,3,34]
def wholeAt := earliest ByteArray.empty 0 34 4 1
def wholeBank := reserve ByteArray.empty wholeAt 4 1
def splitAt := untilFree ByteArray.empty 1 0 times
def splitBank := calendar ByteArray.empty 1 0 times
def tensor (b : ByteArray) := opening b 1 32 3
def pairCost (last : Nat) (b : ByteArray) := max (max 4 last) (tensor b + 36)

theorem same_copy : wholeAt + 4 = 38 ∧ splitAt = 35 := by decide +kernel
theorem fastest : ∀ d : Nat,
    Can (available ByteArray.empty 1 1) d (times.map (max 1)) ↔ 35 ≤ d := by
  intro d
  rw [← same_copy.2]
  exact (unit_optimal ByteArray.empty 1 (by decide) 0 d times).symm

theorem other_work : tensor wholeBank = 1 ∧ tensor splitBank = 35 := by decide +kernel
theorem whole_pair : pairCost (wholeAt+4) wholeBank = 38 ∧ pairCost splitAt splitBank = 71 := by
  unfold pairCost
  rw [same_copy.1,same_copy.2,other_work.1,other_work.2]
  decide
theorem local_global :
    splitAt < wholeAt+4 ∧ pairCost (wholeAt+4) wholeBank < pairCost splitAt splitBank := by
  rw [whole_pair.1,whole_pair.2,same_copy.1,same_copy.2]
  decide
end ReturnDelay.Counterexample
#print axioms ReturnDelay.Counterexample.fastest
#print axioms ReturnDelay.Counterexample.local_global

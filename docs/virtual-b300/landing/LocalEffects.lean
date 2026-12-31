import LandingExample
open Routed ReturnDelay ReturnDelay.UnitSlot ReturnDelay.Counterexample
set_option maxHeartbeats 0
set_option maxRecDepth 64000
namespace OneCopy
/- The prefix data are taken from the two binary replays. We translate
      ticks by the issue of the selected copy, using zero for the issue.
      The kernel checks local completion, intervening reservations and the
      first available slot for the later instruction. The complete launch
      trajectories are independently checked outside these theorems. -/

def book (b : ByteArray) (xs : List (Nat × Nat × UInt8)) : ByteArray :=
   xs.foldl (fun a x => reserve a x.1 x.2.1 x.2.2) b

def legal : ByteArray → List (Nat × Nat × UInt8) → Bool
  | _, [] => true
  | b, (t,w,m) :: xs => decide (opening b t w m = t) && legal (reserve b t w m) xs

def tensors (b : ByteArray) (ready first second : Nat) : Nat × Nat × ByteArray :=
   let a := opening b (max ready first) 48 3
   let v := reserve b a 48 3
   let c := opening v (max (a+71) second) 48 3
   (a,c,reserve v c 48 3)
namespace At32
def origin : Nat := 48310
def initial : ByteArray := ⟨#[1,3,0,3,0,3,0,2,0,2,2,1,0,1,1,1,0,3,0,0,0,2,2,2,1,1,0,1,0,1,1,3,0,2,0,3,2,2,2,3,2,2,2,0,3,3,1,0,2,0,3,0,1,1,3,0,3,1,0,0,3,0,2,0,1]⟩
def bits : UInt8 := 2
def arrivals : List Nat := [58,66,68,64]
def oneStart := earliest initial 0 68 4 bits
def oneBank := reserve initial oneStart 4 bits
def manyBank := calendar initial bits 0 arrivals
theorem delivery : origin+oneStart+4 = 48382 ∧ origin + untilFree initial bits 0 arrivals = 48379 := by decide +kernel
theorem best (d : Nat) :
    Can (Port.available initial 1 bits) d (arrivals.map (max 1)) ↔ 69 ≤ d := by
  have hh : untilFree initial bits 0 arrivals = 69 := by decide +kernel
  rw [← hh]
  exact (unit_optimal initial bits (by decide) 0 d arrivals).symm
def tensorPair (b : ByteArray) := tensors b 0 47 59
def common (b : ByteArray) := (tensorPair b).2.2
theorem earlier :
    origin+(tensorPair oneBank).1 = 48382 ∧
    origin+(tensorPair manyBank).1 = 48379 ∧
    origin+(tensorPair oneBank).2.1 = 48453 ∧
    origin+(tensorPair manyBank).2.1 = 48450 := by decide +kernel
def extra : List (Nat × Nat × UInt8) := [(129,1,1),(139,1,1)]
theorem between : legal (common oneBank) extra = true ∧ legal (common manyBank) extra = true := by decide +kernel
def later (b : ByteArray) := origin + opening (book (common b) extra) 141 1 1
theorem changed : later oneBank = 48451 ∧ later manyBank = 48498 := by decide +kernel
#print axioms changed
#print axioms best
end At32
namespace At56
def origin : Nat := 15971
def initial : ByteArray := ⟨#[1,0,0,0,1,0,1,0,1,0,0,0,1,0,3,0,1,0,3,0,2,0,2,0,1,1,1,0,2,0,0,0,2,0,2,0,2,0,0,0,1,1,1,0,1,0,2,0,0,0,0,0,0,2,2,2,0,2,0,2,2,2,0,0,0,2,0,2,0,2,0,2]⟩
def bits : UInt8 := 1
def arrivals : List Nat := [79,75,73,77]
def oneStart := earliest initial 0 79 4 bits
def oneBank := reserve initial oneStart 4 bits
def manyBank := calendar initial bits 0 arrivals
theorem delivery : origin+oneStart+4 = 16054 ∧ origin + untilFree initial bits 0 arrivals = 16051 := by decide +kernel
theorem best (d : Nat) :
    Can (Port.available initial 1 bits) d (arrivals.map (max 1)) ↔ 80 ≤ d := by
  have hh : untilFree initial bits 0 arrivals = 80 := by decide +kernel
  rw [← hh]
  exact (unit_optimal initial bits (by decide) 0 d arrivals).symm
def common (b : ByteArray) := b
def extra : List (Nat × Nat × UInt8) := [(89,4,1),(95,4,2),(105,4,2),(112,4,2),(47,4,2),(55,4,1),(63,4,1),(116,4,2),(70,1,1),(72,4,2),(76,4,2),(80,4,2)]
theorem between : legal (common oneBank) extra = true ∧ legal (common manyBank) extra = true := by decide +kernel
def later (b : ByteArray) := origin + opening (book (common b) extra) 81 4 1
theorem changed : later oneBank = 16054 ∧ later manyBank = 16052 := by decide +kernel
#print axioms changed
#print axioms best
end At56
theorem opposite :
    At32.later At32.oneBank + 47 = At32.later At32.manyBank ∧
    At56.later At56.manyBank + 2 = At56.later At56.oneBank := by
  rw [At32.changed.1,At32.changed.2,At56.changed.1,At56.changed.2]
  decide
#print axioms opposite
end OneCopy

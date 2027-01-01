import DirectClock
/-!
RMS 4384 by 7680. Two 516-operation paths with eight or seven active
16-sector slices per buffer. Identity is 64 times SM plus local warp.
A CTA has four consecutive warps. Bank 0 is for local warp eligibility,
then banks 1–6 are the six wait-mask fields. Each SM has four issue
ports and 28 local unit clocks plus one shared memory instruction port.
Three clocks per CTA track copies and the two barrier generations.
-/
namespace Direct.Rms
open OrderTransfer

structure Op where
  unit : Nat
  localTicks : Nat
  gap : Nat
  wr : Nat
  rd : Nat
  mask : Nat
  copy : Bool
  barrier : Bool
  drain : Bool
  slice : Nat
  deriving Inhabited

def origin (w : Nat) := w*1036
def count (w : Nat) := if w < 4 then 1036 else 240
def row (w id : Nat) := origin w + id / 64 + (id % 64 / 4)*148
def active (w id : Nat) := id < 148*64 ∧ row w id < origin w + count w
instance (w id : Nat) : Decidable (active w id) := by unfold active; infer_instance

def first (w id k : Nat) : Nat :=
  (if k ≤ 8 then 480 * row w id
   else if k ≤ 16 then 2104320
   else 2104800 + 480 * row w id) +
  16 * (id%4) + 64*((k-1)%8)

def slice (w id k : Nat) : List Access :=
  if k == 0 then []
  else (List.range 16).map fun j =>
    if k ≤ 16 then .read (first w id k+j) else .write (first w id k+j)

def inRange (id k : Nat) := 1 ≤ k ∧ k ≤ 24 ∧ (k-1)%8*4+id%4 < 30
instance (id k : Nat) : Decidable (inRange id k) := by unfold inRange; infer_instance

theorem row_ok {w id : Nat} (n : w < 5) (a : active w id) : row w id < 4384 := by
  have g := a.2
  unfold origin count at g
  split at g <;> omega

theorem slice_ok {w id k : Nat} (n : w < 5) (a : active w id)
    (s : k = 0 ∨ inRange id k) : ∀ z ∈ slice w id k, Legal 526200 z := by
  have b := row_ok n a
  rcases s with rfl|s
  · simp [slice]
  intro z mem
  have p : 1 ≤ k := s.1
  have ne : k ≠ 0 := by omega
  simp only [slice,beq_iff_eq,ne,ite_false,List.mem_map,List.mem_range] at mem
  obtain ⟨j,h,rfl⟩ := mem
  unfold inRange at s
  split
  · simp only [Legal,first]
    split <;> omega
  · trivial

def tableSize := 148*64*7+148*33+148*16*3

def needs (base mask : Nat) : List Nat :=
  ((List.range 6).filter (fun j => mask.testBit j)).map (fun j => base+1+j)

def make (w id pc : Nat) (a : Op) : Grant :=
  let sm := id/64
  let port := id%4
  let own := id*7
  let group := 148*64*7+sm*33
  let send := group+port
  let pipe := group+4+(if a.unit = 7 then 28 else port*7+a.unit)
  let cta := 148*64*7+148*33+(id/4)*3
  let wait := if pc = 142 then [cta+1] else if pc = 171 then [cta+2] else []
  let gates := if a.drain then cta::wait else wait
  let ack := if a.barrier then [(cta+(if pc=141 then 1 else 2),1)] else []
  let read := if a.rd < 6 then (own+1+a.rd,a.localTicks)::ack else ack
  let later := if a.copy then [cta] else []
  let dst := if a.wr < 6 then (own+1+a.wr)::later else later
  ⟨own::send::pipe::(gates ++ needs own a.mask),
   (own,a.gap)::(send,1)::(pipe,a.localTicks)::read,dst,a.localTicks,slice w id a.slice,0⟩

theorem make_ok {w id : Nat} (pc : Nat) (a : Op) (n : w < 5) (v : active w id)
    (s : a.slice = 0 ∨ inRange id a.slice) : Valid 526200 (make w id pc a) :=
  slice_ok n v s

theorem counts :
    ((4*1036+240) * 4 * 516 = 9048576) ∧
    ((4*1036+240) * (8+8+7+7) * 3 = 394560) ∧
    ((4*1036+240) * 480 * 2 = 4208640) ∧
    4384 * 7680 * 2 / 32 = 2104320 ∧ 526200 < 1036288 := by decide +kernel

#print axioms make_ok
#print axioms counts
end Direct.Rms

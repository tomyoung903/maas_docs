import PortRows
namespace PortClock
set_option maxRecDepth 20000
set_option maxHeartbeats 30000000

def first (r : Sample) := r.hi.foldl min 100000
def last (r : Sample) := r.hi.foldl max 0
def inBetween (r : Sample) : Bool :=
  r.lo.size == 8 && r.hi.size == 8 && r.lo.foldl min 100000 == 0 &&
  r.lo.foldl max 0 < first r && last r < 100000 &&
  2*r.n+2 < first r && first r < 4*r.n-1

theorem misses : bank.length = 123 ∧ bank.all inBetween = true := by decide +kernel

def series (f : Sample → Nat) := rounds.map fun (a,_,c) => f c - f a
def summary (xs : List Nat) (lo med hi : Nat) : Bool :=
  xs.length == 41 && xs.foldl min 100000 == lo && xs.foldl max 0 == hi &&
  (xs.filter (· ≤ med)).length ≥ 21 && (xs.filter (med ≤ ·)).length ≥ 21

theorem lengths : rounds.all (fun (a,b,c) => a.n == 64 && b.n == 192 && c.n == 320 &&
    first a < first b && first b < first c && last a < last b && last b < last c) = true := by
  decide +kernel

theorem firstDone : summary (series first) 821 893 1030 = true := by decide +kernel
theorem lastDone : summary (series last) 994 1024 1062 = true := by decide +kernel

def clashFree (r : Sample) (p : Edge) : Bool :=
  r.lo[p.1]! != r.lo[p.2]! && r.hi[p.1]! != r.hi[p.2]!
def freeClocks : List Matching :=
  allPairs.filter fun m => bank.all fun r => m.all (clashFree r)

theorem oneSlot : freeClocks.length = 5 ∧ striped ∈ freeClocks := by decide +kernel

/-- Three samples, with an arbitrary shared integer offset. -/
def within (a b c base error : Int) :=
  base-error ≤ a ∧ a ≤ base+error ∧
  base-error ≤ b ∧ b ≤ base+error ∧
  base-error ≤ c ∧ c ≤ base+error

def span (a b c : Int) := max a (max b c) - min a (min b c)

theorem removable (a b c error : Int) :
    (∃ base, within a b c base error) ↔ span a b c ≤ 2*error := by
  unfold span within
  constructor
  · rintro ⟨_,h⟩
    omega
  · intro _
    exact ⟨max a (max b c) - error, by omega⟩

def radius (p : Nat → Nat) (r : Sample × Sample × Sample) : Nat :=
  let diff (x : Sample) := (first x : Int) - (p x.n : Int)
  let (a,b,c) := r
  (span (diff a) (diff b) (diff c)).toNat.succ / 2
theorem minOne : summary (rounds.map (radius fun n => 2*n+2)) 155 191 259 = true := by decide +kernel
theorem minTwo : summary (rounds.map (radius fun n => 4*n-1)) 21 66 102 = true := by decide +kernel

#print axioms misses
#print axioms firstDone
#print axioms lastDone
#print axioms removable
#print axioms minOne
#print axioms minTwo
#print axioms oneSlot
end PortClock

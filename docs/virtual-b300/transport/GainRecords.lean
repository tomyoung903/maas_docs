import GainSum
/-!
The two paired comparisons use the same measured time on each side.
x is the one queue model, y is the striped model, z adds read delays
to y. All estimates in this table are integer nanoseconds.
-/
namespace TimingGain
structure Record where
  key : Nat
  lo : Int
  hi : Int
  x : Int
  y : Int
  z : Int
  reads : Nat
  stores : Nat
  deriving Repr

def scale : Int := 100000000
def price (r : Record) (delay : Bool) : Row :=
  if delay then ⟨r.key,r.lo,r.hi,r.y,r.z⟩ else ⟨r.key,r.lo,r.hi,r.x,r.y⟩
def column (data : List Record) (delay : Bool) : List Row := data.map (fun r => price r delay)
def Minimum (data : List Record) (delay : Bool) := lower scale (column data delay)
def Maximum (data : List Record) (delay : Bool) := upper scale (column data delay)

structure Result where
  length : Nat
  routeMin : Int
  routeMax : Int
  delayMin : Int
  delayMax : Int
  cold : Nat
  read : Nat
  loose : Nat
  deriving DecidableEq, Repr

def exceeded (r : Record) (mbps pad : Nat) (stores : Bool) : Bool :=
  decide ((r.hi.toNat + pad) * mbps <
    (r.reads + (if stores then r.stores else 0)) * 32000)
def count (data : List Record) (bw pad : Nat) (stores : Bool) :=
  (data.filter (fun r => exceeded r bw pad stores)).length
def score (data : List Record) : Result :=
  ⟨data.length, Minimum data false, Maximum data false, Minimum data true, Maximum data true,
    count data 7672320 0 true,count data 7672320 0 false,count data 8000000 32 false⟩

def together (a b : Result) : Result :=
  ⟨a.length+b.length,a.routeMin+b.routeMin,a.routeMax+b.routeMax,a.delayMin+b.delayMin,
    a.delayMax+b.delayMax,a.cold+b.cold,a.read+b.read,a.loose+b.loose⟩
theorem split (a b : List Record) : score (a++b) = together (score a) (score b) := by
  simp [score,together,Minimum,Maximum,column,lower,upper,List.sum_append,count,List.filter_append]

theorem checked {data : List Record} {s : Result} (h : score data = s) (delay : Bool)
    (y : Row → Int) (obs : ∀ r ∈ column data delay, 0 < r.lo ∧ r.lo ≤ y r ∧ y r ≤ r.hi) :
    let v := total y (column data delay)
    0 < v.2 ∧
    (if delay then s.delayMin else s.routeMin) * v.2 ≤ scale*v.1 ∧
    scale*v.1 ≤ (if delay then s.delayMax else s.routeMax) * v.2 := by
  subst s
  have main := aggregate (k:=scale) (by decide) (column data delay) y obs
  cases delay <;> exact main

#print axioms checked
end TimingGain

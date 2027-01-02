import Reach
import Intervals
/- Can any permissible ASAP order meet the target? Observations a and b
   are nanoseconds. The acceptance interval includes every intermediate
   reference value. A witness can always use units of 1/254 ns. -/
namespace ClockCoverage
open Consensus CrossLimit OrderTransfer ReadRank ServiceOrder.Vary

def close (a b t : Nat) : Prop :=
  ∃ y : Nat, 254*a ≤ y ∧ y ≤ 254*b ∧ 97*y ≤ 12500*t ∧ 12500*t ≤ 103*y

theorem closest (a b t : Nat) :
    close a b t ↔ a ≤ b ∧ 97*(254*a) ≤ 12500*t ∧ 12500*t ≤ 103*(254*b) := by
  constructor
  · rintro ⟨y,h,g,l,r⟩
    omega
  · rintro ⟨u,l,r⟩
    refine ⟨max (254*a) (min (125*t) (254*b)),?_⟩
    omega

structure Window where
  low : Nat
  high : Nat
  deriving Repr

def band (a b : Nat) : Window := ⟨(24638*a + 12499)/12500,26162*b/12500⟩

theorem inside (a b t : Nat) (u : a ≤ b) :
    close a b t ↔ (band a b).low ≤ t ∧ t ≤ (band a b).high := by
  rw [closest]
  simp only [band]
  omega

def intersects (w : Window) (l h : Nat) :=
  decide (max l w.low ≤ min h w.high)
def meets (w : Window) (r : Template) : Bool :=
  intersects w r.pooled r.pooledWithFloor || intersects w r.split r.splitWithFloor

theorem overlap (a b l h : Nat) (u : a ≤ b) :
    intersects (band a b) l h = true ↔ ∃ t, l ≤ t ∧ t ≤ h ∧ close a b t := by
  simp only [intersects,decide_eq_true_eq,inside _ _ _ u]
  constructor
  · intro v
    exact ⟨max l (band a b).low,by omega⟩
  · rintro ⟨t,w,y,q,r⟩
    omega

theorem one_route (a b : Nat) (u : a ≤ b) (r : Template) (s : Bool) (w : Script)
    (ok : realizes r w) :
    intersects (band a b) (endpoint r s false) (endpoint r s true) = true ↔
    ∃ P, InBand s P ∧ close a b (total P asap 1036288 initial w) := by
  rw [overlap a b _ _ u,← (ok s).1,← (ok s).2]
  constructor
  · rintro ⟨t,l,h,j⟩
    obtain ⟨P,p,e⟩ := (One.reachable s 1036288 initial w t).mpr ⟨l,h⟩
    exact ⟨P,p,e.symm ▸ j⟩
  · rintro ⟨P,p,j⟩
    have z := bounds p 1036288 initial w asap
    exact ⟨_,z.1,z.2,j⟩

theorem some_route (a b : Nat) (u : a ≤ b) (r : Template) (w : Script) (ok : realizes r w) :
    meets (band a b) r = true ↔
    ∃ s P, InBand s P ∧ close a b (total P asap 1036288 initial w) := by
  simp only [meets,Bool.or_eq_true,Bool.exists_bool]
  exact or_congr (one_route a b u r false w ok) (one_route a b u r true w ok)

theorem exact (a b : Nat) (u : a ≤ b) (p : Job)
    (valid : ∀ r ∈ p.orders, ∃ w, realizes r w) :
    p.orders.any (meets (band a b)) = true ↔
    ∃ r ∈ p.orders, ∃ w, realizes r w ∧
    ∃ s P, InBand s P ∧ close a b (total P asap 1036288 initial w) := by
  rw [List.any_eq_true]
  constructor
  · rintro ⟨r,h,z⟩
    obtain ⟨w,real⟩ := valid r h
    exact ⟨r,h,w,real,(some_route a b u r w real).mp z⟩
  · rintro ⟨r,h,w,real,z⟩
    exact ⟨r,h,(some_route a b u r w real).mpr z⟩

structure Sample where
  ident : Nat
  lo : Nat
  typical : Nat
  hi : Nat

structure Count where
  n : Nat
  wrong : Nat
  median : Nat
  range : Nat
  pad : Nat
  deriving Repr, DecidableEq

def merge (x y : Count) : Count :=
  ⟨x.n+y.n,x.wrong+y.wrong,x.median+y.median,x.range+y.range,x.pad+y.pad⟩

def one (p : Job) (o : Sample) : Count :=
  let miss := fun a b => (!(p.orders.any (meets (band a b)))).toNat
  let e := (p.ident != o.ident || o.lo > o.typical || o.typical > o.hi || o.lo ≤ 32)
  ⟨1,e.toNat,miss o.typical o.typical,miss o.lo o.hi,miss (o.lo-32) (o.hi+32)⟩

def add : List (Job × Sample) → Count
  | [] => ⟨0,0,0,0,0⟩
  | (p,o)::zs => merge (one p o) (add zs)

theorem join (xs ys : List (Job × Sample)) : add (xs ++ ys) = merge (add xs) (add ys) := by
  induction xs with
  | nil => simp [add,merge]
  | cons x xs ih =>
    obtain ⟨p,o⟩ := x
    simp only [List.cons_append,add,ih]
    simp [merge,Nat.add_assoc]

end ClockCoverage
#print axioms ClockCoverage.closest
#print axioms ClockCoverage.inside
#print axioms ClockCoverage.overlap
#print axioms ClockCoverage.one_route
#print axioms ClockCoverage.some_route
#print axioms ClockCoverage.exact
#print axioms ClockCoverage.join

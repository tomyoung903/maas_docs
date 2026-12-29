import Flow
/-! Four identical one-warp CTAs, two resident slots, one modeled SM.
    All service is local. The chip clock does not enter the comparison. -/
namespace Refill
open Fabric

def ins (p : Nat) (ty : Kind) (bytes gap : Nat) : Instr :=
  ⟨p,ty,1,bytes,⟨gap,false,none,none,[]⟩⟩
def path : Array Instr :=
  #[ins 7 .shared 128 2,ins 7 .shared 128 3,ins 7 .shared 256 3,ins 6 .exit 0 1]
def setup : Setup := ⟨⟨1,2032000,7680,3996000⟩,1,#[path],true⟩
def cohort : Group :=
  {copies := 1, warps := #[{path:=0},{path:=0}], arrivals:=#[0,0], asyncEnd:=#[0,0]}
def wave : Array Group := #[cohort]

def summary (grid : Array (Array Group)) : List Nat :=
  match Flow.run setup grid with
  | .error _ => []
  | .ok r => [r.ticks,r.issues,r.bytes,r.exits,r.opens,r.first,r.closed,r.nextIssue]

set_option maxHeartbeats 8000000
set_option maxRecDepth 16384
theorem oneWave : summary #[wave] = [11,8,0,2,0,9,11,0] := by
  simp only [summary,Flow.run,← Std.TreeSet.head?_toList]
  decide +kernel
theorem freed : summary #[wave,wave] = [23,16,0,4,2,9,11,9] := by
  simp only [summary,Flow.run,← Std.TreeSet.head?_toList]
  decide +kernel
#print axioms oneWave
#print axioms freed

/- In the scheduling question all four blocks have the same program.
   Name them in first-issue order. Removing idle residence before first
   issue or after completion cannot make a legal schedule illegal. -/
structure Job where
  a : Nat -- first 128 byte access
  b : Nat -- second 128 byte access
  c : Nat -- 256 byte access
  e : Nat -- EXIT grant

def finish (x : Job) := x.e+1

abbrev legal (x : Job) := x.a+2 ≤ x.b ∧ x.b+3 ≤ x.c ∧ x.c+3 ≤ x.e

/-- The shared port accepts at most one grant per tick. The 256-byte
    access additionally holds the next tick. EXIT uses a private port. -/
abbrev apart (x y : Job) :=
    x.a ≠ y.a ∧ x.a ≠ y.b ∧ x.a ≠ y.c ∧ x.a ≠ y.c+1 ∧
    x.b ≠ y.a ∧ x.b ≠ y.b ∧ x.b ≠ y.c ∧ x.b ≠ y.c+1 ∧
    x.c ≠ y.a ∧ x.c+1 ≠ y.a ∧ x.c ≠ y.b ∧ x.c+1 ≠ y.b ∧
    (x.c+2 ≤ y.c ∨ y.c+2 ≤ x.c)

/-- For three blocks in order, at least one of the first two must have
    finished by the third start. Test this on all four triples. -/
abbrev slots (x y z : Job) := finish x ≤ z.a ∨ finish y ≤ z.a

abbrev allowed (x y z w : Job) (t : Nat) :=
    (x.a ≤ y.a ∧ y.a ≤ z.a ∧ z.a ≤ w.a) ∧
    (legal x ∧ legal y ∧ legal z ∧ legal w) ∧
    (apart x y ∧ apart x z ∧ apart x w ∧ apart y z ∧ apart y w ∧ apart z w) ∧
    (slots x y z ∧ slots x y w ∧ slots x z w ∧ slots y z w) ∧
    (finish x ≤ t ∧ finish y ≤ t ∧ finish z ≤ t ∧ finish w ≤ t)

theorem lateStarts {x y z w : Job} {t : Nat} (h : allowed x y z w t) :
    9 ≤ z.a ∧ 11 ≤ w.a := by
  obtain ⟨_,⟨hx,hy,hz,_⟩,⟨xy,_⟩,⟨s1,_,s3,s4⟩,_⟩ := h
  obtain ⟨_,_,_,_,_,_,_,_,_,_,_,_,sep⟩ := xy
  unfold slots finish at s1 s3 s4
  unfold legal at hx hy hz
  have first : 9 ≤ z.a := by omega
  exact ⟨first,by omega⟩

/-- Finishing by tick 20 would force the two final 256-byte accesses to
    begin at 14 and 16. This needs two distinct grants at tick 11. -/
theorem lower {x y z w : Job} {t : Nat} (h : allowed x y z w t) : 21 ≤ t := by
  obtain ⟨lz,lw⟩ := lateStarts h
  obtain ⟨_,⟨_,_,hz,hw⟩,⟨_,_,_,_,_,zw⟩,_,⟨_,_,bz,bw⟩⟩ := h
  unfold legal at hz hw
  unfold finish at bz bw
  obtain ⟨_,_,_,_,ne,_,_,_,_,_,_,_,sep⟩ := zw
  omega

def x : Job := ⟨0,2,5,8⟩
def y : Job := ⟨1,3,7,10⟩
def z : Job := ⟨10,12,15,18⟩
def w : Job := ⟨11,13,17,20⟩

/-- Slots 0 and 1 have distinct issue ports. Put x and z in slot 0, y
    and w in slot 1. At tick 10, y exits while z issues on the other port. -/
theorem feasible : allowed x y z w 21 ∧ finish x+1=z.a ∧ finish y=w.a := by
  simp +decide [allowed]

theorem exact (t : Nat) : (∃ p q r s, allowed p q r s t) ↔ 21 ≤ t := by
  constructor
  · rintro ⟨p,q,r,s,h⟩
    exact lower h
  · intro h
    refine ⟨x,y,z,w,?_⟩
    obtain ⟨a,b,c,d,⟨e,f,g,i⟩⟩ := feasible.1
    exact ⟨a,b,c,d,Nat.le_trans e h,Nat.le_trans f h,Nat.le_trans g h,Nat.le_trans i h⟩

#print axioms lower
#print axioms feasible
#print axioms exact

/-- Run the very same grant, retire and arbitration functions with a
    single SM. An optional delay changes the third CTA's first ready time.
    For the priority test only, choose the other eligible warp at tick 14
    in place of the one selected by age. Do not change the device state. -/
def gated (d : Nat) (other : Bool) : Except String (Nat × Array (Array Nat)) := do
  let (ds,q,_,_) ← Flow.front setup #[wave,wave]
  let mut dev := ds[0]!
  let mut events : Array (Array Nat) := #[#[],#[],#[],#[]]
  let mut owners := #[0,1]
  let mut admitted := 0
  let mut floor := 0
  for _ in [:20] do
    let some best := Flow.pick setup dev floor | throw "early end"
    let a ← if other && best.tick == 14 && best.order != 0 && best.index == 0 then do
        let masked := dev.unit.warps.modify 0 (fun v => {v with blocked:=true})
        let alt := Flow.pick setup {dev with unit:={dev.unit with warps:=masked}} floor
        let some b := alt | throw "no contender"
        if b.order == 0 || b.tick != best.tick || b.index == best.index then
          throw "replacement must issue on the same tick"
        pure b
      else pure best
    floor := a.tick
    if a.order == 0 then
      let candidate := q[admitted]?
      dev ← Flow.retire setup dev a candidate
      if candidate.isSome then
        if admitted == 0 then
          let warps := dev.unit.warps.modify a.index (fun v => {v with readyAt:=v.readyAt+d})
          dev := {dev with unit:={dev.unit with warps}}
        owners := owners.set! a.index (admitted+2)
        admitted := admitted+1
    else
      let (advanced,eff) ← Flow.grant setup dev a 0
      if eff.link != 0 then throw "off-chip operation"
      events := events.modify owners[a.index]! (·.push a.tick)
      dev := advanced
  if admitted != 2 || dev.remaining.any (· != 0) || dev.last.any (· != 0) then
    throw "unfinished program"
  return (floor,events)

def report (d : Nat) (other : Bool := false) : Nat × List (List Nat) :=
  match gated d other with
  | .ok (t,ls) => (t,ls.toList.map Array.toList)
  | .error _ => (0,[])

def times (j : Job) := [j.a,j.b,j.c,j.e]

theorem greedyTrace :
    report 0 = (23,[times x,times y,[9,11,14,17],[12,16,19,22]]) := by
  decide +kernel

theorem optimalTrace :
    report 1 = (21,[times x,times y,times z,times w]) := by
  decide +kernel

theorem cannotBeatGated {p q r s : Job} {t : Nat} (h : allowed p q r s t) :
    (report 1).1 ≤ t := by
  rw [optimalTrace]
  exact lower h

#print axioms greedyTrace
#print axioms optimalTrace
#print axioms cannotBeatGated

def z' : Job := ⟨9,11,15,18⟩
def w' : Job := ⟨12,14,17,20⟩

/-- Both inputs are ready at tick 14. A single override of the age
    priority is enough, without changing admission, duration or work. -/
theorem switchTrace :
    report 0 true = (21,[times x,times y,times z',times w']) := by
  decide +kernel

theorem switchValid : allowed x y z' w' 21 ∧ z'.a = finish x := by
  simp +decide [allowed]

/-- Giving the longer access of the third block the port before the
    second access of the fourth is sufficient for a two-tick loss,
    regardless of every other priority choice. -/
theorem badOrder {p q r s : Job} {t : Nat} (h : allowed p q r s t)
    (first : r.c < s.b) : 23 ≤ t := by
  obtain ⟨lz,_⟩ := lateStarts h
  obtain ⟨_,⟨_,_,hz,hw⟩,⟨_,_,_,_,_,zw⟩,_,⟨_,_,_,bw⟩⟩ := h
  unfold legal at hz hw
  unfold finish at bw
  obtain ⟨_,_,_,_,_,_,_,_,_,_,_,ne,_⟩ := zw
  omega

theorem badOrderSharp (t : Nat) :
    (∃ p q r s, allowed p q r s t ∧ r.c < s.b) ↔ 23 ≤ t := by
  constructor
  · rintro ⟨p,q,r,s,h,i⟩
    exact badOrder h i
  · intro h
    let r : Job := ⟨9,11,14,17⟩
    let s : Job := ⟨12,16,19,22⟩
    have a : allowed x y r s 23 := by simp +decide [allowed,r,s]
    obtain ⟨b,c,d,e,⟨f,g,i,j⟩⟩ := a
    exact ⟨x,y,r,s,⟨b,c,d,e,Nat.le_trans f h,Nat.le_trans g h,
      Nat.le_trans i h,Nat.le_trans j h⟩,by change 14 < 16; decide⟩

#print axioms switchTrace
#print axioms switchValid
#print axioms badOrder
#print axioms badOrderSharp

end Refill

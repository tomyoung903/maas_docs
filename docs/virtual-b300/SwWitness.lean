import SwLaw
/-!
A schedule proposal supplies a tick for every PC of every logical warp.
The full check walks every physical SM, using Flow.grant and Flow.retire.
This variant admits any eligible grant (including idle ticks). The usual
age priority is a candidate policy rather than a constraint.

As a second check the same proposals can be run on a single conservative
representative SM. All requests in a cohort then wait for the last one.
-/
namespace Swi
open Fabric

def rowsFor (n : Nat) := (n+147)/148
def width (n r : Nat) := n / rowsFor n + if r < n % rowsFor n then 1 else 0

structure Event where
  tick : Nat
  id : Nat
  pc : Nat
  deriving Inhabited, Repr

def events (n : Nat) (table : Array (Array Nat)) : Except String (Array Event) := do
  if n==0 || table.size != 8*rowsFor n then throw "row count"
  let mut out := #[]
  for row in table, i in [:table.size] do
    if row.size != words.length then throw "path length"
    for t in row, j in [:row.size] do
      out := out.push (Event.mk t i j)
  return out.qsort fun x y => x.tick < y.tick || (x.tick == y.tick && x.id < y.id)

structure Core where
  dev : Flow.Device
  tag : Array Nat
  deriving Inhabited

def newCore (slots : Nat) : Core :=
  let blank := Array.replicate slots 0
  let g : Group := {copies:=1,warps:=Array.replicate (8*slots) {path:=0}, arrivals:=blank,asyncEnd:=blank}
  let d : Flow.Device := ⟨g,Array.replicate slots 8,blank,slots,Array.replicate slots false⟩
  ⟨d,Array.range slots⟩

/-- Same PC, control fields, scoreboard and fabric costs as in the
    policy simulation. Verify the extra eligibility tests made by pick. -/
def step (p : Setup) (a : Event) (x : Core) (copies link : Nat) :
    Except String (Core × State × Nat) := do
  let row := a.id/8
  let slot := row%8
  let i := a.id%64
  let tick := a.tick
  let port := i%4
  let mut d := x.dev
  let mut tags := x.tag
  let mut new := 0
  let some old := tags[slot]? | throw "slot out of range"
  if row != old then
    if row != old+8 || d.last[slot]! > tick then throw "live slot"
    d ← Flow.retire p d ⟨d.last[slot]!,0,slot⟩ (some (Array.replicate 8 0))
    tags := tags.set! slot row
    new := 1
  let some w := d.unit.warps[i]? | throw "missing warp"
  let some op := p.paths[0]![a.pc]? | throw "invalid pc"
  if w.pc != a.pc || w.path != 0 then throw "skipped operation"
  if d.unit.ports[port]! > tick || d.unit.fabric[op.resource port]! > tick then
    throw "local collision"
  if copies != 1 then d := {d with unit:={d.unit with copies}}
  let (next,effects) ← Flow.grant p d ⟨tick,w.age+1,i⟩ link
  return (⟨next,tags⟩,effects,new)

structure Record where
  first : Nat := 0
  done : Nat := 0
  bytes : Nat := 0
  issues : Nat := 0
  refills : Nat := 0
  deriving Repr, Inhabited, DecidableEq

def replay (n : Nat) (table : Array (Array Nat)) (full : Bool) : Except String Record := do
  let path ← words.mapM Word.instr
  let p : Setup := ⟨chip,8,#[path.toArray],true⟩
  let order ← events n table
  let mut units := #[]
  for h in [:if full then 148 else 1] do
    let slots := (Array.range (min 8 (rowsFor n))).filter (fun r => h < width n r)
    units := units.push (newCore slots.size)
  let mut r : Record := {}
  let mut link := 0
  let mut prior := 0
  for e in order do
    if e.tick < prior then throw "clock reversal"
    prior := e.tick
    let count := width n (e.id/8)
    if count==0 || count>148 then throw "group extent"
    for sm in [:if full then count else 1] do
      let (x,left) := units.swapAt! sm default
      let (y,s,new) ← step p e x (if full then 1 else count) link
      units := left.set! sm y
      if s.externalBytes > 0 then
        if link == 0 then r := {r with first:=e.tick}
        else if link < e.tick * chip.rate then throw "link idle"
      link := s.link
      r := {r with done:=max r.done s.drain, issues:=r.issues+s.issues, bytes:=r.bytes+s.externalBytes, refills:=r.refills+new}
  for x in units do
    for b in [:x.tag.size] do
      let z ← Flow.retire p x.dev ⟨x.dev.last[b]!,0,b⟩ none
      if z.last[b]! != 0 || x.dev.last[b]! > r.done then throw "retirement"
  if r.bytes != n*24576 || r.issues != n*8*213 || r.first != 103 ||
      r.done != ceilD link chip.rate then throw "work mismatch"
  return r

def certified (n : Nat) (table : Array (Array Nat)) : Bool :=
  match replay n table true with
  | .error _ => false
  | .ok r => r.done == floorTicks n

set_option maxRecDepth 4000 in
theorem checked {n table} (h : certified n table) :
    ∃ r, replay n table true = .ok r ∧ r.done = floorTicks n ∧
      ∀ stop, Projection n stop → r.done ≤ stop := by
  unfold certified at h
  split at h
  · contradiction
  · rename_i r hr
    exact ⟨r,hr,eq_of_beq h,noFaster (eq_of_beq h)⟩
#print axioms checked
end Swi

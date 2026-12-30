import Flow
import ReturnPath
/-!
For a program with isolated output addresses and no inter-CTA observers.
Try two policies for an ordinary store. Both keep launch completion behind
its external write. In the posted variant the local slot is released as
soon as all other dependencies, local service and exits allow.
-/
namespace Fabric.Rolling
open Flow

def issue (lag : Nat) (posted : Bool) (p : Setup) (d : Device) (a : Action) (link : Nat) :
    Except String (Device × State) := do
  let b := a.index / p.perCTA
  let g := d.unit
  let w := g.warps[a.index]!
  let path := p.paths[w.path]!
  let j := path[w.pc]!
  let exit := w.pc+1 == path.size
  -- A guarded EXIT can leave active lanes on the same warp. The incoming
  -- dynamic path ends only after the last lane of that warp has left.
  if exit && j.kind != .exit then throw "missing final exit"
  if a.tick < w.readyAt || w.blocked || d.remaining[b]! == 0 then throw "ineligible grant"
  -- A single step of the original issue model. Only the link is persistent
  -- across SMs. Thus this isolated drain is exactly this operation's finish.
  let s := ReturnPath.progress p {groups := #[g],link} ⟨0,a.index,a.tick,w.age⟩ lag
  let release := if posted && j.kind == .store then a.tick+j.work else s.drain
  if s.drain <= a.tick then throw "nonpositive service"
  let d := {d with
    unit := s.groups[0]!
    remaining := if exit then d.remaining.modify b (·-1) else d.remaining
    last := d.last.modify b (max release)}
  return (d,s)

structure Result where
  base : Flow.Result
  endTick : Nat
  service : Nat
  start : Array Nat
  last : Array Nat
  deriving Inhabited

def execute (lag : Nat) (posted : Bool) (p : Setup) (waves : Array (Array Group)) : Except String Result := do
  let (initial,q,work,grid) ← front p waves
  let m := initial.size
  let mut d := initial
  let mut jobs : Std.TreeSet Nat := ∅
  let mut actions := Array.replicate m (default : Action)
  for h in [:m] do
    let some a := pick p d[h]! 0 | throw "initial deadlock"
    actions := actions.set! h a
    jobs := jobs.insert (key m h a.tick a.order)
  let mut idx := 0
  let mut link := 0
  let mut r : Flow.Result := {}
  let mut start := Array.replicate 3 0
  let mut last := Array.replicate 3 0
  let mut labels := initial.map fun u => Array.replicate u.remaining.size 0
  let mut finish := 0
  if waves.isEmpty || waves.size > 3 || p.perCTA != 4 then throw "placement"
  let count (g : Array Group) := g.foldl (fun n u => n + u.copies*(u.warps.size/p.perCTA)) 0
  let cutoff := count (waves[1]?.getD #[])
  for _ in [:work+grid] do
    let some stamp := jobs.min? | throw "pending operation with no action"
    jobs := jobs.erase stamp
    let h := stamp % m
    let a := actions[h]!
    if a.tick < r.ticks || a.order > a.tick+1 || key m h a.tick a.order != stamp then throw "invalid scheduler key"
    let (here,rest) := d.swapAt! h default
    let mut x := here
    if a.order == 0 then
      let candidate := q[idx]?
      if !x.fresh[a.index]! then r := {r with closed := a.tick}
      if candidate.isSome then
        let k := if idx < cutoff then 1 else 2
        if start[k]! == 0 then start := start.set! k a.tick
        labels := labels.modify h fun v => v.set! a.index k
        idx := idx+1
        r := {r with opens := r.opens+1, last := a.tick}
      x ← retire p x a candidate
      r := {r with exits := r.exits+1, first := if r.exits == 0 then a.tick else r.first}
    else
      if r.nextIssue == 0 && x.fresh[a.index/p.perCTA]! then r := {r with nextIssue := a.tick}
      let (advanced,effects) ← issue lag posted p x a link
      let j := labels[h]![a.index/p.perCTA]!
      last := last.modify j (max effects.drain)
      finish := max finish effects.drain
      x := advanced
      link := effects.link
      r := {r with issues := r.issues+effects.issues, bytes := r.bytes+effects.externalBytes,
                   visits := r.visits+effects.barrierVisits}
    r := {r with ticks := a.tick}
    d := rest.set! h x
    if let some e := pick p x a.tick then
      actions := actions.set! h e
      jobs := jobs.insert (key m h e.tick e.order)
  if !jobs.isEmpty || r.issues != work || r.exits != grid || idx != q.size then throw "accounting"
  if d.any (fun x => x.remaining.any (· != 0) || x.last.any (· != 0)) then throw "incomplete slot"
  if r.issues > 4*p.chip.sms*r.ticks then throw "issue capacity"
  if p.streaming && finish < p.chip.linkTime r.bytes then throw "link capacity"
  if finish < r.ticks || (!posted && finish != r.ticks) then throw "unreleased"
  return ⟨{r with loads := d.map (·.count)},finish,ceilD link p.chip.rate,start,last⟩

end Fabric.Rolling

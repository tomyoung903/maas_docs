import Fabric
/-!
The response path starts after both the local front end and the
traffic service finish. It delays data availability without consuming
the issue port, data link or front end a second time. Applies to
ordinary global reads and asynchronous global-to-shared copies.
L is a variable number of whole SM ticks, never fitted.
-/
namespace Fabric.ReturnPath
open Issue
def returns (j : Instr) := j.kind == .load || j.kind == .copy

def progress (p : Setup) (s : State) (e : Choice) (extra : Nat) : State := Id.run do
  let old := s.groups[e.sm]!.warps[e.warp]!
  let path := p.paths[old.path]!
  let j := path[old.pc]!
  let u := commit p s e
  if extra == 0 || !returns j then return u
  let mut g := u.groups[e.sm]!
  let sending := p.streaming && j.bytes > 0
  let start := if sending then max (e.tick+j.work) (ceilD u.link p.chip.rate)
               else e.tick+j.work
  let done := start + extra
  let w := g.warps[e.warp]!
  let slot := Control.release j.ctrl.writeSlot (done-e.tick)
  let gates := slot.foldl (mark e.tick) w.signals
  let readyAt := if h : w.pc < path.size then
      path[w.pc].ctrl.waitMask.foldl (fun d k => max d (get gates k)) w.readyAt
    else w.readyAt
  let new := {w with readyAt, signals := gates}
  g := {g with warps := g.warps.set! e.warp new}
  if j.kind == .copy then
    g := {g with asyncEnd := g.asyncEnd.modify (e.warp/p.perCTA) (max done)}
  return {u with groups := u.groups.set! e.sm g, drain := max u.drain done}

theorem zero (p : Setup) (s : State) (e : Choice) :
    progress p s e 0 = commit p s e := by simp [progress]

structure Launch where
  cfg : Setup
  groups : Array Group
  writes : Array (Array Bool)
  extraBytes : Nat
  deriving Inhabited

structure Detail where
  ticks : Nat
  tail : Nat
  bytes : Nat
  grants : Nat
  first : Nat
  after : Nat
  before : Nat
  prior : Nat
  cut : Nat
  linkEnd : Nat
  deriving Repr, Inhabited

/-- `after` names the last read grant. `before` and `prior` are
    submitted bytes and the link counter just before the first store.
    Adding a transfer of every written sector cannot complete earlier
    than `cut` if the prefix up to that decision stays fixed. -/
def replay (l : Launch) (lag : Nat) : Except String Detail := do
  let p := l.cfg
  let mut s : State := {groups := l.groups}
  let mut first := 0
  let mut readAt := 0
  let mut before := 0
  let mut prior := 0
  let mut marked := false
  for _ in [:total p l.groups false] do
    let some head := earliest p s | throw "blocked"
    let w := s.groups[head.sm]!.warps[head.warp]!
    let j := p.paths[w.path]![w.pc]!
    if returns j then readAt := head.tick
    if !marked && l.writes[w.path]![w.pc]! then
      first := head.tick
      before := s.externalBytes
      prior := s.link
      marked := true
    s := progress p s head lag
  if (earliest p s).isSome || s.issues != total p l.groups true then throw "accounting"
  if s.groups.any (fun g => g.arrivals.any (· != 0)) then throw "barrier"
  let ticks := max (s.lastIssue+1) s.drain
  if s.drain < readAt+lag+1 then throw "missing response"
  if !marked || before > s.externalBytes then throw "first write"
  let bound := reserve p.chip prior first (s.externalBytes-before+l.extraBytes)
  let linkEnd := ceilD s.link p.chip.rate
  if linkEnd > ticks then throw "unfinished link"
  return ⟨ticks,ticks-s.lastIssue-1,s.externalBytes,s.issues,first,readAt,before,prior,
     ceilD bound p.chip.rate,linkEnd⟩

#print axioms zero
end Fabric.ReturnPath

import ReturnPath
import Flow
/-!
Dissolve lockstep groups. Issue one physical warp at a time, allowing
each SM to observe its own completion. One entry per active SM in the
ordered frontier. The shared link is the only cross-SM resource here.
The local transition is exactly ReturnPath.progress.
-/
namespace Fabric.Individual
open ReturnPath
structure Extra where
  localTick : Nat
  lateReads : Nat
  prefixGrants : Nat
  deriving Repr, Inhabited

def run (l : Launch) (lag : Nat) : Except String (Detail × Extra) := do
  let p := l.cfg
  let mut gs := #[]
  for g in l.groups do
    for _ in [:g.copies] do
      gs := gs.push {g with copies := 1}
  let totalOps := total p l.groups true
  let m := gs.size
  if m == 0 || m > p.chip.sms || total p gs true != totalOps then throw "placement"
  let mut jobs : Std.TreeSet Nat := ∅
  let mut next := Array.replicate m (default : Choice)
  for h in [:m] do
    let some a := earliest p {groups := #[gs[h]!]} | throw "no initial warp"
    next := next.set! h a
    jobs := jobs.insert (Flow.key m h a.tick a.age)
  let mut tick := 0
  let mut link := 0
  let mut bytes := 0
  let mut drain := 0
  let mut first := 0
  let mut readAt := 0
  let mut before := 0
  let mut prior := 0
  let mut localTick := 0
  let mut late := 0
  let mut prefixOps := 0
  let mut marked := false
  for i in [:totalOps] do
    let some key := jobs.min? | throw "no eligible SM"
    jobs := jobs.erase key
    let h := key%m
    let a := next[h]!
    if a.tick < tick || a.age > a.tick || Flow.key m h a.tick a.age != key then throw "incorrect grant"
    tick := a.tick
    let (g,rest) := gs.swapAt! h default
    let w := g.warps[a.warp]!
    let j := p.paths[w.path]![w.pc]!
    let out := l.writes[w.path]![w.pc]!
    if !marked && out then
      first := tick
      before := bytes
      prior := link
      prefixOps := i
      marked := true
    if returns j then
      readAt := tick
      if marked then late := late+1
    let q := progress p {groups := #[g],link} a lag
    if q.issues != 1 then throw "not independent"
    localTick := max localTick (if out then tick+j.work else q.drain)
    drain := max drain q.drain
    link := q.link
    bytes := bytes+q.externalBytes
    if let some b := earliest p {groups := q.groups,lastIssue := tick} then
      next := next.set! h b
      jobs := jobs.insert (Flow.key m h b.tick b.age)
    gs := rest.set! h q.groups[0]!
  if !jobs.isEmpty || gs.any (fun g => g.arrivals.any (· != 0)) then throw "leftover event"
  if !marked || before > bytes || drain < readAt+lag+1 || drain < tick+1 then throw "incomplete"
  let bound := reserve p.chip prior first (bytes-before+l.extraBytes)
  let linkEnd := ceilD link p.chip.rate
  if max localTick linkEnd != drain then throw "unfinished service"
  return (⟨drain,drain-tick-1,bytes,totalOps,first,readAt,before,prior,
          ceilD bound p.chip.rate,linkEnd⟩,⟨localTick,late,prefixOps⟩)
end Fabric.Individual

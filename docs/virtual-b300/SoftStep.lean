import Fabric
/-!
  A one-phase, all-to-all shared-memory exchange. A representative
  cluster is a consecutive run of K SM groups. Its b-th resident
  block on each SM belongs to the same row. K is even. Each source
  produces 16 words per destination. The virtual receive port is two
  independently occupied halves of 16 banks. It is separate from
  outbound issue. An optional sensitivity test adds a fixed
  remote delay before bank service in sender grant order. Each message occupies its half for one tick, with
  no added transport latency. The physical fabric may do otherwise.

  A poll can succeed at its first test or sleep through completion.
  Both traces issue the predicated sleep, recheck and back edge once.
  The fallback check cannot issue before every byte is ready. There
  is no promise here about the real device's wake-up or retry timing.
-/
namespace Exchange
open Fabric

abbrev Votes := List (Nat × Nat)
def includes (k : Nat) (xs : Votes) : Bool :=
  (List.range k).all fun r => xs.any (fun p => p.1 == r)
def latest : Votes → Nat
  | [] => 0
  | x::xs => max x.2 (latest xs)

def gate (k arrival : Nat) (xs : Votes) : Nat :=
  if arrival != 0 && includes k xs then max arrival (latest xs) else 0

def post (k r time : Nat) (xs : Votes) : Except String Votes := do
  if r >= k || time == 0 || xs.any (fun p => p.1 == r) then throw "invalid or duplicate sender"
  return (r,time)::xs

structure Inbox where
  initialized : Nat := 0
  expected : Nat := 0
  localAt : Nat := 0
  parts : Votes := []
  deriving Inhabited

structure Arrival where
  members : Votes := []
  deriving Inhabited

structure Book where
  boxes : Array Inbox
  rows : Array Arrival
  banks : Array Nat
  issued : Nat := 0
  sent : Nat := 0
  remote : Nat := 0
  probes : Nat := 0
  sleeping : Nat := 0
  resumes : Nat := 0
  transport : Nat := 0
  deriving Inhabited

def start (gs : Array Group) : Book :=
  {boxes := Array.replicate (gs.size*8) {}, rows := Array.replicate (gs.size*8) {},
   banks := Array.replicate (gs.size*2) 0}

def publish (s : State) (sm slot time : Nat) : State :=
  {s with groups := s.groups.modify sm fun g => {g with publication := g.publication.set! slot time}}

def storeBox (k : Nat) (s : State) (b : Book) (sm slot : Nat) (x : Inbox) : State × Book :=
  let done := gate k x.localAt x.parts
  let after := publish s sm (slot*2+1) done
  (after,{b with boxes := b.boxes.set! (sm*8+slot) x})

/-- Sender r uses the 16 consecutive words at r*16+q. Remote and
    self sends use the same ingress rule. Different resident rows
    on a single SM share both sets of banks. -/
def send (k rank slot dest t copies : Nat) (s : State) (b : Book) : Except String (State × Book) := do
  let x := b.boxes[dest*8+slot]!
  if x.expected == 0 || x.expected > t then throw "send before setup"
  let half := dest*2+rank%2
  let injected := t + (if dest%k == rank then 0 else b.transport)
  let endAt := max injected b.banks[half]!+1
  let parts ← post k rank endAt x.parts
  let delta := copies*64
  let b' := {b with banks := b.banks.set! half endAt, sent := b.sent+delta,
                    remote := b.remote+(if dest%k == rank then 0 else delta)}
  return storeBox k {s with drain := max s.drain endAt} b' dest slot {x with parts}

def event (k : Nat) (tag : String) (e : Choice) (s : State) (b : Book) :
    Except String (State × Book) := do
  if tag == "plain" then return (s,b)
  let j := e.sm
  let slot := e.warp/8
  let w := e.warp%8
  let rank := j%k
  let root := j-rank
  let chain := root*8+slot
  let ix := j*8+slot
  let g := s.groups[j]!
  let t := e.tick
  let n := g.copies
  let x := b.boxes[ix]!
  let ready := gate k x.localAt x.parts
  match tag with
  | "init" =>
    if w != 0 || x.initialized != 0 then throw "initialization"
    return storeBox k s b j slot {x with initialized := t+1}
  | "expect" =>
    if w != 0 || x.initialized == 0 || t < x.initialized || x.expected != 0 then throw "expect"
    return storeBox k s b j slot {x with expected := t+1}
  | "enroll" =>
    if w == 0 && (x.expected == 0 || t < x.expected) then throw "early enrollment"
    let members ← post (k*8) (8*rank+w) (t+1) b.rows[chain]!.members
    let mut u := s
    if includes (k*8) members then
      for peer in [root:root+k] do
        u := publish u peer (slot*2) (latest members)
    return (u, {b with rows := b.rows.set! chain ⟨members⟩})
  | "joined" =>
    if g.publication[2*slot]! == 0 || g.publication[2*slot]! > t then throw "early cluster wait"
    return (s,b)
  | "send0" | "send1" =>
    let first := if tag == "send0" then 0 else 2
    if w != 0 || first+2 > k || g.publication[2*slot]! == 0 || g.publication[2*slot]! > t then
      throw "invalid exchange"
    let (s',b') ← send k rank slot (root+first) t n s b
    send k rank slot (root+first+1) t n s' b'
  | "arrive" =>
    if w != 0 || x.localAt != 0 || x.expected == 0 || t < x.expected then throw "arrival"
    return storeBox k s {b with issued := b.issued+n} j slot {x with localAt := t+1}
  | "wait" =>
    let missed := ready == 0 || ready > t
    return (s,{b with probes := b.probes+n, sleeping := b.sleeping+if missed then n else 0})
  | "sleep" =>
    return (s,b)
  | "resume" =>
    if ready == 0 || t < ready || g.publication[2*slot+1]! != ready then throw "early resume"
    return (s,{b with resumes := b.resumes+n})
  | _ => throw "unexpected phase"

structure Row where
  head : Choice
  pc : Nat
  release : Nat
  gateTime : Nat
  deriving Inhabited

def simulate (p : Setup) (k : Nat) (tags : Array (Array String)) (gs : Array Group) (verbose : Bool) (lag := 0) :
    Except String (State × Book × Array Row) := do
  if p.perCTA != 8 || !(k == 2 || k == 4) || gs.size%k != 0 then throw "geometry"
  let mut blocks := 0
  for i in [:gs.size] do
    let g := gs[i]!
    let source := gs[i-i%k]!
    if g.copies != source.copies || g.warps.size != source.warps.size || g.warps.size > 64 ||
        g.warps.size%8 != 0 || g.publication.size != g.warps.size/4 then throw "misaligned ranks"
    blocks := blocks+g.copies*(g.warps.size/8)
  let mut s : State := {groups := gs}
  let mut b := {start gs with transport := lag}
  let mut rows := #[]
  for _ in [:total p gs false] do
    let some e := earliest p s | throw "deadlock"
    let w := s.groups[e.sm]!.warps[e.warp]!
    let label := tags[w.path]![w.pc]!
    let u := commit p s e
    let (a,c) ← event k label e u b
    if verbose then
      let g := a.groups[e.sm]!
      rows := rows.push ⟨e,w.pc,g.warps[e.warp]!.readyAt,g.publication[(e.warp/8)*2+1]!⟩
    s := a
    b := c
  if (earliest p s).isSome || s.issues != total p gs true || s.barrierVisits != 8*blocks then
    throw "bad issue count"
  for g in s.groups do
    if g.arrivals.any (· != 0) || g.publication.any (fun d => d == 0 || d > s.drain) then throw "missing signal"
    for w in g.warps do
      if w.blocked || w.pc != p.paths[w.path]!.size then throw "not quiescent"
  if b.sent != blocks*k*64 || b.remote != blocks*(k-1)*64 || b.issued != blocks ||
      b.resumes != blocks*8 || b.probes != blocks*8 then throw "exchange accounting"
  if s.issues > 4*p.chip.sms*(s.lastIssue+1) then throw "port bound"
  if p.streaming && s.drain < p.chip.linkTime s.externalBytes then throw "link bound"
  return (s,b,rows)
end Exchange

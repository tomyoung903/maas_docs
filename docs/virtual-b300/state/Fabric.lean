import Control
/-!
Chip-wide issue experiment on a static launch description.

An event is one instruction for the same warp on one or more currently
identical SMs. Cohorts keep the same issue order across their copies. Their
requests enter the memory link together, and a load in the cohort uses the
completion of the entire batch. All local times are integer SM ticks. The
link carries fractional service credit between immediately adjacent requests.
Hardware mapping, lockstep cohorts and delays are assumptions. No measurements
of kernel duration enter a state or a transition.
-/
namespace Fabric
open Issue

structure Chip where
  sms : Nat
  khz : Nat
  busBits : Nat
  memKHz : Nat
  deriving Repr, Inhabited

def Chip.rate (c : Chip) := c.memKHz * 2 * (c.busBits / 8)
def ceilD (n d : Nat) := (n + (d-1)) / d
def Chip.linkTime (c : Chip) (bytes : Nat) := ceilD (bytes*c.khz) c.rate
def Chip.ns (c : Chip) (ticks : Nat) := ceilD (ticks*1000000) c.khz

inductive Kind where
  | alu | load | store | copy | shared | barrier | drain | exit | publish (slot : Nat) | phase (slot : Nat)
  deriving Repr, BEq, Inhabited, DecidableEq

structure Instr where
  pipe : Nat
  kind : Kind
  duration : Nat
  bytes : Nat
  ctrl : Control.Field
  deriving Repr

instance : Inhabited Instr where
  default := ⟨0,.alu,1,0,⟨1,false,none,none,[]⟩⟩

def Instr.external (i : Instr) : Bool :=
  i.kind == .load || i.kind == .store || i.kind == .copy
def Instr.work (i : Instr) := max i.duration (ceilD i.bytes 128)
def Instr.resource (i : Instr) (port : Nat) := if i.bytes > 0 then 32 else
  if i.pipe = 8 then 33+port else port*8+i.pipe

theorem no_tensor_overlap (i : Instr) (port : Nat) (h : port < 4)
    (p : i.pipe < 8) : i.resource port ≤ 32 := by
  unfold Instr.resource
  split
  · omega
  · split <;> omega

theorem tensor_private (i : Instr) (port : Nat) (h : port < 4)
    (p : i.pipe = 8) (b : i.bytes = 0) :
    32 < i.resource port ∧ i.resource port < 37 := by
  simp [Instr.resource,p,b]
  omega

structure Warp where
  path : Nat
  pc : Nat := 0
  readyAt : Nat := 0
  age : Nat := 0
  blocked : Bool := false
  signals : Gates := {}
  deriving Inhabited, Repr

structure Group where
  copies : Nat
  warps : Array Warp
  ports : Array Nat := #[0,0,0,0]
  fabric : Array Nat := Array.replicate 37 0
  arrivals : Array Nat
  asyncEnd : Array Nat
  publication : Array Nat := #[]
  deriving Inhabited

inductive Scenario where
  | localOnly | stream | hot | cold | bothHot | bothCold | deferHot | deferCold
  deriving Inhabited, DecidableEq, Repr, BEq

def Scenario.label : Scenario → String
  | .localOnly => "local" | .stream => "stream"
  | .hot => "hot" | .cold => "cold"
  | .bothHot => "bothHot" | .bothCold => "bothCold"
  | .deferHot => "deferHot" | .deferCold => "deferCold"
def Scenario.resident (m : Scenario) := m == .hot || m == .bothHot || m == .deferHot
def Scenario.twoLinks (m : Scenario) := m == .bothHot || m == .bothCold || m == .deferHot || m == .deferCold
def Scenario.storeDrains (m : Scenario) := m != .deferHot && m != .deferCold
def Scenario.hbm (m : Scenario) (store : Bool) := m != .localOnly &&
  (if store then m.storeDrains else !m.resident)
def Scenario.delay (m : Scenario) : Nat := if m == .localOnly || m == .stream then 0 else if m.resident then 294 else 434

/-- Independent B300 32-bit probe in B/ms. The second queue is a sensitivity check. -/
def secondRate : Nat := 23000000000
structure Setup where
  chip : Chip
  perCTA : Nat
  paths : Array (Array Instr)
  scenario : Scenario
  deriving Inhabited

structure State where
  groups : Array Group
  lastIssue : Nat := 0
  drain : Nat := 0
  link : Nat := 0
  l2 : Nat := 0
  hbmBytes : Nat := 0
  issues : Nat := 0
  externalBytes : Nat := 0
  barrierVisits : Nat := 0
  deriving Inhabited

structure Choice where
  sm : Nat
  warp : Nat
  tick : Nat
  age : Nat
  deriving Repr, Inhabited

def wins (new best : Choice) : Bool :=
  new.tick < best.tick || (new.tick == best.tick && new.age < best.age)

def earliest (p : Setup) (s : State) : Option Choice := Id.run do
  let mut best := none
  for group in [:s.groups.size] do
    let g := s.groups[group]!
    for idx in [:g.warps.size] do
      let w := g.warps[idx]!
      if w.blocked then continue
      let ops := p.paths[w.path]!
      if w.pc >= ops.size then continue
      let j := ops[w.pc]!
      let port := idx % 4
      let mut release := max s.lastIssue (max w.readyAt g.ports[port]!)
      release := max release g.fabric[j.resource port]!
      if j.kind == .drain then release := max release g.asyncEnd[idx/p.perCTA]!
      if let .phase k := j.kind then
        let issued := g.publication[(idx/p.perCTA)*2+k]?.getD 0
        if issued == 0 then continue
        release := max release issued
      let pick := Choice.mk group idx release w.age
      if best.isNone || wins pick best.get! then best := some pick
  return best

def reserve (c : Chip) (prior tick bytes : Nat) : Nat :=
  max prior (tick*c.rate) + bytes*c.khz

/-- Commit a grant. Record events on the selected warp only. Local resource
    occupancy and issue slots are shared. A CTA barrier releases after its
    last arrival. Completion of async copies is joined at DEPBAR. -/
def commit (p : Setup) (s : State) (e : Choice) : State := Id.run do
  let mut g := s.groups[e.sm]!
  let w := g.warps[e.warp]!
  let ops := p.paths[w.path]!
  let j := ops[w.pc]!
  let t := e.tick
  let port := e.warp % 4
  let b := e.warp / p.perCTA
  let localEnd := t + j.work
  let bytes := if j.external then j.bytes*g.copies else 0
  let store := j.kind == .store
  let billed := if p.scenario.hbm store then bytes else 0
  let link := if billed>0 then reserve p.chip s.link t billed else s.link
  let l2 := if p.scenario.twoLinks && bytes>0 then max s.l2 (t*secondRate) + bytes*p.chip.khz else s.l2
  let busEnd := if billed>0 then max localEnd (ceilD link p.chip.rate) else localEnd
  let cacheEnd := if p.scenario.twoLinks && bytes>0 then max busEnd (ceilD l2 secondRate) else busEnd
  let completion := if !store && bytes>0 then max cacheEnd (t+p.scenario.delay) else cacheEnd
  let written := Control.release j.ctrl.writeSlot (completion-t)
  let latched := Control.release j.ctrl.readSlot j.work
  let gates := (written++latched).foldl (mark t) w.signals
  let gap := t + max 1 j.ctrl.stall
  let release := if h : w.pc+1 < ops.size then
      let next := ops[w.pc+1]
      next.ctrl.waitMask.foldl (fun d slot => max d (get gates slot)) gap
    else gap
  let barrier := j.kind == .barrier
  let nxt : Warp := ⟨w.path,w.pc+1,release,t+1,barrier,gates⟩
  g := {g with
    ports := g.ports.set! port (t+1)
    fabric := g.fabric.set! (j.resource port) localEnd
    warps := g.warps.set! e.warp nxt}
  if j.kind == .copy then
    g := {g with asyncEnd := g.asyncEnd.modify b (max completion)}
  -- At most two one-shot bulk-transfer channels per CTA, in producer order.
  -- Waiting warps need the matching post and all bytes through that copy.
  if let .publish k := j.kind then
    let before := if g.publication.isEmpty then Array.replicate (g.asyncEnd.size*2) 0 else g.publication
    g := {g with publication := before.set! (b*2+k) (max (t+1) g.asyncEnd[b]!)}
  if barrier then
    let k := g.arrivals[b]! + 1
    if k = p.perCTA then
      g := {g with arrivals := g.arrivals.set! b 0}
      for i in [b*p.perCTA:(b+1)*p.perCTA] do
        g := {g with warps := g.warps.modify i fun x =>
          {x with blocked := false, readyAt := max x.readyAt (t+1)}}
    else
      g := {g with arrivals := g.arrivals.set! b k}
  return {
    groups := s.groups.set! e.sm g, lastIssue := t, drain := max s.drain completion,
    link := link, l2 := l2, hbmBytes := s.hbmBytes + billed, issues := s.issues + g.copies, externalBytes := s.externalBytes + bytes,
    barrierVisits := s.barrierVisits + if barrier then g.copies else 0}

def total (p : Setup) (gs : Array Group) (countCopies : Bool) : Nat :=
  gs.foldl (fun z g => z + (if countCopies then g.copies else 1) *
    g.warps.foldl (fun n w => n + p.paths[w.path]!.size) 0) 0

def wave (p : Setup) (groups : Array Group) : Except String State := do
  let mut state : State := {groups}
  for _ in [:total p groups false] do
    let some head := earliest p state | throw "blocked CTA or malformed path"
    state := commit p state head
  if (earliest p state).isSome then throw "accounting mismatch"
  if state.issues != total p groups true then throw "wrong dynamic issue count"
  if state.groups.any (fun g => g.arrivals.any (· != 0)) then throw "unbalanced barrier"
  if state.issues > 4*p.chip.sms*(state.lastIssue+1) then throw "port bound"
  if state.drain < p.chip.linkTime state.hbmBytes then throw "link bound"
  if p.scenario.twoLinks && state.drain < ceilD (state.externalBytes*p.chip.khz) secondRate then throw "second link"
  return state
end Fabric

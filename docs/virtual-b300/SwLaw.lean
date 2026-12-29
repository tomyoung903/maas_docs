import SwProgram
/-!
Necessary projections of any schedule on the streaming machine.

Priorities, CTA placement and the amount of overlap are unrestricted here.
The first request has to reach the first memory operation in some warp.
Between adjacent instructions on that warp, the control gap always applies.
When the pipe is the same it also has to finish the previous service.
The memory link drains all requests. A cache hit or a change of program
invalidates the demand premise and requires a different bound.
-/
namespace Swi
open Fabric

def waits : List Word → List Nat
  | a :: b :: rest =>
    if a.bytes ≠ 0 then [] else
    max (max 1 (a.field%16)) (if a.pipe = b.pipe then a.dur else 0) :: waits (b::rest)
  | _ => []

def transfer (a : Word) :=
  if a.kind == .load || a.kind == .store then a.bytes else 0
def demand := (words.map transfer).sum
def lead := (waits words).sum

set_option maxHeartbeats 3000000
set_option maxRecDepth 8192

theorem prefixCost : lead = 103 ∧ (waits words).length = 32 ∧
    (words[32]!).kind = .load := by decide +kernel
theorem volume : demand = 3072 ∧ words.length = 213 ∧
    (words.filter (fun w => w.bytes != 0)).length = 6 := by decide +kernel

/-- The selected warp can be any warp that supplies the first request. -/
inductive PathTo : List Nat → Nat → Nat → Prop where
  | done {t} : PathTo [] t t
  | step {a b c d ds} : a+d ≤ b → PathTo ds b c → PathTo (d::ds) a c

theorem latency {ds x y} (h : PathTo ds x y) : x + ds.sum ≤ y := by
  induction h with
  | done => simp
  | step gap _ ih => rw [List.sum_cons]; omega

structure Packet where
  tick : Nat
  bytes : Nat

def serve : Nat → List Packet → Nat
  | u,[] => u
  | u,p::ps => serve (reserve chip u p.tick p.bytes) ps

theorem busy (packets : List Packet) (u : Nat) :
    u + (packets.map Packet.bytes).sum * 2032000 ≤ serve u packets := by
  induction packets generalizing u with
  | nil => simp [serve]
  | cons p ps ih =>
    rw [serve,List.map_cons,List.sum_cons,Nat.add_mul]
    apply Nat.le_trans _ (ih _)
    change _ ≤ max u (p.tick * 7672320000) + p.bytes*2032000 + _
    omega

def floorTicks (rows : Nat) := 103 + (32512*rows + 4994)/4995

/-- Project a legal trace onto just the prefix of the first issuing warp,
    the byte counts and times of all requests, and the final drain. -/
structure Projection (rows stop : Nat) where
  start : Nat
  first : Packet
  rest : List Packet
  reach : PathTo (waits words) start first.tick
  traffic : first.bytes + (rest.map Packet.bytes).sum = rows*8*demand
  drained : serve 0 (first::rest) ≤ stop*chip.rate

theorem minimum {rows stop} (h : Projection rows stop) :
    floorTicks rows ≤ stop := by
  have a := latency h.reach
  change h.start + lead ≤ _ at a
  rw [prefixCost.1] at a
  have b := h.traffic
  rw [volume.1] at b
  have z := Nat.le_trans (busy h.rest (reserve chip 0 h.first.tick h.first.bytes)) h.drained
  change max 0 (h.first.tick*7672320000) + h.first.bytes*2032000 +
    (h.rest.map Packet.bytes).sum*2032000 ≤ stop*7672320000 at z
  unfold floorTicks
  omega

theorem bandwidth (rows : Nat) :
    103 + chip.linkTime (rows*8*demand) = floorTicks rows := by
  rw [volume.1]
  change 103 + (rows*8*3072*2032000 + 7672319999) / 7672320000 = _
  unfold floorTicks
  omega

/-- If a witness finishes at the link floor, no different scheduling
    choices satisfying the necessary projections can improve it. -/
theorem noFaster {rows target : Nat} (hit : target = floorTicks rows)
    (stop : Nat) (h : Projection rows stop) : target ≤ stop := hit ▸ minimum h

#print axioms prefixCost
#print axioms volume
#print axioms minimum
#print axioms bandwidth
#print axioms noFaster
end Swi

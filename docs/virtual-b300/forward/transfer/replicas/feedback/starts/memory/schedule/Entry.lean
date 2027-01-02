import Verifier
open Dispatch Dispatch.Gelu
namespace Replay
set_option maxHeartbeats 5000000

def word (a : ByteArray) (i : Nat) : Nat :=
  a[2*i]!.toNat + 256*a[2*i+1]!.toNat

def timeline (a : ByteArray) (lane off : Nat) : Clock :=
  let start := off+4+235*lane
  fun i => if i<233 then word a (start+i) else 0

def table (a : ByteArray) (bins : Array (List Nat)) (s lane : Nat) : Table :=
  let slots := (List.range 16).map (fun j =>
    bins[s*16+j]!.reverse.map (timeline a lane))
  let last := slots.flatten.foldl (fun k t => max k (t 231)) 0
  ⟨slots,last⟩

def read (a : ByteArray) : Option (List Dispatch.Gelu.Record) := do
  guard (a.size = 24576*944*2)
  let mut bins : Array (List Nat) := Array.replicate (148*16) []
  let mut counts : Array Nat := Array.replicate 148 0
  for i in [:24576] do
    let off := 944*i
    let sm := word a off
    let slot := word a (off+1)
    guard (1≤sm ∧ sm≤148 ∧ slot<16)
    let s := sm-1
    bins := bins.modify (16*s+slot) (fun xs => off::xs)
    counts := counts.modify s (·+1)
  return (List.range 148).map (fun s =>
    ⟨counts[s]!,table a bins s 0,table a bins s 1,table a bins s 2,table a bins s 3⟩)

def accept (T : Nat) (a : ByteArray) : Bool :=
  match read a with
  | none => false
  | some xs => test T xs

theorem acceptSound {T : Nat} {a : ByteArray} (h : accept T a) : Legal 994 T := by
  unfold accept at h
  split at h
  · contradiction
  · exact testSound h

theorem triple {a b c : ByteArray}
    (ha : accept 51998 a) (hb : accept 51742 b) (hc : accept 51709 c) :
    ¬ Optimal 994 51998 ∧ ¬ Optimal 994 51742 ∧
    Legal 994 51709 ∧ (∀ T, Legal 994 T → 51527 ≤ T ∧ 10000*51709 < 10036*T) := by
  have h := improvement (acceptSound ha) (acceptSound hb) (acceptSound hc)
  exact ⟨h.1,h.2.1,h.2.2.2.2⟩

#print axioms acceptSound
#print axioms triple
end Replay

def main (args : List String) : IO UInt32 := do
  let [budget,input] := args | do
    IO.eprintln "Expected T and a .u16 witness file"
    return 2
  let some t := budget.toNat? | return 2
  let bytes ← IO.FS.readBinFile input
  let start ← IO.monoMsNow
  let ok := Replay.accept t bytes
  let stop ← IO.monoMsNow
  IO.println s!"{input} {bytes.size} bytes, T={t}, accept={ok}, {stop-start} ms"
  if ok then return 0 else return 1

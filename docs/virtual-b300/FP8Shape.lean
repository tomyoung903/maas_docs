import RingGrid
import PackedGrid

/-!
Every resource class depends only on the mnemonic category. Input files
contain category, transfer width and compiler control. There is no time
field or efficiency parameter. Slots are hypotheses, not silicon latencies.
The legacy flag reproduces the older one-slot FP32x2 rule to expose the
disagreement between the two historical decoders. Never use a kernel ID
in this function.
-/
namespace FP8
def service (name : String) (legacy : Bool) : Option (Nat × Nat) :=
  match name with
  | "FFMA" | "FMUL" => some (0,1)
  | "FMUL2" => some (0,if legacy then 1 else 2)
  | "HFMA2" => some (0,2)
  | "REDUX" | "SHFL" => some (2,4)
  | "ISETP" | "MOV" | "SEL" | "VIADD" => some (3,1)
  | "IADD3" | "IMAD" | "LEA" | "LOP3" | "PLOP3" | "PRMT" | "SHF" => some (3,2)
  | "IMAD.WIDE" => some (3,4)
  | "F2FP" | "F2I" | "I2FP" => some (4,2)
  | "CS2R" | "LDC" | "LDCU" | "P2R" | "R2UR" | "S2R" | "S2UR" | "UFLO"
  | "UIADD3" | "UIMAD" | "UISETP" | "ULEA" | "ULOP3" | "UMOV" | "UPLOP3"
  | "UPRMT" | "USEL" | "USHF" | "VOTEU" => some (5,1)
  | "ACQBULK" | "ARRIVES" | "BAR" | "BPT" | "BRA" | "BSSY" | "BSYNC"
  | "CALL" | "CCTL" | "DEPBAR" | "ELECT" | "EXIT" | "FENCE" | "MEMBAR"
  | "NANOSLEEP" | "NOP" | "PREEXIT" | "R2P" | "RET" | "SYNCS" | "UCGABAR_ARV"
  | "UCGABAR_WAIT" | "UGETNEXTWORKID" | "USETMAXREG" | "UTCATOMSWS" | "UTCBAR"
  | "UTCCP" | "UTCQMMA" | "UTMACCTL" | "UTMACMDFLUSH" | "UTMALDG" | "UTMASTG"
  | "UVIRTCOUNT" | "WARPSYNC" => some (6,1)
  | "ATOMS" | "LDG" | "LDGSTS" | "LDL" | "LDS" | "LDTM" | "STAS" | "STL"
  | "STS" | "STSM" => some (7,1)
  | _ => none

def chip : Fabric.Chip := ⟨148, 2032000, 7680, 3996000⟩
def dense : Nat := 4500000000000000

def blockProgram (m : Nat) :=
  if Fabric.ceilD m 64 * 16 ≤ chip.sms then 39 else
  if Fabric.ceilD m 128 * 16 ≤ chip.sms then 54 else 55

def axisProgram (m : Nat) := if m ≤ 256 then 37 else 52

def dispatch (m : Nat) := [blockProgram m,axisProgram m,24]

def fastDiv (d : Nat) : Nat × Nat × Nat :=
  let r := Nat.log2 (d-1) + (if d ≤ 1 then 0 else 1)
  if d == 2^r then (1,0,r) else (Fabric.ceilD (2^(32+r)) d - 2^32,1,r-1)

structure Geometry where
  gx : Nat
  gy : Nat
  gz : Nat
  turn : Nat
  deriving Repr

def grid (m tag : Nat) : Geometry :=
  let r := Fabric.ceilD m 256
  if tag == 24 then ⟨2,1,min (chip.sms/2) (8*r),0⟩
  else if tag == 39 || tag == 54 then ⟨Fabric.ceilD m (if tag == 39 then 64 else 128),16,1,0⟩
  else
    let h := if tag == 37 then 128 else 256
    let nr := Fabric.ceilD m h
    let y := if tag == 52 then 2 else 1
    let nc := 16 / y
    ⟨2 * min nr nc, y * max nr nc,1,if nr>nc then 1 else 0⟩

def literal (n : Nat) : String := toString (2048+4*n)

def specialize (m tag : Nat) (template : String) : Except String String := do
  if m<80 || m>8192 || m%16 != 0 || !(dispatch m).contains tag then throw "unsupported M or code"
  let g := grid m tag
  let den := Fabric.ceilD m 256
  let (mult,u,v) := fastDiv den
  let d := [("x",toString g.gx),("y",toString g.gy),("z",toString g.gz),
    ("gx",literal g.gx),("gy",literal g.gy),("turn",literal g.turn),
    ("rows",literal m),("words",literal (32*m)),("workers",literal g.gz),
    ("v",literal v),("u",literal u),("scales",literal (Fabric.ceilD m 128)),
    ("den",literal den),("mult",literal mult)]
  let out := d.foldl (fun s (key,val) => s.replace ("@"++key++"@") val) template
  if out.contains "@" then throw "unbound operand"
  return out

end FP8

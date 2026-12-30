import Count

/-! A partial reciprocal for the unsigned and positive signed divides in
    the attention grid mapping. Only exactly representable positive integers
    enter this rule. The quotient and remainder use integer arithmetic.
    A bit displacement is an explicit hypothesis for the approximation. -/
namespace Flight.SplitRcp
open Power
def integral (n : Nat) : Val :=
  if n = 0 || n > 2^24 then none else some (Count.bits n)

def readInteger (x : Nat) : Val := do
  let n ← truncate x
  if integral n = some x then some n else none

def nearest (n : Nat) : Nat :=
  let e := (n-1).log2+1
  let numer := 2^e * frac
  let significand := (numer+n/2)/n
  (126-e)*frac+significand

def inverse (x v : Nat) : Val := do
  let n ← readInteger x
  if v > 4 then none else some (nearest n + v - 2)
def evaluate (op : String) (xs : List Val) : Val :=
  match op,xs with
  | "i2rp",[some n] | "i2srp",[some n] => integral n
  | "rcp",[some x,some v] => inverse x v
  | "trunc",[some x] => truncate x
  | _,_ => none
def step (i : Inst) (r : Regs) (d : Domain) : Next :=
  if i.op == "i2rp" || i.op == "i2srp" || i.op == "rcp" || i.op == "trunc" then
    .advance (write r (read r i.predCode) i.outs [evaluate i.op (i.args.map (read r))])
  else Count.step i r d
theorem identity (x n : Nat) (h : readInteger x = some n) :
    integral n = some x := by
  simp only [readInteger,Option.bind_eq_bind,Option.bind_eq_some_iff] at h
  obtain ⟨m,_,g⟩ := h
  split at g
  · have hmn : m = n := Option.some.inj g
    subst n
    assumption
  · contradiction
end Flight.SplitRcp

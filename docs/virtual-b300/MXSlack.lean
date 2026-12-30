import IssueSlack
import FP8Shape
import Pair

/-!
The 16 FMUL2 positions in the captured FlashInfer program have four
different control words. They have no read or write scoreboard release.
One owner per (worker, rank, arithmetic port) issues those instructions.
Check the dynamic owner and instruction spacing separately in the trace.
This file does not prove how a physical SM indexes its pipes.
-/
namespace MXSlack
open Issue IssueSlack Flight.Ring.Pair

def row : List (Nat × Nat) :=
  [(665,71666),(666,2034),(667,2033),(669,2033),(671,2033),(673,2018),
   (675,2033),(677,2033),(679,2033),(681,2033),(683,2033),(685,2033),
   (687,2033),(689,2033),(691,2033),(693,2033)]

def ok (ctrl : Nat) : Bool :=
  match Control.unpack ctrl with
  | .ok f => f.writeSlot.isNone && f.readSlot.isNone && f.stall > 0
  | .error _ => false

theorem static : row.all (fun p => ok p.2) = true := by decide +kernel

theorem no_signal {pc bits : Nat} (inText : (pc,bits) ∈ row)
    {f : Control.Field} (decoded : Control.unpack bits = .ok f) (d : Nat) :
    Control.release f.writeSlot d ++ Control.release f.readSlot d = [] := by
  have good := (List.all_eq_true.mp static) (pc,bits) inText
  change ok bits = true at good
  unfold ok at good
  rw [decoded] at good
  simp at good
  simp [good.1.1,good.1.2,Control.release]

theorem shared_arithmetic :
    FP8.service "FMUL2" false = some (0,2) ∧
    FP8.service "FMUL2" true = some (0,1) := by decide +kernel

def physicalAddress (i worker : Nat) :=
  74*worker+i/6*37+(i%6%4)*8

theorem unit_id (f : Control.Field) (d i worker : Nat) :
    74*worker + (i/6*37 + unit ⟨⟨0,.alu,d,0,f⟩,0⟩ "kill" (i%6%4)) =
      physicalAddress i worker := by
  simp [unit,physicalAddress,Nat.add_assoc]

/-- Warps 4 and 5 of each rank share issue ports with warps 0 and 1.
    The owner restriction matters. Removing it can invalidate the result. -/
def owner (i : Nat) := i < 12 ∧ i % 6 < 4

theorem one_owner {i j : Nat} (a : owner i) (b : owner j) (u v : Nat) :
    physicalAddress i u = physicalAddress j v ↔ i=j ∧ u=v := by
  unfold owner at a b
  unfold physicalAddress
  omega

example : physicalAddress 0 0 = physicalAddress 4 0 := by decide

/-- A gap of at least two ticks follows either from the decoded stall or
    from an intervening issue by the same warp. -/
theorem spacing {a b c k : Nat} (next : a+max 1 k ≤ b)
    (later : b ≤ c) (law : 2 ≤ k ∨ b < c) : a+2 ≤ c := by omega

/-- At every one-tick stall the following instruction is a conversion.
    At the two-tick stalls the following instruction may also be a multiply. -/
def conversion (pc : Nat) :=
  [668,670,672,676,678,680,682,684,686,688,690,692,694].contains pc

theorem placement :
    row.all (fun (pc,bits) => decide (bits%16 ≥ 2) || conversion (pc+1)) = true := by
  decide +kernel

/-- Two adjacent grants at distance two exclude all demands of three
    ticks or more for the very same issue trace. Other traces could still
    have the same final duration. -/
theorem excludes {S : System} {h : History} {d t : Nat} {x y : Grant} {gs : List Grant}
    (runAt : IssueSlack.run S d h (x::y::gs) t) (port : related x.who y.who)
    (gap : y.tick = x.tick+2) : d ≤ 2 := by
  simp only [IssueSlack.run] at runAt
  have ready := runAt.2.1.2.1 x (List.mem_cons_self ..) port
  omega

theorem uses {S : System} {h : History} {d t : Nat} {y : Grant}
    {xs ys : List Grant} (r : IssueSlack.run S d h (xs ++ (y::ys)) t) :
    ∀ x ∈ (xs ++ h), related x.who y.who → x.tick + d ≤ y.tick := by
  induction xs generalizing h with
  | nil =>
    simp only [List.nil_append, IssueSlack.run] at r ⊢
    exact r.1.2.1
  | cons a xs ih =>
    simp only [List.cons_append, IssueSlack.run] at r
    intro x mem p
    have h' : x ∈ xs ++ (a::h) := by
      simp only [List.mem_append,List.mem_cons] at mem ⊢
      rcases mem with (a|b)|c
      · exact Or.inr (Or.inl a)
      · exact Or.inl b
      · exact Or.inr (Or.inr c)
    exact ih r.2 x h' p

theorem any_gap {S : System} {h : History} {d t : Nat} {x y : Grant}
    {xs ys : List Grant} (r : IssueSlack.run S d h (xs ++ (y::ys)) t)
    (mem : x ∈ xs) (port : related x.who y.who) (gap : y.tick = x.tick+2) :
    d ≤ 2 := by
  have e := uses r x (List.mem_append_left _ mem) port
  omega

#print axioms any_gap
#print axioms static
#print axioms no_signal
#print axioms shared_arithmetic
#print axioms one_owner
#print axioms placement
#print axioms excludes
end MXSlack

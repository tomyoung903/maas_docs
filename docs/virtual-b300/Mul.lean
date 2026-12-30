import Supply

/-!
Frozen PyTorch BF16 multiply, input #61. The two full waves are identical.
The final wave has 100 copies of a four-block SM and 48 copies of a
three-block SM. This certificate fixes the three serial wave boundaries.
-/
namespace Fabric.Mul
open Issue Audit Supply
def inst (pipe : Nat) (kind : Kind) (duration bytes control : Nat) : Instr :=
  match Control.unpack control with
  | .ok r => ⟨pipe, kind, duration, bytes, r⟩
  | .error _ => default
def path : Array Instr := #[
  inst 5 .alu 1 0 2033,
  inst 5 .alu 1 0 1809,
  inst 5 .alu 1 0 1841,
  inst 3 .alu 2 0 4069,
  inst 3 .alu 2 0 6129,
  inst 5 .alu 1 0 1811,
  inst 3 .alu 1 0 2029,
  inst 6 .alu 1 0 2037,
  inst 5 .alu 1 0 1841,
  inst 5 .alu 1 0 1880,
  inst 5 .alu 1 0 1905,
  inst 3 .alu 4 0 10212,
  inst 3 .alu 4 0 6116,
  inst 3 .alu 4 0 18418,
  inst 7 .load 1 512 3922,
  inst 3 .alu 4 0 2034,
  inst 5 .alu 1 0 1812,
  inst 7 .load 1 512 1905,
  inst 3 .alu 4 0 4068,
  inst 3 .alu 4 0 2033,
  inst 3 .alu 2 0 10211,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2034,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 18417,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 3 .alu 2 0 2033,
  inst 0 .alu 1 0 2033,
  inst 0 .alu 1 0 2033,
  inst 0 .alu 1 0 2033,
  inst 0 .alu 1 0 2033,
  inst 0 .alu 1 0 2033,
  inst 0 .alu 1 0 2033,
  inst 0 .alu 1 0 2033,
  inst 0 .alu 1 0 2033,
  inst 4 .alu 2 0 2018,
  inst 4 .alu 2 0 2034,
  inst 4 .alu 2 0 2034,
  inst 4 .alu 2 0 2021,
  inst 7 .store 1 512 2033,
  inst 6 .exit 1 0 2037]
def chip : Chip := ⟨148,2032000,7680,3996000⟩
def setup : Setup := ⟨chip,4,#[path],true⟩
def group (copies warps : Nat) : Group :=
  {copies,warps := Array.replicate warps {path := 0},
   arrivals := Array.replicate (warps/4) 0, asyncEnd := Array.replicate (warps/4) 0}
def full := #[group 148 48]
def tail := #[group 100 16, group 48 12]

set_option maxRecDepth 12000
set_option maxHeartbeats 10000000

theorem test : check setup 50 = true := by decide +kernel

theorem past (gs : Array Group)
    (h : (gs.all fun g => g.warps.all fun w => w.pc == 0) = true) :
    timed setup gs := by
  simp only [Array.all_eq_true,beq_iff_eq] at h
  intro i a j b
  unfold elapsed
  rw [h _ a _ b]
  simp [prior]

theorem fullBytes : remaining setup full = 10911744 := by decide +kernel
theorem tailBytes : remaining setup tail = 3342336 := by decide +kernel

theorem fullMin (now : Bool) : minimal now setup {groups := full} 2940 := by
  have h := bound (now := now) (p := setup) (gs := full) rfl
    (by decide +kernel) test (past _ (by decide +kernel))
    (by rw [fullBytes]; decide)
  rw [fullBytes] at h
  exact h
theorem tailMin (now : Bool) : minimal now setup {groups := tail} 936 := by
  have h := bound (now := now) (p := setup) (gs := tail) rfl
    (by decide +kernel) test (past _ (by decide +kernel))
    (by rw [tailBytes]; decide)
  rw [tailBytes] at h
  exact h

def reaches (now : Bool) (gs : Array Group) (t : Nat) :=
  ∃ xs s, Legal now setup {groups := gs} xs s ∧ finished setup s = true ∧ cost s = t

def runs (now : Bool) (t : Nat) :=
  ∃ a b c, reaches now full a ∧ reaches now full b ∧ reaches now tail c ∧ a+b+c = t

theorem floor {now : Bool} {t : Nat} (h : runs now t) : 6816 ≤ t := by
  obtain ⟨a,b,c,⟨_,_,x₁,y₁,rfl⟩,⟨_,_,x₂,y₂,rfl⟩,⟨_,_,x₃,y₃,rfl⟩,rfl⟩ := h
  have x := fullMin now _ _ x₁ y₁
  have y := fullMin now _ _ x₂ y₂
  have z := tailMin now _ _ x₃ y₃
  omega

theorem clock : chip.ns 6816 = 3355 := by decide +kernel

#print axioms floor
end Fabric.Mul

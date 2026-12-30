import LagFloor
import Mul
namespace Fabric.Mul
open Response
variable {lo hi t : Nat} {now : Bool}

set_option maxRecDepth 12000
set_option maxHeartbeats 10000000
theorem fullReads : requests setup full = 7274496 := by decide +kernel
theorem tailReads : requests setup tail = 2228224 := by decide +kernel
theorem valid : Bill.valid setup = true := by decide +kernel
theorem fullLag (h : completes now setup full lo hi t) :
    2940 ≤ t ∧ 1977+lo ≤ t := by
  have f := Response.floor valid rfl (by decide +kernel) test (past _ (by decide +kernel))
    (by rw [fullBytes];decide) (by rw [fullReads];decide) h
  rw [fullBytes,fullReads] at f
  change 2940 ≤ t ∧ 50+lo+1927 ≤ t at f
  omega
theorem tailLag (h : completes now setup tail lo hi t) :
    936 ≤ t ∧ 641+lo ≤ t := by
  have f := Response.floor valid rfl (by decide +kernel) test (past _ (by decide +kernel))
    (by rw [tailBytes];decide) (by rw [tailReads];decide) h
  rw [tailBytes,tailReads] at f
  change 936 ≤ t ∧ 50+lo+591 ≤ t at f
  omega

def launch (now : Bool) (lo hi t : Nat) :=
  ∃ a b c, completes now setup full lo hi a ∧ completes now setup full lo hi b ∧
    completes now setup tail lo hi c ∧ a+b+c=t

theorem necessary (h : launch now lo hi t) :
    2*max 2940 (1977+lo) + max 936 (641+lo) ≤ t := by
  obtain ⟨a,b,c,x,y,z,rfl⟩ := h
  have f := fullLag x
  have g := fullLag y
  have l := tailLag z
  omega

theorem envelope (h : launch now lo hi t) :
    6816 ≤ t ∧ 6521+lo ≤ t ∧ 4595+3*lo ≤ t := by
  have u := necessary h
  omega
#print axioms envelope
end Fabric.Mul

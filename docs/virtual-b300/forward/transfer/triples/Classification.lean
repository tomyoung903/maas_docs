import TwoColors
import SharpA
import SharpB
namespace ThreeSizes
set_option maxHeartbeats 10000000
set_option maxRecDepth 64000

def gap (lo hi : Int) (t : Test) := decide
  ((t.arity = 1 → lo ≤ (curve (box t 254 0 125)).lo) ∧
   (t.arity = 2 → (curve (box t 254 0 125)).hi ≤ hi))

def counts (p : List Test) (n : Nat) := p.countP (fun t => t.arity == n)

def oneOrMore (t : Test) : Bool := t.arity == 1

theorem validSplit (p : List Test) : Distinguished p oneOrMore := by
  refine ⟨true,?_⟩
  intro t _
  unfold oneOrMore
  constructor <;> intro h <;> simp [h]

namespace A

theorem frequencies : counts panel 1 = 30 ∧ counts panel 2 = 4 ∧ counts panel 3 = 1 := by
  decide +kernel

theorem signed : panel.all (gap 151491 (-1859209)) = true := by decide +kernel

theorem supporting : panel.all (accepted (-3614432) (-3885408)) = true := by decide +kernel

theorem unavoidable {id : Test → Bool} :
    TwoGrids panel id ↔ Distinguished panel id :=
  classified (m:=case_abs) (n:=case_mse) (by decide +kernel) (by decide +kernel)
    rfl rfl checked supporting (by decide)

theorem necessaryBit : ¬ TwoGrids panel (fun _ => false) :=
  noSingle (m:=case_abs) (n:=case_mse) (by decide +kernel) (by decide +kernel)
    rfl rfl supporting (by decide)

theorem sufficientBit : TwoGrids panel oneOrMore :=
  unavoidable.mpr (validSplit _)

end A

namespace B

theorem frequencies : counts panel 1 = 30 ∧ counts panel 2 = 4 ∧ counts panel 3 = 1 := by
  decide +kernel

theorem signed : panel.all (gap 110089 (-1768785)) = true := by decide +kernel

theorem supporting : panel.all (accepted (-3247844) (-3473256)) = true := by decide +kernel

theorem unavoidable {id : Test → Bool} :
    TwoGrids panel id ↔ Distinguished panel id :=
  classified (m:=case_abs) (n:=case_mse) (by decide +kernel) (by decide +kernel)
    rfl rfl checked supporting (by decide)

theorem necessaryBit : ¬ TwoGrids panel (fun _ => false) :=
  noSingle (m:=case_abs) (n:=case_mse) (by decide +kernel) (by decide +kernel)
    rfl rfl supporting (by decide)

theorem sufficientBit : TwoGrids panel oneOrMore :=
  unavoidable.mpr (validSplit _)

end B

end ThreeSizes

import JointAllRangeFreeException
import PairWitness
/-! The original six position ranges are given 32 ns tolerance each. How
much additional tolerance, in total, is necessary to explain the pair?
An allowance b r is an integer in units of 1/(18288 * sumW w) ns.
Rescaling weights and allowances together represents any rational choice. -/
namespace Board.Decode.Margin
open Mixtures Pairs JointAllRangeFreeException
set_option maxHeartbeats 1800000

abbrev cases6 := (parts gs).flatten

def Extra (x : Combo Nat) (b : Row → Int) :=
  (∀ v ∈ cases6, 0 ≤ b v.2) ∧
  plan chip true models (parts gs) x (fun r => slack x + b r)

theorem weightsBound : ∀ v ∈ cases6, v.1 ≤ 3982738512 * ((fun _ : Row => 1) v.2) := by
  have h : cases6.all (fun v => decide (v.1 ≤ 3982738512 * (1:Int))) = true := by decide +kernel
  simpa only [List.all_eq_true,decide_eq_true_eq] using h

theorem minTotal {x : Combo Nat} {b : Row → Int} (h : Extra x b) :
    40996263307 * (18288 * sumW x) ≤ 1493526942 * total cases6 b := by
  have pr := (cert legal rows cols).2
  have ok := (agreement (clockOrdered 7620 10160 models) true _ _ _).mpr h.2
  have z : 7024651600753536 * sumW x ≤ lin cases6 (fun r => slack x + b r) :=
    universal ok pr
  have mass : sumW cases6 = 8587164110 := by decide +kernel
  have cap : lin cases6 b ≤ 3982738512 * total cases6 b := by
    simpa only [Int.one_mul] using capSum (a:=3982738512) (r:=fun _ : Row => 1) h.1 weightsBound
  rw [Mixtures.add,constant,mass] at z
  unfold slack at z
  omega

theorem upTo27 {x : Combo Nat} {b : Row → Int} (h : Extra x b) :
    27 * (18288 * sumW x) < total cases6 b := by
  have z := minTotal h
  have p := h.2.2.1
  omega

-- idx 3 is the first SwiGLU call, idx 5 is its last call.
def witness : Combo Nat := [(110757875,41),(210414282,74),(93696438,110)]
def bonus (idx : Nat) (r : Row) : Int :=
  if r.serial=idx then 208261017599560 else 0

-- The certificate permits the selected endpoint to move outward only.
-- In particular the opposite endpoint still satisfies the 32 ns test.
def side (idx : Nat) (low : Bool) (off : Int) (g : Group) :=
  decide (0 ≤ off) && g.2.all fun v =>
    let r := v.2
    decide (0 ≤ bonus idx r) &&
    decide (lin witness (fun m => (difference chip).early m r) ≤
      slack witness + (if low then bonus idx r else 0) + off) &&
    decide (lin witness (fun m => (difference chip).late m r) ≤
      slack witness + (if low then 0 else bonus idx r) - off)

def covers (idx : Nat) (low : Bool) (delta : Int) :=
  gs.all fun g =>
    side idx low (if g.2.any (fun v => v.2.serial ≥ 3) then delta else 0) g

theorem first : covers 3 true 8990970353959320 = true := by decide +kernel
theorem last : covers 5 false 9199231371558880 = true := by decide +kernel

theorem fromSide {idx : Nat} {low : Bool} {delta : Int}
    (h : covers idx low delta = true) : Extra witness (bonus idx) := by
  have size : choices models witness = true := by decide +kernel
  simp only [choices,Bool.and_eq_true,posIff,decide_eq_true_eq,List.all_eq_true] at size
  simp only [covers,side,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at h
  constructor
  · intro v mem
    obtain ⟨vs,u,t⟩ := List.mem_flatten.mp mem
    obtain ⟨g,k,rfl⟩ := List.mem_map.mp u
    exact ((h _ k).2 _ t).1.1
  · apply (agreement (clockOrdered 7620 10160 models) true _ _ _).mp
    refine ⟨size.1.1,size.1.2,size.2,?_⟩
    intro vs u
    obtain ⟨g,k,rfl⟩ := List.mem_map.mp u
    have z := h _ k
    refine ⟨_,⟨z.1,by simp⟩,?_⟩
    intro v t
    obtain ⟨⟨n,a⟩,b⟩ := z.2 _ t
    have nz := room size.1.2
    dsimp only
    unfold chip at a b
    cases low <;> simp only [Bool.false_eq_true,ite_true,ite_false] at a b <;> omega

theorem attained :
    Extra witness (bonus 3) ∧ Extra witness (bonus 5) ∧
    40996263307 * (18288 * sumW witness) = 1493526942 * total cases6 (bonus 3) ∧
    40996263307 * (18288 * sumW witness) = 1493526942 * total cases6 (bonus 5) :=
  ⟨fromSide first,fromSide last,by decide +kernel,by decide +kernel⟩

#print axioms minTotal
#print axioms upTo27
#print axioms first
#print axioms last
#print axioms attained
end Board.Decode.Margin

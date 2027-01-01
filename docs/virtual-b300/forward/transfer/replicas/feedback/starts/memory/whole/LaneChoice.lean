import TimingGap
open TimingGap
namespace LaneChoice

-- One vote per copy represents every rational mixture after clearing
-- denominators. The final field is the number of copies using rule five.
structure Point where
  x : Int
  y : Int
  five : Int
  deriving DecidableEq

def panel : List Point := [
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2150,0⟩,
  ⟨39289,2151,0⟩,
  ⟨39289,2151,0⟩,
  ⟨39289,2149,0⟩,
  ⟨39289,2150,0⟩,
  ⟨39289,2151,0⟩,
  ⟨39289,2151,0⟩,
  ⟨39289,2149,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39289,2156,0⟩,
  ⟨39819,2142,0⟩,
  ⟨39819,2142,0⟩,
  ⟨39819,2142,0⟩,
  ⟨39819,2142,0⟩,
  ⟨39887,1854,0⟩,
  ⟨39887,1854,0⟩,
  ⟨39887,1854,0⟩,
  ⟨39887,1854,0⟩,
  ⟨39849,1861,0⟩,
  ⟨39849,1861,0⟩,
  ⟨39849,1861,0⟩,
  ⟨39849,1861,0⟩,
  ⟨39849,1861,0⟩,
  ⟨39849,1861,0⟩,
  ⟨39849,1861,0⟩,
  ⟨39849,1861,0⟩,
  ⟨39795,1857,0⟩,
  ⟨39795,1857,0⟩,
  ⟨39795,1857,0⟩,
  ⟨39795,1857,0⟩,
  ⟨39843,1861,0⟩,
  ⟨39843,1861,0⟩,
  ⟨39843,1861,0⟩,
  ⟨39843,1861,0⟩,
  ⟨39839,1860,0⟩,
  ⟨39839,1860,0⟩,
  ⟨39839,1860,0⟩,
  ⟨39839,1860,0⟩,
  ⟨40196,1860,0⟩,
  ⟨40196,1860,0⟩,
  ⟨40196,1860,0⟩,
  ⟨40196,1860,0⟩,
  ⟨39807,1860,0⟩,
  ⟨39807,1860,0⟩,
  ⟨39807,1860,0⟩,
  ⟨39807,1860,0⟩,
  ⟨40004,1860,0⟩,
  ⟨40004,1860,0⟩,
  ⟨40004,1860,0⟩,
  ⟨40004,1860,0⟩,
  ⟨40299,1850,0⟩,
  ⟨40299,1850,0⟩,
  ⟨40299,1850,0⟩,
  ⟨40299,1850,0⟩,
  ⟨51998,1850,1⟩,
  ⟨51998,1850,1⟩,
  ⟨51998,1850,1⟩,
  ⟨51998,1850,1⟩,
  ⟨41928,1850,0⟩,
  ⟨41928,1850,0⟩,
  ⟨41928,1850,0⟩,
  ⟨41928,1850,0⟩,
  ⟨41928,1850,0⟩,
  ⟨41928,1850,0⟩,
  ⟨41928,1850,0⟩,
  ⟨41928,1850,0⟩
]

inductive Mix : Int → Int → Int → Int → Prop where
  | nil : Mix 0 0 0 0
  | cons {d x y m} (p : Point) (ok : p ∈ panel) (xs : Mix d x y m) :
      Mix (d+1) (x+p.x) (y+p.y) (m+p.five)

def envelope (d x y m : Int) :=
  0≤m ∧ m≤d ∧ x≤51998*d ∧ 1850*d≤y ∧
  40*x-30*y≤1621620*d+402800*m

theorem data :
    panel.length=97 ∧ panel.all (fun p => decide (0≤p.five ∧ p.five≤1 ∧
      p.x≤51998 ∧ 1850≤p.y ∧ 40*p.x-30*p.y≤1621620+402800*p.five))=true := by
  decide +kernel

theorem outer {d x y m : Int} (h : Mix d x y m) : envelope d x y m := by
  induction h with
  | nil => unfold envelope;omega
  | cons p ok _ ih =>
    have good := List.all_eq_true.mp data.2 p ok
    simp only [decide_eq_true_eq] at good
    unfold envelope at *
    omega

theorem lowerWeight {d x y m t : Int} (h : Mix d x y m)
    (fit : fits x y d t (72*32*d)) : 17991*d ≤ 20140*m := by
  have lim := outer h
  unfold envelope at lim
  have need := inverse fit
  omega

theorem copies {d x y m : Int} (s : Mix d x y m) (p : Point) (b : p ∈ panel)
    (n : Nat) : Mix (d+n) (x+n*p.x) (y+n*p.y) (m+n*p.five) := by
  induction n with
  | zero => simpa using s
  | succ n ih =>
    have add := Mix.cons p b ih
    have sn : (↑(n+1) : Int) = (n:Int)+1 := by omega
    simpa only [sn, Int.add_mul, Int.one_mul, Int.add_assoc] using add

theorem five : (⟨51998,1850,1⟩ : Point) ∈ panel := by decide +kernel
theorem six : (⟨41928,1850,0⟩ : Point) ∈ panel := by decide +kernel

-- Every rational share at or above the cutoff can be realized with
-- the remaining copies assigned to rule six. It uses one offset for both.
theorem realize (a b : Nat) (total : 0 < a + b)
    (good : 17991 * (a+b) ≤ 20140 * a) :
    ∃ x y : Int, Mix ((a:Int)+b) x y a ∧
      fits x y ((a:Int)+b) (85044*((a:Int)+b)) (72*32*((a:Int)+b)) := by
  have q := copies (copies Mix.nil _ five a) _ six b
  simp only [Int.zero_add, Int.mul_one, Int.mul_zero, Int.add_zero] at q
  refine ⟨_,_,q,?_⟩
  rw [criterion]
  omega

theorem edge :
    ∃ x y, Mix 20140 x y 17991 ∧ fits x y 20140 (85044*20140) (72*32*20140) := by
  exact realize 17991 2149 (by decide) (by decide)

-- Fixed frequency, in units of 1/254 ns. There are 125 units per tick.
def fixed (x y d t e : Int) :=
  0<d ∧ 0≤t ∧ 0≤e ∧
  254*29504*d-e ≤ 125*x+t ∧ 125*x+t ≤ 254*29920*d+e ∧
  254*1888*d-e ≤ 125*y+t ∧ 125*y+t ≤ 254*1920*d+e

theorem fixedFloor {d x y m t e : Int} (h : Mix d x y m) (fit : fixed x y d t e) :
    368918*d ≤ e ∧ (t=0 → 994266*d ≤ e) := by
  have lim := outer h
  unfold envelope at lim
  unfold fixed at fit
  omega

theorem fixedEdge :
    Mix 1 51998 1850 1 ∧ fixed 51998 1850 1 625348 368918 ∧
    fixed 51998 1850 1 0 994266 := by
  exact ⟨Mix.cons _ five Mix.nil,by unfold fixed; decide,by unfold fixed; decide⟩

#print axioms lowerWeight
#print axioms realize
#print axioms edge
#print axioms fixedFloor
#print axioms fixedEdge
end LaneChoice

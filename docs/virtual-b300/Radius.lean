import Across
import AcrossIndividual
/-!
Allow each of four observed runtimes to move independently. All quantities
are rational nanoseconds represented with a common positive denominator.
The two multiplication launches alone force the necessary perturbation.
Matching witnesses also cover the two normalization launches.
-/
namespace Radius
open TraceBlock

def near (pct pred measured : Nat) :=
  (100-pct)*measured ≤ 100*pred ∧ 100*pred ≤ (100+pct)*measured

def permitted (pct den radius x y u v : Nat) :=
  1280*den ≤ u+radius ∧ u ≤ 1344*den+radius ∧
  3520*den ≤ v+radius ∧ v ≤ 3553*den+radius ∧
  near pct x u ∧ near pct y v

variable {l a b den radius x y u v : Nat}


theorem necessaryHeld3
    (sim : RollingRows.run false l a b) (adj : RollingRows.corrected den a b x y)
    (ok : permitted 3 den radius x y u v) :
    13158054*den ≤ 50800*radius := by
  have sep := RollingRows.differences sim
  simp only [Bool.false_eq_true,ite_false] at sep
  rcases adj with ⟨_,_,_⟩
  unfold permitted near at ok
  rcases sep with h|⟨h,_⟩ <;>
    have := Nat.mul_le_mul_right den h <;>
    simp only [Nat.add_mul,Nat.mul_assoc] at * <;> omega
#print axioms necessaryHeld3

theorem necessaryHeld10
    (sim : RollingRows.run false l a b) (adj : RollingRows.corrected den a b x y)
    (ok : permitted 10 den radius x y u v) :
    4564980*den ≤ 50800*radius := by
  have sep := RollingRows.differences sim
  simp only [Bool.false_eq_true,ite_false] at sep
  rcases adj with ⟨_,_,_⟩
  unfold permitted near at ok
  rcases sep with h|⟨h,_⟩ <;>
    have := Nat.mul_le_mul_right den h <;>
    simp only [Nat.add_mul,Nat.mul_assoc] at * <;> omega
#print axioms necessaryHeld10

theorem necessaryPosted3
    (sim : RollingRows.run true l a b) (adj : RollingRows.corrected den a b x y)
    (ok : permitted 3 den radius x y u v) :
    9220554*den ≤ 50800*radius := by
  have sep := RollingRows.differences sim
  simp only [ite_true] at sep
  rcases adj with ⟨_,_,_⟩
  unfold permitted near at ok
  rcases sep with h|⟨h,_⟩ <;>
    have := Nat.mul_le_mul_right den h <;>
    simp only [Nat.add_mul,Nat.mul_assoc] at * <;> omega
#print axioms necessaryPosted3

theorem necessaryPosted10
    (sim : RollingRows.run true l a b) (adj : RollingRows.corrected den a b x y)
    (ok : permitted 10 den radius x y u v) :
    627480*den ≤ 50800*radius := by
  have sep := RollingRows.differences sim
  simp only [ite_true] at sep
  rcases adj with ⟨_,_,_⟩
  unfold permitted near at ok
  rcases sep with h|⟨h,_⟩ <;>
    have := Nat.mul_le_mul_right den h <;>
    simp only [Nat.add_mul,Nat.mul_assoc] at * <;> omega
#print axioms necessaryPosted10

-- Scale for the exact arithmetic at the boundary. This value is a
-- common denominator for rational nanoseconds in the proof only.
def close (pct measure scale start t : Nat) :=
  near pct (2500000*t+start) (measure*scale)

def boundary (pct rad start a b c d : Nat) :=
  let scale := 5080000
  let eps := 100*rad
  let low := 1280*scale-eps
  let high := 3553*scale+eps
  let x := 2500000*a+start
  let y := 2500000*b+start
  let z := if pct = 3 ∧ rad = 13158054 then 2600 else 2720
  0 < scale ∧ eps*50800 = rad*scale ∧
  low+eps = 1280*scale ∧ high = 3553*scale+eps ∧
  RollingRows.corrected scale a b x y ∧
  permitted pct scale eps x y low high ∧
  2720*scale ≤ z*scale+eps ∧ z ≤ 2720 ∧
  close pct z scale start c ∧ close pct 6049 scale start d

def both (p : Bool) (pct rad l start : Nat) :=
  ∃ a b c d u v, Across.runs p l 0 a b c d ∧
    AcrossIndividual.runs p l 0 a b u v ∧
    boundary pct rad start a b c d ∧ boundary pct rad start a b u v

set_option maxRecDepth 24000
set_option maxHeartbeats 10000000

theorem sharpHeld :
    both false 3 13158054 882 1875996762 ∧ both false 10 4564980 882 2286311800 := by
  obtain ⟨m,hm,om⟩ := every Across.moreRows (Nat.zero_le 882) (by decide)
  obtain ⟨s,hs,os⟩ := every Across.inputRows (Nat.zero_le 882) (by decide)
  obtain ⟨r,hr,orow⟩ := every AcrossIndividual.inputRows (Nat.zero_le 882) (by decide)
  simp [Across.mult] at om
  simp [Across.delivery] at os
  simp [AcrossIndividual.delivery] at orow
  have mul : RollingRows.run false 882 1262 7228 :=
    .inl ⟨by decide,m,hm,by simp;omega,by simp;omega⟩
  have group : Across.norm 882 0 4476 11404 :=
    .inl ⟨by decide,s,hs,.inl ⟨rfl,by omega,by omega⟩⟩
  have unit : AcrossIndividual.norm 882 0 4477 11557 :=
    .inl ⟨by decide,r,hr,.inl ⟨rfl,by omega,by omega⟩⟩
  constructor <;>
    refine ⟨1262,7228,4476,11404,4477,11557,⟨mul,group⟩,⟨mul,unit⟩,?_⟩ <;>
    unfold boundary close permitted near RollingRows.corrected <;> decide +kernel
#print axioms sharpHeld

theorem sharpPosted :
    both true 3 9220554 878 2267934262 ∧ both true 10 627480 878 2650686800 := by
  obtain ⟨m,hm,om⟩ := every Across.moreRows (Nat.zero_le 878) (by decide)
  obtain ⟨s,hs,os⟩ := every Across.inputRows (Nat.zero_le 878) (by decide)
  obtain ⟨r,hr,orow⟩ := every AcrossIndividual.inputRows (Nat.zero_le 878) (by decide)
  simp [Across.mult] at om
  simp [Across.delivery] at os
  simp [AcrossIndividual.delivery] at orow
  have mul : RollingRows.run true 878 1258 6909 :=
    .inl ⟨by decide,m,hm,by simp;omega,by simp;omega⟩
  have group : Across.norm 878 0 4464 11425 :=
    .inl ⟨by decide,s,hs,.inl ⟨rfl,by omega,by omega⟩⟩
  have unit : AcrossIndividual.norm 878 0 4465 11572 :=
    .inl ⟨by decide,r,hr,.inl ⟨rfl,by omega,by omega⟩⟩
  constructor <;>
    refine ⟨1258,6909,4464,11425,4465,11572,⟨mul,group⟩,⟨mul,unit⟩,?_⟩ <;>
    unfold boundary close permitted near RollingRows.corrected <;> decide +kernel
#print axioms sharpPosted
end Radius

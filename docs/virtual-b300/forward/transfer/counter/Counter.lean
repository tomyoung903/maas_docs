import Bridge
import Censored
/-!
A conditional observation experiment. One unit is 1/1016 ns. An instruction
tick is 500 units at 2032 MHz, an offset unit is 125 and a counter period is
32512. Only the counter difference is revealed on each individual activity.
-/
namespace Grain
open ChoiceStudy SmallGrid
set_option maxHeartbeats 3600000

def W : Int := 32512

structure Query where
  op : Test
  grid : Int
  deriving Repr, DecidableEq

def experiment (x : Index) (n : Nat) : Query :=
  ⟨x.test,shortClock x.profile n⟩

def admissible (a : Pool) (q : Query) :=
  ∃ x ∈ suite a, ∃ n, ticksOK n ∧ q = experiment x n

def forecast (q : Query) (w : World) :=
  125 * (4*q.grid + signal q.op w)

def displays (x k : Int) := W*k < x+W ∧ x < k*W+W

theorem phase {x k : Nat} :
    displays x k ↔ Stamp.recorded 32512 x k := by
  rw [Stamp.possible (by decide : 0 < 32512)]
  unfold displays W
  omega

def countFrom (q : Query) (u : World) (k : Int) := displays (forecast q u) k

def same (r s : Int) := ∃ k, displays r k ∧ displays s k

def commonCode (q : Query) (u v : World) :=
  same (forecast q u) (forecast q v)

def agree (qs : List Query) (u v : World) :=
  ∀ q ∈ qs, commonCode q u v

def separates (qs : List Query) (f g : Law) :=
  ∀ u v : World, good u → good v → u.law = f → v.law = g → ¬ agree qs u v

inductive Group where
 | early | packed | scalar
 deriving Repr, DecidableEq

def group : Law → Group
 | .legacy | .rate => .early
 | .pipe | .merge | .slowpack => .packed
 | .scalarpack => .scalar

def identifies (qs : List Query) :=
  ∀ u v : World, good u → good v → agree qs u v → group u.law = group v.law

/-- Bridge to the actual model executions underlying ModelReading. -/
theorem execution {a : Pool} {x : Index} {p n : Nat} (i : x ∈ suite a)
    (size : ticksOK n) (hp : p ≤ 140) (f : Setting) (o k : Int) :
    countFrom (experiment x n) ⟨f.family,p,o⟩ k ↔
      ∃ v, readsAs x f n p o 0 v ∧ displays (125*(4*(shortClock x.profile n : Int)+v)) k := by
  simp only [countFrom,forecast,experiment,modelReading i size hp,possible,close,
    Int.sub_zero,Int.add_zero]
  constructor
  · intro h
    exact ⟨_,⟨Int.le_refl _,Int.le_refl _⟩,h⟩
  · rintro ⟨v,⟨h,g⟩,t⟩
    rw [Int.le_antisymm h g]
    exact t

theorem floorInterval (a k : Int) :
    displays a k ↔ a / W ≤ k ∧ k ≤ (a+W-1) / W := by
  unfold displays W
  omega

theorem sameIff (a b : Int) :
    same a b ↔ -W-(a%W) < b-a ∧ b-a < W+(-a)%W := by
  simp only [same,floorInterval,W]
  constructor
  · rintro ⟨k,h,g⟩
    omega
  · intro h
    exact ⟨max (a/32512) (b/32512), by omega⟩

theorem overlap (a b : Int) (h : a < b+W ∧ b < a+W) : same a b := by
  rw [sameIff]
  unfold W at *
  omega

theorem swapped {qs : List Query} {u v : World} (h : agree qs u v) : agree qs v u := by
  intro q m
  obtain ⟨k,f,g⟩ := h q m
  exact ⟨k,g,f⟩

theorem single {q : Query} (z : q.op.wave = false) (w : World) (g : good w) :
    forecast q w = 500*(q.op.base w.law+q.grid) + 125*(4*w.lag+w.overhead) := by
  simp only [good] at g
  simp only [forecast,signal,Test.knee,z,Bool.not_false,ite_true]
  omega

#print axioms phase
#print axioms execution
#print axioms sameIff
end Grain

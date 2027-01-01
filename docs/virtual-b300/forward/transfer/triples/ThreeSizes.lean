import Std
/-! Three grids in ratio 1 : 2 : 4. The same affine correction for one
operator is evaluated at all three, with an additional shared term on
the last grid. All time units have a common denominator. -/
namespace ThreeSizes
set_option maxHeartbeats 3100000
set_option maxRecDepth 8192

structure Box where
  lo : Int
  hi : Int
  deriving DecidableEq, Repr

def Ordered (x : Box) := x.lo ≤ x.hi
def Inside (x : Box) (z : Int) := x.lo ≤ z ∧ z ≤ x.hi
def Allows (x : Box) (z : Int) := 6*x.lo ≤ z ∧ z ≤ 6*x.hi

inductive Grid where
  | start | middle | stop
  deriving DecidableEq, Repr

structure Triple where
  x : Box
  y : Box
  z : Box
  deriving DecidableEq, Repr

def Good (s : Triple) := Ordered s.x ∧ Ordered s.y ∧ Ordered s.z

def curve (s : Triple) : Box :=
  ⟨2*s.x.lo - 3*s.y.hi + s.z.lo, 2*s.x.hi - 3*s.y.lo + s.z.hi⟩

def valid (s : Triple) (a b g : Int) : Grid → Prop
  | .start => Allows s.x (a+b)
  | .middle => Allows s.y (a+2*b)
  | .stop => Allows s.z (a+4*b+6*g)

def Complete (s : Triple) (g : Int) :=
  ∃ a b : Int, ∀ j, valid s a b g j

/-- An arbitrary shared addition f at each grid has only one observable
component after allowing an intercept and slope for each operator. -/
theorem absorb (s : Triple) (a b u v w : Int) :
    (Allows s.x (a + b + 6*u) ∧ Allows s.y (a + 2*b + 6*v) ∧
      Allows s.z (a + 4*b + 6*w)) ↔
    (∀ j, valid s (a+12*u-6*v) (b+6*v-6*u) (2*u-3*v+w) j) := by
  constructor
  · rintro ⟨i,j,k⟩ t
    cases t <;> simp only [valid] <;> unfold Allows at * <;> omega
  · intro h
    have i := h .start
    have j := h .middle
    have k := h .stop
    simp only [valid, Allows] at *
    omega

theorem necessary {s : Triple} {g : Int} (z : Complete s g) :
    Inside (curve s) g := by
  obtain ⟨a,b,h⟩ := z
  have i := h .start
  have j := h .middle
  have k := h .stop
  simp only [valid, Allows, Inside, curve] at *
  omega

/-- Divide a desired change in 2x-3y+z among the three intervals.
A factor of six makes both division by two and division by three exact. -/
theorem sufficient {s : Triple} {g : Int} (u : Good s)
    (v : Inside (curve s) g) : Complete s g := by
  simp only [Good, Ordered, Inside, curve] at *
  let d := g - (2*s.x.lo-3*s.y.hi+s.z.lo)
  let i := min d (2*(s.x.hi-s.x.lo))
  let j := min (d-i) (3*(s.y.hi-s.y.lo))
  let x := 6*s.x.lo + 3*i
  let y := 6*s.y.hi - 2*j
  have h1 : 0 ≤ i ∧ i ≤ d ∧ i ≤ 2*(s.x.hi-s.x.lo) := by unfold i d; omega
  have h2 : 0 ≤ j ∧ j ≤ d-i ∧ j ≤ 3*(s.y.hi-s.y.lo) := by unfold j; omega
  have h3 : d-i-j ≤ s.z.hi-s.z.lo := by unfold j i d; omega
  refine ⟨2*x-y,y-x,?_⟩
  intro k
  cases k <;> simp only [valid,Allows,x,y] <;> unfold d at * <;> omega

theorem exactTest {s : Triple} (u : Good s) (g : Int) :
    Complete s g ↔ Inside (curve s) g :=
  ⟨necessary,sufficient u⟩
end ThreeSizes

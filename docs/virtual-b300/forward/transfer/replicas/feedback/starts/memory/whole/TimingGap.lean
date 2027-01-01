import Std
namespace TimingGap
-- d is an arbitrary positive common denominator. Model counts are ticks.
-- Offsets, tolerance and device times have units of 1/72 ns.
def reading (x lo hi d t e : Int) :=
  ∃ m : Int, 30*x ≤ m ∧ m ≤ 40*x ∧
    72*lo*d-e ≤ m+t ∧ m+t ≤ 72*hi*d+e

def fits (x y d t e : Int) :=
  0<d ∧ 0≤t ∧ 0≤e ∧ reading x 29504 29920 d t e ∧ reading y 1888 1920 d t e

theorem criterion (x y d t e : Int) :
    fits x y d t e ↔
    0<d ∧ 0≤t ∧ 0≤e ∧ 0≤x ∧ 0≤y ∧
    2124288*d-e ≤ 40*x+t ∧ 30*x+t ≤ 2154240*d+e ∧
    135936*d-e ≤ 40*y+t ∧ 30*y+t ≤ 138240*d+e := by
  unfold fits reading
  constructor
  · rintro ⟨a,b,c,⟨i,hi⟩,⟨j,hj⟩⟩;omega
  · intro h
    exact ⟨h.1,h.2.1,h.2.2.1,
      ⟨max (30*x) (2124288*d-e-t),by omega⟩,
      ⟨max (30*y) (135936*d-e-t),by omega⟩⟩

-- Eliminate the common nonnegative offset. These four inequalities
-- include the one nonredundant cross-input constraint in each direction.
theorem withoutOffset (x y d e : Int) (hd : 0<d) (p : 0≤e) (u : 0≤x) (v : 0≤y) :
    (∃ t, fits x y d t e) ↔
    30*x ≤ 2154240*d + e ∧ 30*y ≤ 138240*d + e ∧
    1986048*d ≤ 40*x-30*y+2*e ∧ 30*x-40*y ≤ 2018304*d+2*e := by
  constructor
  · rintro ⟨t,h⟩;rw [criterion] at h;omega
  · intro h
    exact ⟨max 0 (max (2124288*d-e-40*x) (135936*d-e-40*y)),
      (criterion ..).mpr (by omega)⟩

theorem lower {x y d t e : Int} (h : fits x y d t e)
    (gelu : x ≤ 39887*d) (swi : 1854*d ≤ y) :
    223094*d ≤ e ∧
    (e=223094*d → x=39887*d ∧ y=1854*d ∧ t=305714*d) := by
  rw [criterion] at h
  omega

theorem witness (d : Int) (p : 0<d) :
    fits (39887*d) (1854*d) d (305714*d) (223094*d) := by
  rw [criterion];omega

theorem inverse {x y d t : Int} (h : fits x y d t (72*32*d)) :
    1981440*d ≤ 40*x-30*y ∧ 49536*d ≤ x ∧
      (1854*d ≤ y → 101853*d ≤ 2*x) := by
  rw [criterion] at h;omega

theorem integral {x y t : Int} (h : fits x y 1 t (72*32)) (p : 1854 ≤ y) :
    11040 ≤ x-39887 := by
  rw [criterion] at h;omega

theorem integerEdge :
    fits (39887+11040) 1854 1 84924 (72*32) ∧
    fits 49536 0 1 140544 (72*32) := by
  rw [criterion,criterion]
  decide

#print axioms withoutOffset
#print axioms lower
#print axioms witness
#print axioms inverse
#print axioms integral
#print axioms integerEdge
end TimingGap

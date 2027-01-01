import Varying
namespace Discriminator
open Lean.Grind Std
variable {R : Type} [Field R] [LE R] [LT R] [LawfulOrderLT R] [IsLinearOrder R]
    [OrderedRing R] [IsCharP R 0]

set_option maxHeartbeats 1200000
attribute [local instance] Semiring.natCast Ring.intCast

omit [IsCharP R 0] in
theorem joinBoxes (a b c d f g : R) (ha : a ≤ b) (hc : c ≤ d) (hf : f ≤ g)
    (h₁ : a+f ≤ d) (h₂ : c ≤ b+g) :
    ∃ x y, (a ≤ x ∧ x ≤ b) ∧ (c ≤ x+y ∧ x+y ≤ d) ∧ (f ≤ y ∧ y ≤ g) := by
  by_cases h : c ≤ a+f
  · exact ⟨a,f,by grind⟩
  by_cases h' : c ≤ a+g
  · exact ⟨a,c-a,by grind⟩
  exact ⟨c-g,g,by grind⟩

def nearbyD (L W E x y z : R) :=
  128422931*L-153326322*W-16004*E ≤ x - 8002*y + 8001*z ∧
  x - 8002*y + 8001*z ≤ 128422931*L+281749253*W+16004*E

theorem nearbyDCheck (L W E x y z : R) (hw : 0 ≤ W) (he : 0 ≤ E) :
    (∃ p, can p ⟨8191,10040,10040⟩ false L W E x ∧
      can p ⟨16192,19161,35211⟩ false L W E y ∧
      can p ⟨16193,35213,35213⟩ false L W E z) ↔ nearbyD L W E x y z := by
  simp only [
    interval _ ⟨8191,10040,10040⟩ false L W E x hw he (by decide),
    interval _ ⟨16192,19161,35211⟩ false L W E y hw he (by decide),
    interval _ ⟨16193,35213,35213⟩ false L W E z hw he (by decide),
    useTick,Affine.atN,fits,Bool.false_eq_true,ite_false,Semiring.natCast_eq_ofNat,nearbyD]
  constructor
  · rintro ⟨p,h⟩
    grind
  · intro h
    obtain ⟨u,v,h₁,h₂,h₃⟩ := joinBoxes
      (1*(x-(L+W)*10040-E)) (1*(x-L*10040+E))
      (8002*(y-(L+W)*19161-E)) (8002*(y-L*19161+E))
      (8001*(z-(L+W)*35213-E)) (8001*(z-L*35213+E))
      (by grind) (by grind) (by grind) (by grind) (by grind)
    let m := (v/8001 - u/1) / 8002
    refine ⟨⟨u/1-m*8191,m⟩,?_⟩
    dsimp [m]
    grind

#print axioms nearbyDCheck

def nearbyCopies (L W E x y z : R) :=
  -9169*L-281758422*W-16004*E ≤ x - 8002*y + 8001*z ∧
  x - 8002*y + 8001*z ≤ -9169*L+281749253*W+16004*E

theorem nearbyCopiesCheck (L W E x y z : R) (hw : 0 ≤ W) (he : 0 ≤ E) :
    (∃ p, can p ⟨8191,10040,10040⟩ true L W E x ∧
      can p ⟨16192,19161,35211⟩ true L W E y ∧
      can p ⟨16193,35213,35213⟩ true L W E z) ↔ nearbyCopies L W E x y z := by
  simp only [
    interval _ ⟨8191,10040,10040⟩ true L W E x hw he (by decide),
    interval _ ⟨16192,19161,35211⟩ true L W E y hw he (by decide),
    interval _ ⟨16193,35213,35213⟩ true L W E z hw he (by decide),
    useTick,Affine.atN,fits,ite_true,Semiring.natCast_eq_ofNat,nearbyCopies]
  constructor
  · rintro ⟨p,h⟩
    grind
  · intro h
    obtain ⟨u,v,h₁,h₂,h₃⟩ := joinBoxes
      (1*(x-(L+W)*10040-E)) (1*(x-L*10040+E))
      (8002*(y-(L+W)*35211-E)) (8002*(y-L*35211+E))
      (8001*(z-(L+W)*35213-E)) (8001*(z-L*35213+E))
      (by grind) (by grind) (by grind) (by grind) (by grind)
    let m := (v/8001 - u/1) / 8002
    refine ⟨⟨u/1-m*8191,m⟩,?_⟩
    dsimp [m]
    grind

#print axioms nearbyCopiesCheck

def distantD (L W E x y z : R) :=
  1684557*L-160873083*W-32382*E ≤ -8001*x + 16191*y - 8190*z ∧
  -8001*x + 16191*y - 8190*z ≤ 1684557*L+162557640*W+32382*E

theorem distantDCheck (L W E x y z : R) (hw : 0 ≤ W) (he : 0 ≤ E) :
    (∃ p, can p ⟨1,493,493⟩ false L W E x ∧
      can p ⟨8191,10040,10040⟩ false L W E y ∧
      can p ⟨16192,19161,35211⟩ false L W E z) ↔ distantD L W E x y z := by
  simp only [
    interval _ ⟨1,493,493⟩ false L W E x hw he (by decide),
    interval _ ⟨8191,10040,10040⟩ false L W E y hw he (by decide),
    interval _ ⟨16192,19161,35211⟩ false L W E z hw he (by decide),
    useTick,Affine.atN,fits,Bool.false_eq_true,ite_false,Semiring.natCast_eq_ofNat,distantD]
  constructor
  · rintro ⟨p,h⟩
    grind
  · intro h
    obtain ⟨u,v,h₁,h₂,h₃⟩ := joinBoxes
      (8001*(x-(L+W)*493-E)) (8001*(x-L*493+E))
      (16191*(y-(L+W)*10040-E)) (16191*(y-L*10040+E))
      (8190*(z-(L+W)*19161-E)) (8190*(z-L*19161+E))
      (by grind) (by grind) (by grind) (by grind) (by grind)
    let m := (v/8190 - u/8001) / 16191
    refine ⟨⟨u/8001-m*1,m⟩,?_⟩
    dsimp [m]
    grind

#print axioms distantDCheck

def distantCopies (L W E x y z : R) :=
  -129764943*L-292322583*W-32382*E ≤ -8001*x + 16191*y - 8190*z ∧
  -8001*x + 16191*y - 8190*z ≤ -129764943*L+162557640*W+32382*E

theorem distantCopiesCheck (L W E x y z : R) (hw : 0 ≤ W) (he : 0 ≤ E) :
    (∃ p, can p ⟨1,493,493⟩ true L W E x ∧
      can p ⟨8191,10040,10040⟩ true L W E y ∧
      can p ⟨16192,19161,35211⟩ true L W E z) ↔ distantCopies L W E x y z := by
  simp only [
    interval _ ⟨1,493,493⟩ true L W E x hw he (by decide),
    interval _ ⟨8191,10040,10040⟩ true L W E y hw he (by decide),
    interval _ ⟨16192,19161,35211⟩ true L W E z hw he (by decide),
    useTick,Affine.atN,fits,ite_true,Semiring.natCast_eq_ofNat,distantCopies]
  constructor
  · rintro ⟨p,h⟩
    grind
  · intro h
    obtain ⟨u,v,h₁,h₂,h₃⟩ := joinBoxes
      (8001*(x-(L+W)*493-E)) (8001*(x-L*493+E))
      (16191*(y-(L+W)*10040-E)) (16191*(y-L*10040+E))
      (8190*(z-(L+W)*35211-E)) (8190*(z-L*35211+E))
      (by grind) (by grind) (by grind) (by grind) (by grind)
    let m := (v/8190 - u/8001) / 16191
    refine ⟨⟨u/8001-m*1,m⟩,?_⟩
    dsimp [m]
    grind

#print axioms distantCopiesCheck
end Discriminator

import Varying
namespace Discriminator
open Lean.Grind Std
variable {R : Type} [Field R] [LE R] [LT R] [LawfulOrderLT R] [IsLinearOrder R]
    [OrderedRing R] [IsCharP R 0]

set_option maxHeartbeats 1200000
attribute [local instance] Semiring.natCast Ring.intCast

def combined (L W E a b c : R) : Prop :=
  0 ≤ a ∧ 0 ≤ b ∧ 0 ≤ c ∧ 2*a + 556957379*b + 35936747*c = L ∧
  128432100*b + 14605500*c ≤ W ∧ 8025*a + 489050738550*b ≤ E

def nearby (L W E : R) : Prop := 128432100*L - 435075575*W ≤ 32008*E
def distant (L W E : R) : Prop := 131449500*L - 323430723*W ≤ 64764*E

theorem rays (L W E : R) (hl : 0 < L) (hw : 0 ≤ W) (he : 0 ≤ E)
    (h : nearby L W E) (k : distant L W E) : ∃ a b c : R, combined L W E a b c := by
  unfold combined
  unfold nearby at h
  unfold distant at k
  by_cases h₁ : 556957379*W ≤ 128432100*L
  · let b := W/128432100
    refine ⟨(L-556957379*b)/2,b,0,?_⟩
    dsimp [b]
    grind
  by_cases h₂ : 35936747*W ≤ 14605500*L
  · refine ⟨0,(14605500*L-35936747*W)/3519209114605800,(556957379*W-128432100*L)/3519209114605800,?_⟩
    grind
  exact ⟨0,0,L/35936747,by grind⟩

omit [IsCharP R 0] in
theorem mix (L W E a b c x y z d f : R) (h : combined L W E a b c)
    (hd : 0 ≤ d) (hf : 0 ≤ f)
    (h₀ : margin 2 0 8025 x d f)
    (h₁ : margin 556957379 128432100 489050738550 y d f)
    (h₂ : margin 35936747 14605500 0 z d f) :
    margin L W E (a*x+b*y+c*z) d f := by
  obtain ⟨ha,hb,hc,rfl,hw,he⟩ := h
  have h₃ := OrderedRing.mul_le_mul_of_nonneg_left h₀.1 ha
  have h₄ := OrderedRing.mul_le_mul_of_nonneg_left h₀.2 ha
  have h₅ := OrderedRing.mul_le_mul_of_nonneg_left h₁.1 hb
  have h₆ := OrderedRing.mul_le_mul_of_nonneg_left h₁.2 hb
  have h₇ := OrderedRing.mul_le_mul_of_nonneg_left h₂.1 hc
  have h₈ := OrderedRing.mul_le_mul_of_nonneg_left h₂.2 hc
  have h₉ := OrderedRing.mul_le_mul_of_nonneg_left hw hd
  have ht := OrderedRing.mul_le_mul_of_nonneg_left hw hf
  unfold margin
  grind

def ipass (p : Affine Int) (L W E : Int) (r : Row) : Bool :=
  let m := p.base+p.slope*r.n
  let k := ((r.c:Int)-r.d)*L
  decide (k-r.d*W-2*E ≤ m ∧ m ≤ k+r.c*W+2*E)

def lifted (p : Affine Int) : Affine R := ⟨p.base,p.slope⟩

omit [IsCharP R 0] in
theorem liftLE (x y : Int) (h : x ≤ y) : (x:R) ≤ (y:R) := by
  have hh := OrderedRing.nonneg_intCast_of_nonneg (R:=R) (y-x) (by omega)
  rw [Ring.intCast_sub] at hh
  grind

omit [IsCharP R 0] in
theorem promote (p : Affine Int) (L W E : Int) (r : Row) (h : ipass p L W E r) :
    margin (L:R) W E ((lifted p).atN r) r.d r.c := by
  simp only [ipass,decide_eq_true_eq] at h
  have a := liftLE (R:=R) _ _ h.1
  have b := liftLE (R:=R) _ _ h.2
  simp only [Ring.intCast_sub,Ring.intCast_add,Ring.intCast_mul,Ring.intCast_natCast] at a b
  unfold margin
  dsimp [lifted,Affine.atN]
  grind

structure Record where
  x : Affine Int
  y : Affine Int
  z : Affine Int

def validate (g : Group) (p : Record) : Bool :=
  g.rows.all fun r =>
    ipass p.x 2 0 8025 r &&
    ipass p.y 556957379 128432100 489050738550 r &&
    ipass p.z 35936747 14605500 0 r

theorem conclude (g : Group) (hg : valid g = true) (p : Record) (hv : validate g p = true)
    (L W E : R) (hl : 0 < L) (hw : 0 ≤ W) (he : 0 ≤ E) (h : nearby L W E) (k : distant L W E) :
    ∃ u v : Affine R, nonneg u ∧ nonneg v ∧
      ∀ r ∈ g.rows, ∃ t : R, 0 < t ∧ can u r false L W E t ∧ can v r true L W E t := by
  obtain ⟨a,b,c,hx⟩ := rays L W E hl hw he h k
  let x : Affine R := lifted p.x
  let y : Affine R := lifted p.y
  let z : Affine R := lifted p.z
  let m : Affine R := ⟨a*x.base+b*y.base+c*z.base,a*x.slope+b*y.slope+c*z.slope⟩
  apply commonGroup g hg L W E hl hw he m
  intro r hr
  simp only [validate,List.all_eq_true,Bool.and_eq_true] at hv
  obtain ⟨⟨j,l⟩,w⟩ := hv r hr
  have hu := promote (R:=R) _ _ _ _ _ j
  have ha := promote (R:=R) _ _ _ _ _ l
  have hb := promote (R:=R) _ _ _ _ _ w
  have hm : m.atN r = a*x.atN r + b*y.atN r + c*z.atN r := by
    dsimp [m,Affine.atN]
    grind
  rw [hm]
  apply mix _ _ _ _ _ _ _ _ _ _ _ hx OrderedRing.natCast_nonneg OrderedRing.natCast_nonneg
  · rw [Ring.intCast_ofNat 2,Ring.intCast_ofNat 0,Ring.intCast_ofNat 8025] at hu
    exact hu
  · rw [Ring.intCast_ofNat 556957379,Ring.intCast_ofNat 128432100,Ring.intCast_ofNat 489050738550] at ha
    exact ha
  · rw [Ring.intCast_ofNat 35936747,Ring.intCast_ofNat 14605500,Ring.intCast_ofNat 0] at hb
    exact hb

#print axioms rays
#print axioms mix
#print axioms conclude
end Discriminator

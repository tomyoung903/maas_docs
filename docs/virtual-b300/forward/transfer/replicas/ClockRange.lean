import Regions
import Lines
namespace Discriminator
open Lean.Grind Std
variable {R : Type} [Field R] [LE R] [LT R] [LawfulOrderLT R] [IsLinearOrder R]
    [OrderedRing R] [IsCharP R 0]

set_option maxHeartbeats 1200000
attribute [local instance] Semiring.natCast Ring.intCast

def common (gs : List Group) (L W E : R) : Prop :=
  ∀ g ∈ gs, ∃ a b : Affine R,
    ∀ r ∈ g.rows, ∃ t : R, 0 < t ∧ can a r false L W E t ∧ can b r true L W E t

def tightFour : List Row := [⟨1,493,493⟩,⟨8191,10040,10040⟩,
  ⟨16192,19161,35211⟩,⟨16193,35213,35213⟩]

def trio (far : Bool) : Group := ⟨16050, if far then tightFour.take 3 else tightFour.drop 1⟩

theorem chosen : g0 ∈ groups ∧ tightFour.all (fun r => decide (r ∈ g0.rows)) = true := by
  decide +kernel

omit [LawfulOrderLT R] [IsLinearOrder R] [OrderedRing R] [IsCharP R 0] in
theorem restricted (L W E : R) (h : common groups L W E) (b : Bool) :
    common [trio b] L W E := by
  obtain ⟨a,c,k⟩ := h _ chosen.1
  intro f hf
  simp only [List.mem_singleton] at hf
  subst f
  refine ⟨a,c,fun r hr => k r ?_⟩
  have h₀ : r ∈ tightFour := by
    cases b
    · exact List.mem_of_mem_drop hr
    · exact List.mem_of_mem_take hr
  exact of_decide_eq_true (List.all_eq_true.mp chosen.2 r h₀)

theorem obstruction (L W E : R) (hw : 0 ≤ W) (he : 0 ≤ E) (far : Bool)
    (h : common [trio far] L W E) :
    if far then distant L W E else nearby L W E := by
  obtain ⟨a,b,h⟩ := h _ (List.mem_singleton_self _)
  cases far
  · obtain ⟨x,_,hx,gx⟩ := h ⟨8191,10040,10040⟩ (by decide)
    obtain ⟨y,_,hy,gy⟩ := h ⟨16192,19161,35211⟩ (by decide)
    obtain ⟨z,_,hz,gz⟩ := h ⟨16193,35213,35213⟩ (by decide)
    have h₁ := (nearbyDCheck L W E x y z hw he).mp ⟨a,hx,hy,hz⟩
    have h₂ := (nearbyCopiesCheck L W E x y z hw he).mp ⟨b,gx,gy,gz⟩
    change nearby L W E
    unfold nearbyD at h₁
    unfold nearbyCopies at h₂
    unfold nearby
    grind
  · obtain ⟨x,_,hx,gx⟩ := h ⟨1,493,493⟩ (by decide)
    obtain ⟨y,_,hy,gy⟩ := h ⟨8191,10040,10040⟩ (by decide)
    obtain ⟨z,_,hz,gz⟩ := h ⟨16192,19161,35211⟩ (by decide)
    have h₁ := (distantDCheck L W E x y z hw he).mp ⟨a,hx,hy,hz⟩
    have h₂ := (distantCopiesCheck L W E x y z hw he).mp ⟨b,gx,gy,gz⟩
    change distant L W E
    unfold distantD at h₁
    unfold distantCopies at h₂
    unfold distant
    grind

theorem completeRange (L W E : R) (hl : 0 < L) (hw : 0 ≤ W) (he : 0 ≤ E) :
    common groups L W E ↔ nearby L W E ∧ distant L W E := by
  constructor
  · intro h
    exact ⟨obstruction L W E hw he false (restricted L W E h false),
      obstruction L W E hw he true (restricted L W E h true)⟩
  · rintro ⟨u,v⟩ g hg
    obtain ⟨p,hp⟩ := hasSupport g hg
    obtain ⟨a,b,_,_,h⟩ := conclude g (allValid g hg) p hp L W E hl hw he u v
    exact ⟨a,b,h⟩

-- The clock interval alone suffices to select the three observations.
theorem selectTriple (L W E : R) (hl : 0 < L) (hw : 0 ≤ W) (he : 0 ≤ E) (far : Bool)
    (hf : if far then 128432100*L ≤ 556957379*W else 556957379*W ≤ 128432100*L) :
    common groups L W E ↔ common [trio far] L W E := by
  refine ⟨fun h => restricted L W E h far,fun h => (completeRange L W E hl hw he).mpr ?_⟩
  have ho := obstruction L W E hw he far h
  cases far <;> simp only [nearby,distant,Bool.false_eq_true,ite_false,ite_true] at hf ho ⊢ <;> grind

theorem impossibleWithoutNoise (L W : R) (hl : 0 < L) (hw : 0 ≤ W) :
    common groups L W 0 ↔ 2086500*L ≤ 5133821*W := by
  rw [completeRange L W 0 hl hw (by grind)]
  unfold nearby distant
  grind

theorem constant (L E : R) (hl : 0 < L) (he : 0 ≤ E) :
    common groups L 0 E ↔ 16050*L ≤ 4*E := by
  rw [completeRange L 0 E hl (by grind) he]
  unfold nearby distant
  grind

#print axioms chosen
#print axioms completeRange
#print axioms selectTriple
#print axioms impossibleWithoutNoise
#print axioms constant
end Discriminator

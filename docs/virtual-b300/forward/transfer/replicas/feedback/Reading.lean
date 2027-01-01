import Adapt
namespace TransferTrial
open Discriminator Lean.Grind Std
variable {R : Type} [Field R] [LE R] [LT R] [LawfulOrderLT R] [IsLinearOrder R]
    [OrderedRing R] [IsCharP R 0]

set_option maxHeartbeats 2200000
attribute [local instance] Semiring.natCast Ring.intCast

-- For one fixed layout with positive measured observations, the
-- calculator intersects all admissible intervals of additive overhead.
def accepts (xs : List Row) (time : Row → R) (b : Bool) (L W E : R) :=
  ∃ a : R, 0 ≤ a ∧ ∀ x ∈ xs, can ⟨a,0⟩ x b L W E (time x)

def lo (time : Row → R) (b : Bool) (L W E : R) (x : Row) :=
  time x - E - (L+W)*(useTick x b:R)
def hi (time : Row → R) (b : Bool) (L E : R) (x : Row) :=
  time x + E - L*(useTick x b:R)

theorem between (time : Row → R) (b : Bool) (L W E a : R) (x : Row)
    (hw : 0 ≤ W) (he : 0 ≤ E) (valid : 0 < useTick x b) :
    can ⟨a,0⟩ x b L W E (time x) ↔ lo time b L W E x ≤ a ∧ a ≤ hi time b L E x := by
  rw [interval _ _ _ _ _ _ _ hw he valid]
  unfold lo hi fits Affine.atN
  grind

theorem calculator (xs : List Row) (time : Row → R) (b : Bool) (L W E : R)
    (hw : 0 ≤ W) (he : 0 ≤ E) (valid : ∀ x ∈ xs, 0 < useTick x b) :
    accepts xs time b L W E ↔
      ∀ i ∈ xs, 0 ≤ hi time b L E i ∧ ∀ j ∈ xs, lo time b L W E j ≤ hi time b L E i := by
  constructor
  · rintro ⟨a,ha,h⟩ i si
    have f := (between time b L W E a i hw he (valid i si)).mp (h _ si)
    refine ⟨by grind,fun j sj => ?_⟩
    have g := (between time b L W E a j hw he (valid j sj)).mp (h _ sj)
    grind
  · intro q
    by_cases e : xs = []
    · subst xs; exact ⟨0,by grind,by simp⟩
    obtain ⟨m,sm,h⟩ := largest xs e (lo time b L W E)
    by_cases y : 0 ≤ lo time b L W E m
    · refine ⟨_,y,fun x sx => (between _ _ _ _ _ _ _ hw he (valid _ sx)).mpr ?_⟩
      exact ⟨h x sx,(q _ sx).2 _ sm⟩
    · refine ⟨0,by grind,fun x sx => (between _ _ _ _ _ _ _ hw he (valid _ sx)).mpr ?_⟩
      exact ⟨by have := h x sx;grind,(q _ sx).1⟩

#print axioms calculator
end TransferTrial

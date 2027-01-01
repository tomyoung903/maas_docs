import Frontier

/-! Independent falsifiers for stronger interpretations. Passing the order
test permits a different monotone transformation in each group. It does not
imply a common transformation across grid sizes or a fixed tick duration. -/
namespace RankStudy
open Stamp
set_option maxHeartbeats 2600000
set_option maxRecDepth 36000

theorem listed {a : Sample} (h : hasSample panel a = true) : a ∈ panel :=
  (hasIff _ _).mp h

theorem phase {a : Sample} (ha : a ∈ panel) {w x : Nat} (p : 0<w)
    (m : RealMedian w (history a) x) : recorded w x a.k :=
  (attainable p (decoded (List.all_eq_true.mp verifiedPanel a ha)).2.2.2.2).mp m

def board (a : Sample) := a.address / 560

/-- For B, the two grids 37 and 147 assign exactly 646 ticks to two
different instruction paths. The counter medians differ by two. -/
theorem collision (d : Delays) :
    trial737 ∈ panel ∧ trial896 ∈ panel ∧
    board trial737 = board trial896 ∧ trial737.k = trial896.k+2 ∧
    estimate d trial737 = 646 ∧ estimate d trial896 = 646 := by
  refine ⟨listed (by decide +kernel),listed (by decide +kernel),rfl,rfl,?_,?_⟩
  · change time d (flat 564) + 82 = 646
    rw [flatTime]
  · change time d (flat 621) + 25 = 646
    rw [flatTime]

theorem noCommonCurve (d : Delays) :
    ¬ Explains panel board history (estimate d) := by
  have m := fun a ha => (decoded (List.all_eq_true.mp verifiedPanel a ha)).2.2.2.2
  rw [equivalence m]
  intro h
  obtain ⟨a,b,z,i,j,k⟩ := collision d
  have := h _ a _ b z (Nat.le_of_eq i.symm)
  omega

/-- In B, even allowing a separate extra integer cost for each grid,
a common monotone curve for the board would require at least 12 more
ticks for 147 (or 148) blocks than for 37. -/
theorem additional (d : Delays) (p : Nat → Nat)
    (h : Explains panel board history (fun a => estimate d a + p (group a))) :
    p (256+37) + 12 ≤ p (256+147) ∧ p (256+37) + 12 ≤ p (256+148) := by
  have m := fun a ha => (decoded (List.all_eq_true.mp verifiedPanel a ha)).2.2.2.2
  rw [equivalence m] at h
  have a : trial736 ∈ panel := listed (by decide +kernel)
  have b : trial881 ∈ panel := listed (by decide +kernel)
  have c : trial882 ∈ panel := listed (by decide +kernel)
  have x := h _ b _ a rfl (by decide)
  have y := h _ c _ a rfl (by decide)
  change time d (flat 564)+25+p (256+37) < time d (flat 494)+84+p (256+147) at x
  change time d (flat 564)+25+p (256+37) < time d (flat 494)+84+p (256+148) at y
  simp only [flatTime] at x y
  omega

/-- Durations, tick length q, counter period w and residual range u
are in any common integer units. For each board and grid we allow a
free signed common offset. A range of zero means the offset is exact.
Positive u permits path-dependent variation in the residual. -/
def FitsTimes (d : Delays) (b w q u : Nat) :=
  ∃ x : Sample → Nat, (∀ a ∈ panel, board a = b → RealMedian w (history a) (x a)) ∧
    ∀ a ∈ panel, ∀ c ∈ panel, board a = b → board c = b → group a = group c →
      x a + estimate d c * q ≤ x c + estimate d a * q + u

theorem boundA {d : Delays} {w q u : Nat} (p : 0 < w) (h : FitsTimes d 0 w q u) :
    4*w < 239*q + u := by
  have i : trial352 ∈ panel := listed (by decide +kernel)
  have j : trial288 ∈ panel := listed (by decide +kernel)
  obtain ⟨x,m,s⟩ := h
  have a : recorded w (x trial352) 43 := phase i p (m _ i rfl)
  have b : recorded w (x trial288) 37 := phase j p (m _ j rfl)
  have v := spread p b a
  have t := s _ i _ j rfl rfl rfl
  change x trial352 + (time d (flat 391)+25)*q ≤
    x trial288 + (time d (flat 630)+25)*q + u at t
  simp only [flatTime,Nat.reduceAdd] at t
  omega

theorem boundB {d : Delays} {w q u : Nat} (p : 0 < w) (h : FitsTimes d 1 w q u) :
    2*w < 116*q + u := by
  have i : trial882 ∈ panel := listed (by decide +kernel)
  have j : trial1010 ∈ panel := listed (by decide +kernel)
  obtain ⟨x,m,s⟩ := h
  have a : recorded w (x trial882) 41 := phase i p (m _ i rfl)
  have b : recorded w (x trial1010) 37 := phase j p (m _ j rfl)
  have v := spread p b a
  have t := s _ i _ j rfl rfl rfl
  change x trial882 + (time d (flat 379)+83)*q ≤
    x trial1010 + (time d (flat 494)+84)*q + u at t
  simp only [flatTime,Nat.reduceAdd] at t
  omega

/-- At 2032 MHz, in units of 1/(1016*m) ns. The optional integer m
lets the hypothesis express durations of arbitrary rational precision. -/
theorem nominalGap (d : Delays) (m u : Nat) (pos : 0<m) :
    (FitsTimes d 0 (32512*m) (500*m) u → 10548*m < u) ∧
    (FitsTimes d 1 (32512*m) (500*m) u → 7024*m < u) := by
  constructor
  · intro h
    have := boundA (by omega) h
    omega
  · intro h
    have := boundB (by omega) h
    omega

#print axioms noCommonCurve
#print axioms additional
#print axioms nominalGap
end RankStudy

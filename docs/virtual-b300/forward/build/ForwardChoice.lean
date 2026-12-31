import Std

/-!
Six fixed predictions in integral nanoseconds. A possible reading t is a
positive integer. The admissible error is 3% of t plus e nanoseconds.
The experiment makes no assumption that the six rules exhaust physics.
-/
namespace ForwardChoice
abbrev Law := Fin 6

structure Row where
  d : Nat
  w : Nat
  ds : Nat
  s : Nat
  dc : Nat
  df : Nat
  deriving DecidableEq, Repr

def value (p : Row) (i : Law) : Nat :=
  [p.d,p.w,p.ds,p.s,p.dc,p.df][i.val]'(by simp)

def lo (e a : Nat) := max 1 ((100*a+102 - 100*e)/103)
def hi (e a : Nat) := (100*a+100*e)/97
abbrev fits (e t a : Nat) := lo e a ≤ t ∧ t ≤ hi e a
abbrev both (e a b : Nat) :=
  max (lo e a) (lo e b) ≤ min (hi e a) (hi e b)
abbrev joint (e a b c : Nat) :=
  max (lo e a) (max (lo e b) (lo e c)) ≤ min (hi e a) (min (hi e b) (hi e c))
abbrev stuck (e a b c : Nat) :=
  both e a b ∨ both e a c ∨ both e b c

theorem interpretation (e t a : Nat) :
    fits e t a ↔ 0 < t ∧ 100*a ≤ 103*t+100*e ∧ 97*t ≤ 100*a+100*e := by
  unfold fits lo hi; omega

theorem relax {e f t a : Nat} (h : e ≤ f) (p : fits e t a) : fits f t a := by
  rw [interpretation] at *
  omega

theorem meet (e a b : Nat) : both e a b ↔ ∃ t, fits e t a ∧ fits e t b := by
  constructor
  · intro h
    exact ⟨max (lo e a) (lo e b),by unfold fits;unfold both at h;omega⟩
  · rintro ⟨t,ha,hb⟩
    unfold fits at *
    unfold both;omega

theorem together {e a b c : Nat} (h : joint e a b c) :
    ∃ t, fits e t a ∧ fits e t b ∧ fits e t c := by
  refine ⟨max (lo e a) (max (lo e b) (lo e c)), ?_⟩
  unfold joint at h
  unfold fits
  omega

abbrev admits (e : Nat) (p : Row) (i : Law) (t : Nat) := fits e t (value p i)
abbrev gap (e : Nat) (p : Row) (i j : Law) := both e (value p i) (value p j)
abbrev shared (e : Nat) (p : Row) (i j : Law) (t : Nat) :=
  admits e p i t ∧ admits e p j t

theorem gap_of {e t : Nat} {p : Row} {i j : Law} (h : shared e p i j t) :
    gap e p i j := (meet _ _ _).mpr ⟨t,h⟩

theorem share_wider {e f t : Nat} {p : Row} {i j : Law} (a : e ≤ f)
    (h : shared e p i j t) : shared f p i j t := ⟨relax a h.1,relax a h.2⟩

/-- A single set of answers can be consistent with two laws. -/
def ambiguous (e : Nat) (tests : List Row) :=
  ∃ i j : Law, i ≠ j ∧ ∀ p ∈ tests, ∃ t, shared e p i j t

theorem fixed {e : Nat} {tests : List Row} :
    ambiguous e tests ↔ ∃ i j : Law, i ≠ j ∧ ∀ p ∈ tests, gap e p i j := by
  simp only [ambiguous,shared,admits,gap,meet]

theorem wider {e f : Nat} {tests : List Row} (a : e ≤ f) (h : ambiguous e tests) :
    ambiguous f tests := by
  obtain ⟨i,j,ne,p⟩ := h
  refine ⟨i,j,ne,?_⟩
  intro x hx
  obtain ⟨t,h⟩ := p x hx
  exact ⟨t,share_wider a h⟩

def failTwo (e : Nat) (start : Row) (second : Nat → Row) :=
  ∃ (i j : Law) (t u : Nat), i ≠ j ∧ shared e start i j t ∧ shared e (second t) i j u

def failThree (e : Nat) (start : Row) (second : Nat → Row) (third : Nat → Nat → Row) :=
  ∃ (i j : Law) (t u v : Nat), i ≠ j ∧ shared e start i j t ∧
    shared e (second t) i j u ∧ shared e (third t u) i j v

theorem widerTwo {e f : Nat} {p : Row} {q : Nat → Row} (a : e ≤ f) (h : failTwo e p q) :
    failTwo f p q := by
  obtain ⟨i,j,t,u,ne,b,c⟩ := h
  exact ⟨i,j,t,u,ne,share_wider a b,share_wider a c⟩

theorem widerThree {e f : Nat} {p : Row} {q : Nat → Row} {r : Nat → Nat → Row}
    (a : e ≤ f) (h : failThree e p q r) : failThree f p q r := by
  obtain ⟨i,j,t,u,v,ne,b,c,d⟩ := h
  exact ⟨i,j,t,u,v,ne,share_wider a b,share_wider a c,share_wider a d⟩

theorem tripleBlock {p : Row} {q : Nat → Row} {e : Nat}
    (i j k : Law) (ij : i ≠ j) (ik : i ≠ k) (jk : j ≠ k)
    (a : joint e (value p i) (value p j) (value p k))
    (b : ∀ t, stuck e (value (q t) i) (value (q t) j) (value (q t) k)) :
    failTwo e p q := by
  obtain ⟨t,c,d,f⟩ := together a
  rcases b t with h|h|h
  · obtain ⟨u,g⟩ := (meet _ _ _).mp h
    exact ⟨i,j,t,u,ij,⟨c,d⟩,g⟩
  · obtain ⟨u,g⟩ := (meet _ _ _).mp h
    exact ⟨i,k,t,u,ik,⟨c,f⟩,g⟩
  · obtain ⟨u,g⟩ := (meet _ _ _).mp h
    exact ⟨j,k,t,u,jk,⟨d,f⟩,g⟩

#print axioms interpretation
#print axioms fixed
#print axioms tripleBlock
end ForwardChoice

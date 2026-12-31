import ForwardChoice
namespace ForwardChoice
/-! Check these predicates one row at a time. They suffice to rule
out whole classes of fixed or adaptive strategies without a numerical search. -/

def onlyStart : Row := ⟨1778,2282,2564,2817,2571,1778⟩

abbrev single (p : Row) := both 0 p.d p.df ∨ both 0 p.d p.dc

abbrev anchors (a b c d f g : Prop) :=
   (a ∨ (b ∧ c ∧ d ∧ f ∧ g)) ∧ (b ∨ c ∨ d ∨ f ∨ g)
abbrev fixed2 (p : Row) := anchors (both 1 p.d p.df) (both 1 p.d p.w)
  (both 1 p.d p.s) (both 1 p.w p.dc) (both 1 p.ds p.dc) (both 1 p.s p.dc)

abbrev cover (a b c d f : Prop) :=
   (a ∨ b) ∧ (c ∨ d ∨ f) ∧ ((a ∧ b) ∨ (c ∧ d ∧ f))
abbrev fixed3 (p : Row) := cover (both 55 p.d p.df) (both 55 p.ds p.s)
  (both 55 p.w p.s) (both 55 p.w p.dc) (both 55 p.s p.dc)

abbrev traps (e : Nat) (p : Row) :=
   joint e p.d p.w p.df ∨ joint e p.d p.ds p.df ∨ joint e p.ds p.s p.dc
abbrev blocks (e : Nat) (p : Row) :=
   stuck e p.d p.w p.df ∧ stuck e p.d p.ds p.df ∧ stuck e p.ds p.s p.dc

abbrev certificate (p : Row) := single p ∧ fixed2 p ∧ fixed3 p ∧
   (p = onlyStart ∨ traps 46 p) ∧ blocks 46 p ∧ traps 47 p ∧ blocks 47 p ∧ both 67 p.ds p.s
def verify (p : Row) := decide (certificate p)

theorem conflict2 {a b c d f g A B C D F G : Prop}
    (x : anchors a b c d f g) (y : anchors A B C D F G) :
    (a ∧ A) ∨ (b ∧ B) ∨ (c ∧ C) ∨ (d ∧ D) ∨ (f ∧ F) ∨ (g ∧ G) := by
  unfold anchors at *
  grind

theorem conflict3 {a b c d f A B C D F u v w x y : Prop}
    (p : cover a b c d f) (q : cover A B C D F) (r : cover u v w x y) :
    (a ∧ A ∧ u) ∨ (b ∧ B ∧ v) ∨ (c ∧ C ∧ w) ∨ (d ∧ D ∧ x) ∨ (f ∧ F ∧ y) := by
  unfold cover at *
  grind

theorem pair (p q : Row) (i j : Law) (ne : i ≠ j)
    (a : gap 1 p i j ∧ gap 1 q i j) : ambiguous 1 [p,q] := by
  apply fixed.mpr
  refine ⟨i,j,ne,?_⟩
  simpa using a

theorem trio (p q r : Row) (i j : Law) (ne : i ≠ j)
    (a : gap 55 p i j ∧ gap 55 q i j ∧ gap 55 r i j) : ambiguous 55 [p,q,r] := by
  apply fixed.mpr
  refine ⟨i,j,ne,?_⟩
  simpa using a

theorem failOne (p : Row) (h : certificate p) : ambiguous 0 [p] := by
  apply fixed.mpr
  rcases h.1 with a|a
  · refine ⟨0,5,by decide,?_⟩
    simp only [List.forall_mem_singleton]
    exact a
  · refine ⟨0,4,by decide,?_⟩
    simp only [List.forall_mem_singleton]
    exact a

theorem failPair (p q : Row) (h : certificate p) (g : certificate q) : ambiguous 1 [p,q] := by
  rcases conflict2 h.2.1 g.2.1 with a|a|a|a|a|a
  · exact pair p q 0 5 (by decide) a
  · exact pair p q 0 1 (by decide) a
  · exact pair p q 0 3 (by decide) a
  · exact pair p q 1 4 (by decide) a
  · exact pair p q 2 4 (by decide) a
  · exact pair p q 3 4 (by decide) a

theorem failTrio (p q r : Row) (h : certificate p) (g : certificate q) (k : certificate r) :
    ambiguous 55 [p,q,r] := by
  rcases conflict3 h.2.2.1 g.2.2.1 k.2.2.1 with a|a|a|a|a
  · exact trio p q r 0 5 (by decide) a
  · exact trio p q r 2 3 (by decide) a
  · exact trio p q r 1 3 (by decide) a
  · exact trio p q r 1 4 (by decide) a
  · exact trio p q r 3 4 (by decide) a

theorem trapped (e : Nat) (p : Row) (next : Nat → Row)
    (h : traps e p) (g : ∀ t, blocks e (next t)) : failTwo e p next := by
  rcases h with z|z|z
  · exact tripleBlock 0 1 5 (by decide) (by decide) (by decide) z (fun t => (g t).1)
  · exact tripleBlock 0 2 5 (by decide) (by decide) (by decide) z (fun t => (g t).2.1)
  · exact tripleBlock 2 3 4 (by decide) (by decide) (by decide) z (fun t => (g t).2.2)

theorem forced (p : Row) (next : Nat → Row) (h : certificate p)
    (g : ∀ t, certificate (next t)) (s : ¬ failTwo 46 p next) : p = onlyStart := by
  rcases h.2.2.2.1 with a|a
  · exact a
  · exact False.elim (s (trapped 46 p next a (fun t => (g t).2.2.2.2.1)))

theorem noBranch (p : Row) (next : Nat → Row) (h : certificate p)
    (g : ∀ t, certificate (next t)) : failTwo 47 p next :=
  trapped 47 p next h.2.2.2.2.2.1 (fun t => (g t).2.2.2.2.2.2.1)

def oracle (p : Row) := max (lo 67 p.ds) (lo 67 p.s)
theorem always (p : Row) (h : certificate p) : shared 67 p 2 3 (oracle p) := by
  have a := h.2.2.2.2.2.2.2
  change fits 67 (oracle p) p.ds ∧ fits 67 (oracle p) p.s
  unfold both at a
  unfold fits oracle
  omega

#print axioms failOne
#print axioms failPair
#print axioms failTrio
#print axioms forced
#print axioms noBranch
#print axioms always
end ForwardChoice

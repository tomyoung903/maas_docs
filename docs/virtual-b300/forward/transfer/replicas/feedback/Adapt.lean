import TransferTest
namespace TransferTrial
open Discriminator Lean.Grind Std
variable {R : Type} [Field R] [LE R] [LT R] [LawfulOrderLT R] [IsLinearOrder R]
    [OrderedRing R] [IsCharP R 0]

set_option maxHeartbeats 2200000
attribute [local instance] Semiring.natCast Ring.intCast

-- A transcript for a pair, with its first time specified in advance.
def opens (i j : Entry) (L W E x : R) :=
  ∃ m ∈ modes, ∃ a b : R, 0 ≤ a ∧ 0 ≤ b ∧ 0 < x ∧
    can ⟨a,0⟩ (row m i) false L W E x ∧ can ⟨b,0⟩ (row m i) true L W E x ∧
    ∃ y : R, 0 < y ∧ can ⟨a,0⟩ (row m j) false L W E y ∧ can ⟨b,0⟩ (row m j) true L W E y

omit [IsCharP R 0] [LawfulOrderLT R] [IsLinearOrder R] [OrderedRing R] in
theorem onePair (i j : Entry) (L W E : R) (h : compatible [[i,j]] L W E) :
    ∃ x, opens i j L W E x := by
  obtain ⟨m,hm,p⟩ := h
  obtain ⟨a,b,ha,hb,possibleTime⟩ := p [i,j] (by simp)
  obtain ⟨x,hx,u,v⟩ := possibleTime (row m i) (by simp)
  exact ⟨x,m,hm,a,b,ha,hb,hx,u,v,possibleTime _ (by simp : row m j ∈ [i,j].map (row m))⟩

omit [IsCharP R 0] in
theorem move (a L W E s x : R) (r : Row) (k : Bool)
    (q : can ⟨a,0⟩ r k L W E x) : can ⟨a+s,0⟩ r k L W E (x+s) := by
  obtain ⟨p,h₁,h₂,u⟩ := q
  refine ⟨p,h₁,h₂,?_⟩
  unfold within Affine.atN at *
  grind

omit [IsCharP R 0] in
theorem upwards (i j : Entry) (L W E x z : R)
    (h : opens i j L W E x) (le : x ≤ z) : opens i j L W E z := by
  obtain ⟨m,hm,a,b,ha,hb,hx,u,v,y,hy,r,s⟩ := h
  have l := move a L W E (z-x) x _ _ u
  have f := move b L W E (z-x) x _ _ v
  have eq : x+(z-x) = z := by grind
  rw [eq] at l f
  exact ⟨m,hm,a+(z-x),b+(z-x),by grind,by grind,by grind,l,f,y+(z-x),by grind,
         move _ _ _ _ _ _ _ _ r,move _ _ _ _ _ _ _ _ s⟩

omit [IsCharP R 0] in
theorem prepareAll (i : Entry) (g : List Entry) (L W E : R)
    (each : ∀ j ∈ g, compatible [[i,j]] L W E) :
    ∃ x : R, 0 < x ∧ ∀ j ∈ g, opens i j L W E x := by
  induction g with
  | nil => exact ⟨1,by grind,by simp⟩
  | cons j t ih =>
    obtain ⟨x,hx,k⟩ := ih (fun u h => each u (List.mem_cons_of_mem _ h))
    obtain ⟨z,hz⟩ := onePair i j L W E (each j (by simp))
    by_cases e : z ≤ x
    · refine ⟨x,hx,fun u h => ?_⟩
      rcases List.mem_cons.mp h with rfl|r
      · exact upwards _ _ _ _ _ _ _ hz e
      · exact k u r
    · refine ⟨z,by grind,fun u h => ?_⟩
      rcases List.mem_cons.mp h with rfl|r
      · exact hz
      · exact upwards _ _ _ _ _ _ _ (k u r) (by grind)

omit [IsCharP R 0] in
theorem adaptive (panel : Jobs) (L W E : R) (h : bivalent panel L W E)
    (g : List Entry) (h₁ : g ∈ panel) (i : Entry) (h₂ : i ∈ g)
    (strategy : R → Entry) (ok : ∀ x, 0 < x → strategy x ∈ g) :
    ∃ x, opens i (strategy x) L W E x := by
  obtain ⟨x,hx,p⟩ := prepareAll i g L W E (h _ h₁ _ h₂)
  exact ⟨x,p _ (ok _ hx)⟩

#print axioms adaptive
end TransferTrial

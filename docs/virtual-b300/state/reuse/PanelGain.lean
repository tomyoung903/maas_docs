import SharedGain
/-! An archive has a different reference in each target. Bounds across
targets add exactly because their choices are independent. The supplied
central observations are a possible point inside the reported bands. -/
namespace SharedReference
open PairedChange
set_option maxHeartbeats 1500000

structure Panel where
  v : Instance
  ref : Int
  observed : List Int

def center (p : Panel) := score p.v.rows p.ref p.observed

def fitsAll : List Line → List Int → Bool
  | [],[] => true
  | r::rs,y::ys => decide (r.span.low ≤ y ∧ y ≤ r.span.high) && fitsAll rs ys
  | _,_ => false

theorem insideAll {xs : List Line} {ys : List Int}
    (h : fitsAll xs ys = true) : Within (xs.map Line.span) ys := by
  induction xs generalizing ys with
  | nil => cases ys with
    | nil => exact .nil
    | cons _ _ => simp [fitsAll] at h
  | cons r rows ih =>
    cases ys with
    | nil => simp [fitsAll] at h
    | cons y ys =>
      simp only [fitsAll,Bool.and_eq_true,decide_eq_true_eq] at h
      exact .cons h.1 (ih h.2)

def approved (p : Panel) :=
  decide (p.v.rows.length = 22) &&
  decide (p.v.band.low ≤ p.ref ∧ p.ref ≤ p.v.band.high) &&
  fitsAll p.v.rows p.observed && valid p.v

def lower (ps : List Panel) := (ps.map fun p => p.v.lo).sum
def upper (ps : List Panel) := (ps.map fun p => p.v.hi).sum
def middle (ps : List Panel) := (ps.map center).sum

inductive Feasible : List Panel → Int → Prop where
  | empty : Feasible [] 0
  | step {p : Panel} {ps : List Panel} {a b : Int} :
      canReach p.v a → Feasible ps b → Feasible (p::ps) (a+b)

def exactTotal (ps : List Panel) (a x b : Int) :=
  Feasible ps a ∧ Feasible ps x ∧ Feasible ps b ∧
  middle ps = x ∧ (∀ p ∈ ps, p.v.rows.length = 22) ∧
  ∀ y, Feasible ps y → a ≤ y ∧ y ≤ b

theorem collect (ps : List Panel) (ok : ps.all approved = true) :
    exactTotal ps (lower ps) (middle ps) (upper ps) := by
  induction ps with
  | nil =>
    refine ⟨.empty,.empty,.empty,rfl,by simp,?_⟩
    intro g h;cases h;exact ⟨Int.le_refl _,Int.le_refl _⟩
  | cons p ps ih =>
    simp only [List.all_cons,Bool.and_eq_true] at ok
    have rest := ih ok.2
    have checks := ok.1
    simp only [approved,Bool.and_eq_true,decide_eq_true_eq] at checks
    have top := sharp checks.2
    have point : canReach p.v (center p) :=
      ⟨p.ref,p.observed,checks.1.1.2,insideAll checks.1.2,rfl⟩
    refine ⟨.step top.1 rest.1,.step point rest.2.1,.step top.2.1 rest.2.2.1,rfl,?_,?_⟩
    · intro r hr
      rcases List.mem_cons.mp hr with rfl|q
      · exact checks.1.1.1
      · exact rest.2.2.2.2.1 r q
    · intro y hy
      cases hy with
      | step first thenAll =>
        have x := top.2.2 _ first
        have z := rest.2.2.2.2.2 _ thenAll
        exact ⟨Int.add_le_add x.1 z.1,Int.add_le_add x.2 z.2⟩

def acceptsData (ps : List Panel) (n : Nat) (a x b : Int) :=
  decide (ps.length=n) && decide (lower ps=a) && decide (middle ps=x) &&
  decide (upper ps=b) && ps.all approved

theorem archive {ps : List Panel} {n : Nat} {a x b : Int}
    (checked : acceptsData ps n a x b = true) : ps.length=n ∧ exactTotal ps a x b := by
  simp only [acceptsData,Bool.and_eq_true,decide_eq_true_eq] at checked
  obtain ⟨⟨⟨⟨count,u⟩,v⟩,w⟩,ok⟩ := checked
  rw [←u,←v,←w]
  exact ⟨count,collect ps ok⟩

#print axioms archive
end SharedReference

import ClockRange
namespace Stamp
set_option maxHeartbeats 2600000

structure Windows where
  main : Certificate
  second : Option Certificate
  deriving Repr

def piece (c : Certificate) (start : Ratio) :=
  let l := c.lower
  let h := c.upper
  decide (0 < l.top ∧ 0 < l.bot ∧ 0 < h.top ∧ 0 < h.bot ∧
    l.top*h.bot < l.bot*h.top ∧ start.top*l.bot < start.bot*l.top) &&
  line c.points l c.lA c.lB && line c.points h c.uA c.uB &&
  chain c.points l true start c.lowerChain

def verified (w : Windows) : Bool :=
  match w.second with
  | none => coarsest w.main
  | some k =>
    decide (k.points.map Point.time = w.main.points.map Point.time) &&
    piece k (half w.main.upper) && piece w.main k.upper &&
    chain w.main.points ⟨1,0⟩ true w.main.upper w.main.upperChain

def inside (c : Certificate) (r : Ratio) := below c.lower r ∧ below r c.upper
def intervals (w : Windows) (r : Ratio) :=
  inside w.main r ∨ ∃ k, w.second = some k ∧ inside k r

theorem available {c : Certificate} {s r : Ratio} (p : piece c s = true)
    (v : valid r) (t : inside c r) : compatible c.points r := by
  simp only [piece,Bool.and_eq_true,decide_eq_true_eq] at p
  exact interpolate p.1.1.1.2.2.2.2.1 t.1 t.2 v (lineOK p.1.1.2) (lineOK p.1.2)

theorem mustExceed {c : Certificate} {s r : Ratio} (p : piece c s = true)
    (h : before s r) (t : compatible c.points r) : below c.lower r := by
  obtain ⟨v,n,a,b,z,w⟩ := t
  simp only [piece,Bool.and_eq_true] at p
  exact (belowScale z _ _).mp (raised (o:=true) (b:=s)
    (scaledValid v z) ⟨a,b,w⟩ ((beforeScale z _ _).mpr h) p.2).2

theorem copy {x y : List Point} {r : Ratio}
    (eq : x.map Point.time = y.map Point.time) (p : compatible x r) : compatible y r := by
  have same : (origin :: x).map Point.time = (origin :: y).map Point.time := by
    simp only [List.map_cons,eq]
  obtain ⟨vr,n,a,b,hn,w⟩ := p
  refine ⟨vr,n,a,b,hn,?_⟩
  intro j m
  have h : j.time ∈ (origin :: x).map Point.time := by
    rw [same]
    exact List.mem_map.mpr ⟨j,m,rfl⟩
  obtain ⟨i,u,t⟩ := List.mem_map.mp h
  rw [← t]
  exact w i u

theorem atMost {w : Windows} (p : verified w = true) {r : Ratio}
    (fit : compatible w.main.points r) : below r w.main.upper := by
  cases k : w.second with
  | none => exact bound (by simpa only [verified,k] using p) fit
  | some k' =>
    simp only [verified,k,Bool.and_eq_true] at p
    obtain ⟨v,n,a,b,h,m⟩ := fit
    apply Classical.byContradiction
    intro y
    have z := raised (o:=true) (b:=w.main.upper) (scaledValid v h) ⟨a,b,m⟩
      ((beforeScale h _ _).mpr (reverse y)) p.2
    exact Nat.lt_irrefl _ z.1

theorem allBands {w : Windows} (p : verified w = true) {r : Ratio} (v : valid r)
    (start : before (half w.main.upper) r) :
    compatible w.main.points r ↔ intervals w r := by
  have upper := fun e => atMost (r:=r) p e
  cases h : w.second with
  | none =>
    have z : coarsest w.main = true := by simpa only [verified,h] using p
    simpa [intervals,inside,h] using interval z v start
  | some k =>
    simp only [verified,h,Bool.and_eq_true,decide_eq_true_eq] at p
    obtain ⟨⟨⟨times,small⟩,large⟩,_⟩ := p
    constructor
    · intro f
      by_cases h0 : below r k.upper
      · exact Or.inr ⟨k,h,mustExceed small start (copy times.symm f),h0⟩
      · exact Or.inl ⟨mustExceed large (reverse h0) f,upper f⟩
    · rintro (f|⟨m,j,t⟩)
      · exact available large v f
      · have := Option.some.inj (j.symm.trans h)
        subst m
        exact copy times (available small v t)

theorem upperAttained {w : Windows} (p : verified w = true) :
    compatible w.main.points w.main.upper := by
  cases h : w.second with
  | none =>
    have z : coarsest w.main = true := by simpa only [verified,h] using p
    exact (limits z).2.1
  | some k =>
    simp only [verified,h,Bool.and_eq_true] at p
    have l := p.1.2
    simp only [piece,Bool.and_eq_true,decide_eq_true_eq] at l
    obtain ⟨_,_,a,b,c,_⟩ := l.1.1.1
    exact available p.1.2 ⟨a,b⟩ ⟨Nat.le_of_lt c,by unfold below;rw [Nat.mul_comm];exact Nat.le_refl _⟩

#print axioms allBands
#print axioms upperAttained
end Stamp

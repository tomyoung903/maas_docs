import Std
import VectorEdge
/-!
A sharp error bound for any single cache capacity. The cold and hot prices
can be exact rational percentage errors relative to a point or an interval.
No monotonicity of elapsed time is required. The only assumption is the
threshold rule for choosing one of the two outcomes for each case.
-/
namespace VectorMinimax

structure Case where
  lines : Nat
  cold : Rat
  hot : Rat
  deriving Repr

def cost (c : Nat) (x : Case) := if x.lines ≤ c then x.hot else x.cold
def bound (x y : Case) := if x.cold ≤ y.hot then x.cold else y.hot
def works (xs : List Case) (e : Rat) (c : Nat) := ∀ r ∈ xs, cost c r ≤ e

theorem alternatives (x y : Case) (e : Rat) :
    bound x y ≤ e ↔ x.cold ≤ e ∨ y.hot ≤ e := by
  unfold bound
  split
  · next p =>
      exact ⟨Or.inl,fun h => h.elim id (Rat.le_trans p)⟩
  · next p =>
      have a : y.hot ≤ x.cold := Rat.le_total.resolve_left p
      exact ⟨Or.inr,fun h => h.elim (Rat.le_trans a) id⟩

theorem necessary {x y : Case} {c : Nat} {e : Rat} (xy : y.lines ≤ x.lines)
    (p : cost c x ≤ e) (q : cost c y ≤ e) : bound x y ≤ e := by
  apply (alternatives _ _ _).mpr
  by_cases h : x.lines ≤ c
  · right
    simpa only [cost,ite_eq_left (Nat.le_trans xy h)] using q
  · left
    simpa only [cost,ite_eq_right h] using p

theorem critical (xs : List Case) (e : Rat) :
    (∀ x ∈ xs, x.cold ≤ e) ∨
      ∃ x ∈ xs, ¬ x.cold ≤ e ∧ ∀ y ∈ xs, ¬ y.cold ≤ e → y.lines ≤ x.lines := by
  induction xs with
  | nil => left; simp
  | cons z xs ih =>
    rcases ih with good|⟨x,hx,bad,ub⟩
    · by_cases q : z.cold ≤ e
      · left
        intro y hy
        rcases List.mem_cons.mp hy with rfl|h
        · exact q
        · exact good y h
      · right
        refine ⟨z, by simp, q, fun y hy p => ?_⟩
        rcases List.mem_cons.mp hy with rfl|h
        · exact Nat.le_refl _
        · exact False.elim (p (good y h))
    · right
      by_cases q : ¬ z.cold ≤ e ∧ x.lines ≤ z.lines
      · refine ⟨z,by simp,q.1,fun y hy t => ?_⟩
        rcases List.mem_cons.mp hy with rfl|h
        · exact Nat.le_refl _
        · exact Nat.le_trans (ub y h t) q.2
      · refine ⟨x,List.mem_cons_of_mem _ hx,bad,fun y hy t => ?_⟩
        rcases List.mem_cons.mp hy with rfl|h
        · exact (Nat.le_total x.lines y.lines).resolve_left (fun h => q ⟨t,h⟩)
        · exact ub y h t

theorem complete (xs : List Case) (positive : ∀ x ∈ xs, 0 < x.lines) (e : Rat) :
    (∃ c, works xs e c) ↔
      ∀ x ∈ xs, ∀ y ∈ xs, y.lines ≤ x.lines → bound x y ≤ e := by
  constructor
  · rintro ⟨c,p⟩ x hx y hy q
    exact necessary q (p _ hx) (p _ hy)
  intro test
  rcases critical xs e with ok|⟨x,hx,bad,ub⟩
  · refine ⟨0,fun y hy => ?_⟩
    have t := positive _ hy
    rw [cost,ite_eq_right (by omega)]
    exact ok y hy
  · refine ⟨x.lines,fun y hy => ?_⟩
    unfold cost
    split
    · next h => exact ((alternatives _ _ _).mp (test x hx y hy h)).resolve_left bad
    · next h =>
        apply Classical.byContradiction
        exact fun t => h (ub y hy t)

theorem greatest {α : Type} (xs : List α) (P : α → Prop) (f : α → Rat) :
    (∀ x ∈ xs, ¬ P x) ∨ (∃ x ∈ xs, P x ∧ ∀ y ∈ xs, P y → f y ≤ f x) := by
  induction xs with
  | nil => left; simp
  | cons z xs ih =>
    rcases ih with no|⟨x,hx,p,ub⟩
    · by_cases h : P z
      · right
        refine ⟨z, by simp, h, fun y hy q => ?_⟩
        rcases List.mem_cons.mp hy with rfl|t
        · exact Rat.le_refl
        · exact False.elim (no y t q)
      · left
        intro y hy
        rcases List.mem_cons.mp hy with rfl|t
        · exact h
        · exact no y t
    · right
      by_cases h : P z ∧ f x ≤ f z
      · refine ⟨z, by simp, h.1, fun y hy q => ?_⟩
        rcases List.mem_cons.mp hy with rfl|t
        · exact Rat.le_refl
        · exact Rat.le_trans (ub y t q) h.2
      · refine ⟨x,List.mem_cons_of_mem _ hx,p,fun y hy q => ?_⟩
        rcases List.mem_cons.mp hy with rfl|t
        · exact Rat.le_total.resolve_left (fun a => h ⟨q,a⟩)
        · exact ub y t q

def pairs (xs : List Case) := xs.flatMap (fun x => xs.map (fun y => (x,y)))
theorem mem (xs : List Case) (x y : Case) : (x,y) ∈ pairs xs ↔ x ∈ xs ∧ y ∈ xs := by
  simp [pairs]

/-- A pair certifies the best worst error over *all* capacities, and some
capacity attains it. The two indices need not differ. -/
theorem sharp (xs : List Case) (positive : ∀ x ∈ xs, 0 < x.lines)
    (nonempty : ∃ x, x ∈ xs) :
    ∃ x ∈ xs, ∃ y ∈ xs, y.lines ≤ x.lines ∧
      ∀ e : Rat, (∃ c, works xs e c) ↔ bound x y ≤ e := by
  rcases greatest (pairs xs) (fun p => p.2.lines ≤ p.1.lines)
      (fun p => bound p.1 p.2) with no|⟨⟨x,y⟩,hp,order,high⟩
  · obtain ⟨x,hx⟩ := nonempty
    exact False.elim (no (x,x) ((mem xs x x).mpr ⟨hx,hx⟩) (Nat.le_refl _))
  have hx := (mem xs x y).mp hp
  refine ⟨x,hx.1,y,hx.2,order,fun e => ?_⟩
  rw [complete xs positive]
  exact ⟨fun f => f x hx.1 y hx.2 order,
    fun p i hi j hj h => Rat.le_trans (high (i,j) ((mem xs i j).mpr ⟨hi,hj⟩) h) p⟩

def small : Case := ⟨1,0,1⟩
def big : Case := ⟨2,1,0⟩
theorem twoSometimesNecessary :
    cost 0 small ≤ 0 ∧ cost 2 big ≤ 0 ∧ ¬ ∃ c, works [small,big] 0 c := by
  refine ⟨by decide, by decide, ?_⟩
  rintro ⟨c,p⟩
  have h : bound big small ≤ 0 := necessary (by decide) (p big (by simp)) (p small (by simp))
  exact (show ¬ bound big small ≤ 0 by decide) h

#print axioms necessary
#print axioms complete
#print axioms sharp
#print axioms twoSometimesNecessary
end VectorMinimax

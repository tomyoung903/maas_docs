import Bend
namespace Discriminator
open Lean.Grind Std
variable {R : Type} [Field R] [LE R] [LT R] [LawfulOrderLT R] [IsLinearOrder R]
    [OrderedRing R] [IsCharP R 0]

set_option maxHeartbeats 1200000
attribute [local instance] Semiring.natCast Ring.intCast

omit [IsCharP R 0] [LE R] [LT R] [LawfulOrderLT R] [IsLinearOrder R] [OrderedRing R] in
theorem transfer (d c : Nat) (s : Int) (h : (c:Int)-d=s) :
    (c:R) - (d:R) = (s:R) := by rw [← h,Ring.intCast_sub,Ring.intCast_natCast,Ring.intCast_natCast]
omit [IsCharP R 0] in
theorem distinct (d c : Nat) (h : d ≠ c) : (d:R) ≠ (c:R) := by
  rcases Nat.lt_or_gt_of_ne h with k|k
  · have := OrderedRing.natCast_lt_natCast_of_lt (R:=R) d c k
    grind
  · have := OrderedRing.natCast_lt_natCast_of_lt (R:=R) c d k
    grind
omit [IsCharP R 0] in
theorem bounds (s : Int) (h : -16050 ≤ s ∧ s ≤ 16050) :
    -16050 ≤ (s:R) ∧ (s:R) ≤ 16050 := by
  have hx := OrderedRing.nonneg_intCast_of_nonneg (R:=R) (s-(-16050)) (by omega)
  have hy := OrderedRing.nonneg_intCast_of_nonneg (R:=R) (16050-s) (by omega)
  simp only [Ring.intCast_sub,Ring.intCast_neg] at hx hy
  grind


structure Row where
  n : Nat
  d : Nat
  c : Nat
deriving DecidableEq

structure Group where
  delta : Int
  rows : List Row
deriving DecidableEq

def valid (g : Group) : Bool :=
  decide (-16050 ≤ g.delta ∧ g.delta ≤ 16050 ∧ g.rows.length = 14 ∧
    (g.rows.map Row.n).Nodup) &&
  g.rows.all fun r => decide (0 < r.n ∧ 0 < r.d ∧ 0 < r.c ∧
      (r.c : Int)-r.d = g.delta ∨ 0 < r.n ∧ 0 < r.d ∧ r.d = r.c)

def model (p : Cost R) (copy : Bool) (r : Row) :=
  atGrid p r.n (if copy then r.c else r.d)
def witness (q : R) (copy : Bool) (g : Group) : Cost R :=
  ⟨(16050 + (if copy then -(g.delta : R) else g.delta))*q / 4, 0, q⟩

def transcript (q : R) (g : Group) (r : Row) :=
  (model (witness q false g) false r + model (witness q true g) true r) / 2

theorem equalPanel (q e : R) (hq : 0 < q) (he : 16050*q ≤ 4*e)
    (g : Group) (hg : valid g = true) (r : Row) (hr : r ∈ g.rows) :
    0 < transcript q g r ∧ ∀ b : Bool,
    (witness q b g).period = q ∧ 0 ≤ (witness q b g).base ∧
    within (transcript q g r) (model (witness q b g) b r) e := by
  simp only [valid,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at hg
  have hh := hg.2 r hr
  have ha : 0 < r.d := by omega
  have hb : 0 < r.c := by omega
  have hd := OrderedRing.pos_natCast_of_pos (R:=R) r.d ha
  have hc := OrderedRing.pos_natCast_of_pos (R:=R) r.c hb
  have hp := OrderedRing.mul_pos hd hq
  have ht := OrderedRing.mul_pos hc hq
  have hs := bounds (R:=R) g.delta ⟨hg.1.1,hg.1.2.1⟩
  have hq' : 0 ≤ q := by grind
  have hw := OrderedRing.mul_le_mul_of_nonneg_right hs.1 hq'
  have hz := OrderedRing.mul_le_mul_of_nonneg_right hs.2 hq'
  have hdiff : ((r.c:R) - (r.d:R))*q = (g.delta:R)*q ∨ (r.c:R) = (r.d:R) := by
    rcases hh with h|h
    · exact .inl (congrArg (·*q) (transfer r.d r.c g.delta h.2.2.2))
    · exact .inr (by rw [h.2.2])
  constructor
  · simp only [transcript,model,witness,atGrid,Bool.false_eq_true,ite_false,ite_true]
    grind
  · intro b
    cases b <;> simp only [transcript,model,witness,atGrid,within,Bool.false_eq_true,ite_false,ite_true] <;> grind



theorem unique {rs : List Row} {a b : Row} (h : (rs.map Row.n).Nodup)
    (ha : a ∈ rs) (hb : b ∈ rs) (hn : a.n = b.n) : a = b := by
  induction rs with
  | nil => simp at ha
  | cons x xs ih =>
    rw [List.map_cons,List.nodup_cons] at h
    rcases List.mem_cons.mp ha with rfl|ha1 <;> rcases List.mem_cons.mp hb with rfl|hb1
    · rfl
    · exact False.elim (h.1 (List.mem_map.mpr ⟨b,hb1,hn.symm⟩))
    · exact False.elim (h.1 (List.mem_map.mpr ⟨a,ha1,hn⟩))
    · exact ih h.2 ha1 hb1

theorem twoInGroup (q u v : R) (g : Group) (hg : valid g = true)
    (a b : Row) (ha : a ∈ g.rows) (hb : b ∈ g.rows) (h : a = b → u = v) (k : Bool) :
    ∃ p, p.period = q ∧ model p k a = u ∧ model p k b = v := by
  simp only [valid,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at hg
  let x : R := if k then a.c else a.d
  let y : R := if k then b.c else b.d
  by_cases hn : a.n = b.n
  · have ha' := unique hg.1.2.2.2 ha hb hn
    have he := h ha'
    subst b v
    refine ⟨⟨u-x*q,0,q⟩,rfl,?_⟩
    dsimp [model,atGrid,x]
    grind
  · have hd := distinct (R:=R) b.n a.n (Ne.symm hn)
    let z := v-u+(x-y)*q
    let m := z/((b.n:R)-(a.n:R))
    have hm : ((b.n:R)-(a.n:R))*m = z := by
      dsimp [m]
      grind
    refine ⟨⟨u-x*q-(a.n:R)*m,m,q⟩,rfl,?_⟩
    dsimp [model,atGrid,x,y,z] at hm ⊢
    grind

-- A response of one time unit is possible for any first and second question.
-- The second can be selected as any function of the first answer.
theorem twoQuestions (q : R) (g j : Group) (hg : valid g = true)
    (hj : valid j = true) (a b : Row) (ha : a ∈ g.rows) (hb : b ∈ j.rows)
    (k : Bool) : ∃ p : Group → Cost R,
    (∀ f, (p f).period = q) ∧ model (p g) k a = 1 ∧ model (p j) k b = 1 := by
  by_cases h : g = j
  · subst j
    obtain ⟨v,hq,hx,hy⟩ := twoInGroup q 1 1 g hg a b ha hb (by simp) k
    exact ⟨fun _ => v,fun _ => hq,hx,hy⟩
  · obtain ⟨v,hq,hx,_⟩ := twoInGroup q 1 1 g hg a a ha ha (by simp) k
    obtain ⟨w,hr,hy,_⟩ := twoInGroup q 1 1 j hj b b hb hb (by simp) k
    refine ⟨fun f => if f = g then v else w,?_,?_,?_⟩
    · intro f
      dsimp only
      split <;> assumption
    · simpa using hx
    · simpa [Ne.symm h] using hy

#print axioms equalPanel
#print axioms twoQuestions
end Discriminator

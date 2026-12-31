import Std

/-!
A rejection test for an entire family of two-call clocks. The coefficients of a
mixture are nonnegative integers. Arbitrary rational coefficients and rational
common overheads are included by clearing their common denominator. The
actual first and repeat times can vary independently over their trial ranges.

The ratio cut uses only a lower bound on the first time and an upper bound on
the repeat time. If even these two inequalities conflict, a two-sided fit also
fails. The attainability lemma supplies a two-sided witness at the endpoint.
-/
namespace RatioEnvelope

structure Pair where
  first : Nat
  again : Nat
  deriving Inhabited, Repr, DecidableEq

def Lower (a b : Nat) (p : Pair) : Prop := a * p.first ≤ b * p.again

inductive Hull (source : List Pair) : Pair → Prop
  | atom {p} (h : p ∈ source) : Hull source p
  | common (x : Nat) : Hull source ⟨x, x⟩
  | sum {x y} (hx : Hull source x) (hy : Hull source y) :
      Hull source ⟨x.first+y.first,x.again+y.again⟩
  | mul {x} (n : Nat) (hx : Hull source x) :
      Hull source ⟨n*x.first, n*x.again⟩

theorem mixture {a b : Nat} {s : List Pair} (ab : a ≤ b)
    (base : ∀ p ∈ s, Lower a b p) {p} (h : Hull s p) : Lower a b p := by
  induction h with
  | atom h => exact base _ h
  | common t => exact Nat.mul_le_mul_right t ab
  | sum _ _ h k =>
    simp only [Lower] at h k ⊢
    rw [Nat.mul_add,Nat.mul_add]
    exact Nat.add_le_add h k
  | mul n _ h =>
    simp only [Lower] at h ⊢
    simpa only [Nat.mul_left_comm,Nat.mul_assoc,Nat.mul_comm] using Nat.mul_le_mul_left n h

/-- Numerator e and denominator d specify the maximum allowed relative error.
    The reported times are p.first / k and p.again / k. -/
def Fits (d e k x y : Nat) (p : Pair) : Prop :=
  0 < k ∧
  k*((d-e)*x) ≤ d*p.first ∧ d*p.first ≤ k*((d+e)*x) ∧
  k*((d-e)*y) ≤ d*p.again ∧ d*p.again ≤ k*((d+e)*y)

theorem necessary {a b d e k x y lo hi : Nat} {p : Pair}
    (atLeast : Lower a b p) (fits : Fits d e k x y p) (left : lo ≤ x) (right : y ≤ hi) :
    a*((d-e)*lo) ≤ b*((d+e)*hi) := by
  obtain ⟨pos,upper,_,_,lower⟩ := fits
  have h : k*(a*((d-e)*lo)) ≤ k*(b*((d+e)*hi)) := by
    calc
      _ ≤ k*(a*((d-e)*x)) := Nat.mul_le_mul_left _ (Nat.mul_le_mul_left _ (Nat.mul_le_mul_left _ left))
      _ = a*(k*((d-e)*x)) := Nat.mul_left_comm _ _ _
      _ ≤ a*(d*p.first) := Nat.mul_le_mul_left a upper
      _ = d*(a*p.first) := Nat.mul_left_comm _ _ _
      _ ≤ d*(b*p.again) := Nat.mul_le_mul_left d atLeast
      _ = b*(d*p.again) := Nat.mul_left_comm _ _ _
      _ ≤ b*(k*((d+e)*y)) := Nat.mul_le_mul_left b lower
      _ = k*(b*((d+e)*y)) := Nat.mul_left_comm _ _ _
      _ ≤ _ := Nat.mul_le_mul_left _ (Nat.mul_le_mul_left _ (Nat.mul_le_mul_left _ right))
  exact Nat.le_of_mul_le_mul_left h pos

theorem fractional {a b d e lo hi : Nat}
    (h : a*((d-e)*lo) ≤ b*((d+e)*hi)) :
    d*(a*lo-b*hi) ≤ e*(a*lo+b*hi) := by
  have g : (d-e)*(a*lo) ≤ (d+e)*(b*hi) := by
    rw [Nat.mul_left_comm (d-e),Nat.mul_left_comm (d+e)]
    exact h
  rw [Nat.sub_mul,Nat.add_mul] at g
  rw [Nat.mul_sub,Nat.mul_add]
  omega

theorem impossible {a b d e lo hi x y k : Nat} {s : List Pair} {p : Pair}
    (ab : a ≤ b) (base : ∀ p ∈ s, Lower a b p) (h : Hull s p)
    (left : lo ≤ x) (right : y ≤ hi)
    (cut : b*((d+e)*hi) < a*((d-e)*lo)) : ¬Fits d e k x y p :=
  fun fits => Nat.not_le.mpr cut (necessary (mixture ab base h) fits left right)

/-- A finite collection of predictions and both complete sample vectors for
    one board and one shape. a / b is a candidate for the least repeat ratio. -/
structure Row where
  tag : String
  forecasts : List Pair
  a : Nat
  b : Nat
  first : List Nat
  again : List Nat
  lo : Nat
  hi : Nat
  deriving Inhabited

def Row.n (r : Row) := r.a*r.lo-r.b*r.hi
def Row.d (r : Row) := r.a*r.lo+r.b*r.hi
/-- A shared overhead can move any shortfall in repeat ratio towards one.
    Use it only when the best raw ratio can already cover the sample pair. -/
def Row.scale (r : Row) := if r.n = 0 then r.lo-r.hi else 2*r.lo*r.hi
def Row.shift (r : Row) := if r.n = 0 then r.b*r.hi-r.a*r.lo else 0
def Row.divisor (r : Row) := if r.n = 0 then r.b-r.a else r.d
def Row.pred (r : Row) : Pair := ⟨r.scale*r.b+r.shift,r.scale*r.a+r.shift⟩

def Row.legal (r : Row) : Bool :=
  decide (r.a ≤ r.b) &&
  r.forecasts.all (fun p => decide (r.a*p.first ≤ r.b*p.again)) &&
  decide (Pair.mk r.b r.a ∈ r.forecasts) &&
  (r.first.all (fun t => decide (r.lo ≤ t)) && r.again.all (fun t => decide (t ≤ r.hi))) &&
  (decide (r.lo ∈ r.first) && decide (r.hi ∈ r.again)) &&
  decide (0 < r.d ∧ r.n < r.d) &&
  (decide (0 < r.divisor) && decide (r.divisor*((r.d-r.n)*r.lo) ≤ r.d*r.pred.first) &&
    decide (r.d*r.pred.first ≤ r.divisor*((r.d+r.n)*r.lo)) &&
    decide (r.divisor*((r.d-r.n)*r.hi) ≤ r.d*r.pred.again) &&
    decide (r.d*r.pred.again ≤ r.divisor*((r.d+r.n)*r.hi))) &&
  decide (0 < r.forecasts.length ∧ 0 < r.first.length ∧ 0 < r.again.length) &&
  decide (r.hi < r.lo ∧ 0 < r.hi)

structure Valid (r : Row) : Prop where
  ab : r.a ≤ r.b
  lower : ∀ p ∈ r.forecasts, Lower r.a r.b p
  used : Pair.mk r.b r.a ∈ r.forecasts
  flo : ∀ t ∈ r.first, r.lo ≤ t
  rhi : ∀ t ∈ r.again, t ≤ r.hi
  floSeen : r.lo ∈ r.first
  rhiSeen : r.hi ∈ r.again
  pos : 0 < r.d
  lt : r.n < r.d
  endpoint : Fits r.d r.n r.divisor r.lo r.hi r.pred
  size : 0 < r.forecasts.length ∧ 0 < r.first.length ∧ 0 < r.again.length
  range : r.hi < r.lo ∧ 0 < r.hi

theorem validate {r : Row} (good : r.legal = true) : Valid r := by
  simp only [Row.legal,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at good
  obtain ⟨⟨⟨⟨⟨⟨⟨⟨ab,base⟩,atom⟩,⟨fl,rh⟩⟩,⟨x,y⟩⟩,⟨pos,lt⟩⟩,
    ⟨⟨⟨⟨s,t⟩,u⟩,v⟩,w⟩⟩,size⟩,gap⟩ := good
  exact ⟨ab,base,atom,fl,rh,x,y,pos,lt,⟨s,t,u,v,w⟩,size,gap⟩

theorem sharp_lower {r : Row} (v : Valid r) {p} (h : Hull r.forecasts p)
    {x y d e k : Nat} (xlo : r.lo ≤ x) (yhi : y ≤ r.hi) (good : Fits d e k x y p) :
    d*r.n ≤ e*r.d :=
  fractional (necessary (mixture v.ab v.lower h) good xlo yhi)

theorem sharp_attained {r : Row} (v : Valid r) :
    ∃ x ∈ r.first, ∃ y ∈ r.again, ∃ p, Hull r.forecasts p ∧ Fits r.d r.n r.divisor x y p := by
  refine ⟨r.lo,v.floSeen,r.hi,v.rhiSeen,r.pred,?_,v.endpoint⟩
  exact Hull.sum (Hull.mul r.scale (Hull.atom v.used)) (Hull.common r.shift)

theorem relax_one {d e D E k x y : Nat} (pos : 0 < d) (h : D*e ≤ d*E)
    (lo : k*((d-e)*x) ≤ d*y) (hi : d*y ≤ k*((d+e)*x)) :
    k*((D-E)*x) ≤ D*y ∧ D*y ≤ k*((D+E)*x) := by
  have l : d*(D-E) ≤ D*(d-e) := by
    rw [Nat.mul_sub,Nat.mul_sub,Nat.mul_comm d D]
    exact Nat.sub_le_sub_left h _
  have u : D*(d+e) ≤ d*(D+E) := by
    rw [Nat.mul_add,Nat.mul_add,Nat.mul_comm d D]
    exact Nat.add_le_add_left h _
  constructor
  · apply Nat.le_of_mul_le_mul_left _ pos
    calc
      _ = k*((d*(D-E))*x) := by ac_rfl
      _ ≤ k*((D*(d-e))*x) := Nat.mul_le_mul_left _ (Nat.mul_le_mul_right _ l)
      _ = D*(k*((d-e)*x)) := by ac_rfl
      _ ≤ D*(d*y) := Nat.mul_le_mul_left _ lo
      _ = _ := by ac_rfl
  · apply Nat.le_of_mul_le_mul_left _ pos
    calc
      _ = D*(d*y) := by ac_rfl
      _ ≤ D*(k*((d+e)*x)) := Nat.mul_le_mul_left _ hi
      _ = k*((D*(d+e))*x) := by ac_rfl
      _ ≤ k*((d*(D+E))*x) := Nat.mul_le_mul_left _ (Nat.mul_le_mul_right _ u)
      _ = _ := by ac_rfl

theorem iff_fit {r : Row} (v : Valid r) {d e : Nat} :
    (∃ x ∈ r.first, ∃ y ∈ r.again, ∃ p, Hull r.forecasts p ∧ ∃ k, Fits d e k x y p)
       ↔ d*r.n ≤ e*r.d := by
  constructor
  · rintro ⟨x,hx,y,hy,p,hp,k,hk⟩
    exact sharp_lower v hp (v.flo _ hx) (v.rhi _ hy) hk
  · intro h
    obtain ⟨x,hx,y,hy,p,hp,k,l,u,L,U⟩ := sharp_attained v
    rw [Nat.mul_comm e r.d] at h
    have a := relax_one v.pos h l u
    have b := relax_one v.pos h L U
    exact ⟨x,hx,y,hy,p,hp,r.divisor,k,a.1,a.2,b⟩

def AllValid (rs : List Row) := ∀ r ∈ rs, Valid r

theorem certified {rs : List Row} (h : rs.all Row.legal = true) : AllValid rs :=
  fun _ t => validate (List.all_eq_true.mp h _ t)

theorem combine {rs us : List Row} (h : AllValid rs) (k : AllValid us) :
    AllValid (rs ++ us) := by
  intro t mt
  exact (List.mem_append.mp mt).elim (h _) (k _)

theorem board_lower {rows : List Row} (h : AllValid rows) {r : Row} (mem : r ∈ rows)
    {p} (hp : Hull r.forecasts p) {x y k d e : Nat}
    (first : x ∈ r.first) (again : y ∈ r.again) (good : Fits d e k x y p) :
    d*r.n ≤ e*r.d :=
  sharp_lower (h _ mem) hp ((h _ mem).flo _ first) ((h _ mem).rhi _ again) good

#print axioms certified
#print axioms combine
#print axioms board_lower

#print axioms validate
#print axioms sharp_lower
#print axioms sharp_attained
#print axioms relax_one
#print axioms iff_fit

#print axioms mixture
#print axioms necessary
#print axioms fractional
#print axioms impossible
end RatioEnvelope

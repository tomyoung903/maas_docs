import Retained

/-! Full capacity frontier for the observer that sees the clipped
count min(C,p). No hit-only or schedule hypothesis is used here.
A table is a list of programs. A program is a list of buckets sorted
by increasing pressure. We check every arm, including repeated counts.
The suffix envelope bounds all arms that could share the saturated key. -/
namespace Retained.Clip
open SectorLife.WarmClock

structure Threshold where
  stop : Nat   -- active when c < stop, with 0 denoting no upper limit
  p : Nat
  q : Nat
  deriving DecidableEq

abbrev Rules := List Threshold

def demand (r : Rules) (c e d : Nat) :=
  ∀ t ∈ r, t.stop = 0 ∨ c < t.stop → t.p*d ≤ e*t.q

structure Item where
  n : Nat
  data : List Band
  self : Band
  suffix : Band

abbrev Row := List Item

def entries (l : Row) := l.flatMap fun i => i.data.map fun b => (⟨i.n,b.low,b.high⟩ : Entry)

def fee (w : Row) (c e d : Nat) :=
  ∃ (f : Nat → Nat) (s : Nat), 0 < s ∧
  ∀ r ∈ entries w, ∃ y, r.lo ≤ y ∧ y ≤ r.hi ∧ near e d s (f (min c r.need)) ⟨y,y⟩

def admit (t : List Row) (c e d : Nat) := ∀ w ∈ t, fee w c e d

def valid (rules : Rules) (u : Nat) (b : Band) : Bool :=
  decide (b.low ≤ b.high) || rules.any fun r =>
    decide ((r.stop = 0 ∨ (0 < u ∧ u ≤ r.stop)) ∧ 0 < r.q ∧
        (r.q-r.p)*b.low ≤ (r.q+r.p)*b.high)

def inside (x y : Band) := decide (x.low ≤ y.low ∧ y.high ≤ x.high)

def link (x : Item) : Row → Bool
  | [] => true
  | y::_ => decide (x.n < y.n) && inside y.suffix x.suffix

def checked (r : Rules) : Row → Bool
  | [] => true
  | x::xs =>
    (x.data.all fun b => decide (b.low ≤ b.high) && inside b x.self) &&
    inside x.self x.suffix &&
    link x xs &&
    valid r 0 x.self &&
    valid r (x.n+1) x.suffix &&
    checked r xs

theorem afford {r : Rules} {c e d u : Nat} (goal : demand r c e d)
    {b : Band} (ok : valid r u b = true) (trigger : u=0 ∨ c < u) :
    (d-e)*b.low ≤ (d+e)*b.high := by
  simp only [valid,Bool.or_eq_true,List.any_eq_true,decide_eq_true_eq] at ok
  rcases ok with easy|⟨t,m,a,qpos,fits⟩
  · exact Nat.mul_le_mul (by omega) easy
  have g := goal _ m (by omega)
  have left : t.q*(d-e) ≤ d*(t.q-t.p) := by
    rw [Nat.mul_sub,Nat.mul_sub,Nat.mul_comm t.q d,Nat.mul_comm t.q e,Nat.mul_comm d t.p]
    omega
  have right : d*(t.q+t.p) ≤ t.q*(d+e) := by
    rw [Nat.mul_add,Nat.mul_add,Nat.mul_comm t.q d,Nat.mul_comm t.q e,Nat.mul_comm d t.p]
    omega
  have hh : t.q*((d-e)*b.low) ≤ t.q*((d+e)*b.high) := by
    rw [← Nat.mul_assoc,← Nat.mul_assoc]
    exact Nat.le_trans (Nat.mul_le_mul_right _ left)
      (Nat.le_trans (by rw [Nat.mul_assoc, Nat.mul_assoc];exact Nat.mul_le_mul_left d fits)
        (Nat.mul_le_mul_right _ right))
  exact Nat.le_of_mul_le_mul_left hh qpos

theorem contained {r : Rules} {x : Item} {xs : Row} (ok : checked r (x::xs) = true)
    (a : Entry) (m : a ∈ entries (x::xs)) :
    x.n ≤ a.need ∧ a.lo ≤ a.hi ∧ a.lo ≤ x.suffix.low ∧ x.suffix.high ≤ a.hi := by
  induction xs generalizing x <;> (
    rw [checked] at ok
    simp only [Bool.and_eq_true] at ok
    rcases ok with ⟨⟨⟨⟨⟨here,span⟩,next⟩,selfGood⟩,allGood⟩,tail⟩
    simp only [entries,List.flatMap_cons,List.mem_append,List.mem_map] at m
    rcases m with ⟨b,inB,rfl⟩|remaining
    · have H := List.all_eq_true.mp here b inB
      simp only [inside,Bool.and_eq_true,decide_eq_true_eq] at H span
      simp only [Nat.le_refl,true_and]
      exact ⟨H.1,Nat.le_trans H.2.1 span.1,Nat.le_trans span.2 H.2.2⟩
  )
  · simp at remaining
  · rename_i y ys ih
    simp only [link,inside,Bool.and_eq_true,decide_eq_true_eq] at next
    obtain ⟨n,b,g,h⟩ := ih tail (by simpa only [entries,List.flatMap_cons,List.mem_append,List.mem_map] using remaining)
    exact ⟨Nat.le_trans (Nat.le_of_lt next.1) n,b,
        Nat.le_trans g next.2.1,Nat.le_trans next.2.2 h⟩

theorem prices {r : Rules} {c e d : Nat} {l : Row}
    (goal : demand r c e d) (ok : checked r l = true) :
    ∃ g : Nat → Nat, ∀ a ∈ entries l, a.lo ≤ a.hi ∧
     a.lo ≤ g (min c a.need) ∧ (d-e)*g (min c a.need) ≤ (d+e)*a.hi := by
  induction l with
  | nil => exact ⟨fun _ => 0,by simp [entries]⟩
  | cons x xs ih =>
    have src := ok
    rw [checked] at ok
    simp only [Bool.and_eq_true] at ok
    rcases ok with ⟨⟨⟨⟨⟨here,span⟩,next⟩,alone⟩,all⟩,tail⟩
    by_cases saturates : c ≤ x.n
    · refine ⟨fun _ => x.suffix.low,fun a ha => ?_⟩
      obtain ⟨_,h,l,u⟩ := contained src a ha
      exact ⟨h,l,Nat.le_trans (afford goal all (by omega)) (Nat.mul_le_mul_left _ u)⟩
    obtain ⟨f,cost⟩ := ih tail
    refine ⟨fun i => if i=x.n then x.self.low else f i,fun a ha => ?_⟩
    rw [entries,List.flatMap_cons,List.mem_append] at ha
    rcases ha with head|rest
    · obtain ⟨b,hb,rfl⟩ := List.mem_map.mp head
      have vx := List.all_eq_true.mp here b hb
      simp only [Bool.and_eq_true,inside,decide_eq_true_eq] at vx
      simp only [Nat.min_eq_right (by omega : x.n ≤ c),ite_true]
      exact ⟨vx.1,vx.2.1,Nat.le_trans (afford goal alone (.inl rfl))
        (Nat.mul_le_mul_left _ vx.2.2)⟩
    · have u : x.n < a.need := by
        cases xs with
        | nil => simp at rest
        | cons y ys =>
          simp only [link, Bool.and_eq_true,decide_eq_true_eq] at next
          exact Nat.lt_of_lt_of_le next.1 (contained tail a rest).1
      simp only [ite_eq_right (by omega : min c a.need ≠ x.n)]
      exact cost _ rest

theorem upper {rules : Rules} {c e d : Nat} (pos : 0 < d)
    (goal : demand rules c e d) {l : Row} (ok : checked rules l = true) : fee l c e d := by
  obtain ⟨f,h⟩ := prices goal ok
  refine ⟨fun i => (d-e)*f i,d,pos,fun a ha => ?_⟩
  obtain ⟨range,lo,hi⟩ := h _ ha
  let x := f (min c a.need)
  let y := min a.hi x
  have le : a.lo ≤ y := Nat.le_min.mpr ⟨range,lo⟩
  have lower : (d-e)*y ≤ (d-e)*x := Nat.mul_le_mul_left _ (Nat.min_le_right _ _)
  have upper : (d-e)*x ≤ (d+e)*y := by
    unfold y
    by_cases h' : a.hi ≤ x
    · rw [Nat.min_eq_left h'];exact hi
    · rw [Nat.min_eq_right (by omega)];exact Nat.mul_le_mul_right _ (by omega)
  exact ⟨y,le,Nat.min_le_left _ _,weaken (Nat.le_refl _) lower upper⟩

theorem lower {c e d : Nat} {l : Row} (ok : fee l c e d) {a b : Entry}
    (ha : a ∈ entries l) (hb : b ∈ entries l) (merge : min c a.need = min c b.need) :
    (d-e)*a.lo ≤ (d+e)*b.hi := by
  obtain ⟨_,_,pos,cost⟩ := ok
  obtain ⟨x,lo,_,lx,_⟩ := cost _ ha
  obtain ⟨y,_,hi,_,hy⟩ := cost _ hb
  rw [merge] at lx
  have k : (d-e)*x ≤ (d+e)*y := Nat.le_of_mul_le_mul_left (Nat.le_trans lx hy) pos
  exact Nat.le_trans (Nat.mul_le_mul_left _ lo) (Nat.le_trans k (Nat.mul_le_mul_left _ hi))

theorem enough {rules : Rules} {c e d : Nat} {ws : List Row}
    (ok : (ws.all (checked rules)) = true) (pos : 0 < d) (goal : demand rules c e d) :
    admit ws c e d :=
  fun row h => upper pos goal (List.all_eq_true.mp ok row h)

theorem together {xs ys : List Row} {c e d : Nat}
    (a : admit xs c e d) (b : admit ys c e d) : admit (xs++ys) c e d := by
  intro x h
  rcases List.mem_append.mp h with s|s
  · exact a x s
  · exact b x s

#print axioms upper
#print axioms lower
#print axioms enough
#print axioms afford
#print axioms contained
end Retained.Clip

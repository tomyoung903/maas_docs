import Std
namespace Forecast
set_option maxHeartbeats 1500000
-- Costs at one position, after widening for the clock and timing error.
structure Row where
  a : Int
  b : Int
  c : Int
  d : Int
def lo (r : Row) := r.a-r.d
def hi (r : Row) := r.b-r.c

def shared (free : Bool) (rs : List Row) : Prop :=
  ∃ x y : Int, 0 ≤ x ∧ 0 ≤ y ∧ (free = false → x = 0 ∧ y = 0) ∧
    ∀ r ∈ rs, ∃ t : Int, r.a+x ≤ t ∧ t ≤ r.b+x ∧ r.c+y ≤ t ∧ t ≤ r.d+y

def fits (free : Bool) (rs : List Row) (z : Int) : Prop :=
  (free = false → z = 0) ∧
  ∀ r ∈ rs, r.a ≤ r.b ∧ r.c ≤ r.d ∧ lo r ≤ z ∧ z ≤ hi r

theorem intersection (f : Bool) (rs : List Row) :
    shared f rs ↔ ∃ z : Int, fits f rs z := by
  constructor
  · rintro ⟨x,y,_,_,h,p⟩
    refine ⟨y-x,fun hf => by obtain ⟨rfl,rfl⟩ := h hf;omega,?_⟩
    intro r m
    obtain ⟨t,_,_,_,_⟩ := p r m
    unfold lo hi
    omega
  · rintro ⟨z,h,p⟩
    refine ⟨max 0 (-z),max 0 z,by omega,by omega,fun hf => by have := h hf;omega,?_⟩
    intro r m
    have q := p r m
    unfold lo hi at q
    exact ⟨max (r.a+max 0 (-z)) (r.c+max 0 z),by omega⟩

def top (v : Int) : List Row → Int
  | [] => v
  | r::rs => max (lo r) (top v rs)
theorem leTop (v b : Int) (rs : List Row) :
    top v rs ≤ b ↔ v ≤ b ∧ ∀ r ∈ rs, lo r ≤ b := by
  induction rs with
  | nil => simp [top]
  | cons r t ih =>
    simp only [top,Int.max_le,ih,List.forall_mem_cons]
    exact ⟨fun h => ⟨h.2.1,h.1,h.2.2⟩,fun h => ⟨h.2.1,h.1,h.2.2⟩⟩

def chosen : Bool → List Row → Int
  | false, _ => 0
  | true, [] => 0
  | true, r::rs => top (lo r) rs

theorem complete {f : Bool} {rs : List Row} {z : Int} (p : fits f rs z) :
    fits f rs (chosen f rs) := by
  cases f with
  | false =>
    have h := p.1 rfl
    subst z
    exact p
  | true =>
    refine ⟨by simp,?_⟩
    cases rs with
    | nil => simp
    | cons r rs =>
      have high := (leTop (lo r) z rs).mpr
        ⟨(p.2 r (by simp)).2.2.1,fun x m => (p.2 x (by simp [m])).2.2.1⟩
      have q := (leTop (lo r) (top (lo r) rs) rs).mp (Int.le_refl _)
      intro x m
      obtain ⟨a,b,_,g⟩ := p.2 x m
      refine ⟨a,b,?_,Int.le_trans high g⟩
      rcases List.mem_cons.mp m with rfl | h
      · exact q.1
      · exact q.2 _ h

def overlap (f : Bool) (rs : List Row) : Bool :=
  let z := chosen f rs
  rs.all fun r => decide (r.a ≤ r.b ∧ r.c ≤ r.d ∧ lo r ≤ z ∧ z ≤ hi r)
theorem correct (f : Bool) (rs : List Row) :
    overlap f rs = true ↔ shared f rs := by
  rw [intersection]
  simp only [overlap,List.all_eq_true,decide_eq_true_eq]
  exact ⟨fun h => ⟨chosen f rs,fun hf => by simp [hf,chosen],h⟩,fun ⟨_,p⟩ => (complete p).2⟩
#print axioms correct
end Forecast

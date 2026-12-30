import PhaseBalance
/-!
Compress the completion history of a single generation to a timestamp.
All contributions due at one tick are visible before testing that tick.
This is a statement about scheduled effects. It makes no prediction
about the delay between a memory issue and its actual completion.
-/
namespace PhaseClock
open PhaseBalance
structure Timed where
  atTick : Nat
  operation : Op
  deriving Repr
abbrev Trace := List Timed
def ops (z : Trace) := z.map Timed.operation
def seen (z : Trace) (t : Nat) := ops (z.filter fun e => e.atTick ≤ t)
def later (z : Trace) (t : Nat) := ops (z.filter fun e => t < e.atTick)
def limit : Trace → Nat
  | [] => 0
  | e::r => max e.atTick (limit r)
def covered (z : Trace) :=
  ∀ x ∈ z, 0 < x.operation.expect → ∃ y ∈ z,
    x.atTick ≤ y.atTick ∧ 0 < y.operation.arrive

theorem split_totals (z : Trace) (t : Nat) :
    count (ops z) = count (seen z t) + count (later z t) ∧
    billed (ops z) = billed (seen z t) + billed (later z t) ∧
    paid (ops z) = paid (seen z t) + paid (later z t) := by
  induction z with
  | nil => simp [ops,seen,later,count,billed,paid]
  | cons x xs ih =>
    by_cases h : x.atTick ≤ t
    · have q : ¬ t < x.atTick := by omega
      simp [seen,later,ops,count,billed,paid,h,q] at ih ⊢
      omega
    · have q : t < x.atTick := by omega
      simp [seen,later,ops,count,billed,paid,h,q] at ih ⊢
      omega

theorem stays (z : Trace) (t : Nat) (h : covered z) :
    reserved (later z t) := by
  apply reservation
  intro a mem pos
  obtain ⟨x,hx,rfl⟩ := List.mem_map.mp mem
  obtain ⟨xmem,xt⟩ := List.mem_filter.mp hx
  obtain ⟨y,hy,ordered,present⟩ := h x xmem pos
  have ht : t < y.atTick := by
    have := of_decide_eq_true xt
    omega
  exact ⟨y.operation,List.mem_map.mpr ⟨y,List.mem_filter.mpr
      ⟨hy,decide_eq_true ht⟩,rfl⟩,present⟩

theorem empty (z : Trace) (t : Nat) : later z t = [] ↔ limit z ≤ t := by
  induction z with
  | nil => simp [later,ops,limit]
  | cons x xs ih =>
    by_cases h : t < x.atTick
    · simp [later,ops,h,limit]
      omega
    · have q : x.atTick ≤ t := by omega
      rw [limit,show max x.atTick (limit xs) ≤ t ↔ limit xs ≤ t by omega]
      simpa [later,ops,h,q] using ih

theorem release {z : Trace} {n} (full : opens n (ops z))
    (pos : nontrivial (ops z)) (h : covered z) (t : Nat) :
    opens n (seen z t) ↔ limit z ≤ t := by
  have valid : opens n (seen z t ++ later z t) := by
    have := totals (seen z t) (later z t)
    have := split_totals z t
    unfold opens tx at *
    omega
  have rest : nontrivial (later z t) := by
    intro a ha
    obtain ⟨x,hx,rfl⟩ := List.mem_map.mp ha
    exact pos x.operation (List.mem_map.mpr ⟨x,(List.mem_filter.mp hx).1,rfl⟩)
  exact (last valid rest (stays z t h)).trans (empty z t)

theorem earliest {z : Trace} {n} (full : opens n (ops z))
    (pos : nontrivial (ops z)) (h : covered z) (r t : Nat) :
    r ≤ t ∧ opens n (seen z t) ↔ max r (limit z) ≤ t := by
  rw [release full pos h]
  omega
#print axioms release
#print axioms earliest
end PhaseClock

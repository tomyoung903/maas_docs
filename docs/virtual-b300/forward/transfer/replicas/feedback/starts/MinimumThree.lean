import Intervals
namespace LaunchState.Panel
set_option maxHeartbeats 1700000

structure Range where
  l : Int
  h : Int

def inside (a : Range) (x : Int) := a.l ≤ x ∧ x ≤ a.h
def valid (a : Range) := 0 ≤ a.l ∧ a.l ≤ a.h
def meet (a b : Range) := a.l ≤ b.h ∧ b.l ≤ a.h
instance (a b : Range) : Decidable (meet a b) := by unfold meet;infer_instance

def size (a b c : Range) :=
  if meet a b ∧ meet a c ∧ meet b c then 1 else
  if meet a c ∨ meet b c then 2 else 3

def fit (a b c : Range) (k : Nat) :=
  ∃ m : Machine Nat, ∃ x, x < k ∧ m.step x < k ∧ m.step (m.step x) < k ∧
    inside a (m.cost x) ∧ inside b (m.cost (m.step x)) ∧ inside c (m.cost (m.step (m.step x)))

theorem intersects {a b : Range} {u v : Int} (p : inside a u) (q : inside b v)
    (e : u = v) : meet a b := by
  unfold inside meet at *
  omega

theorem least (a b c : Range) (k : Nat) (ok : fit a b c k) :
    size a b c ≤ k := by
  obtain ⟨m,x,x0,x1,x2,h,j,r⟩ := ok
  have t0 (e : x = m.step x) := intersects h j (congrArg m.cost e)
  have t1 (e : x = m.step (m.step x)) := intersects h r (congrArg m.cost e)
  have t2 (e : m.step x = m.step (m.step x)) := intersects j r (congrArg m.cost e)
  have sync (e : x = m.step x) : m.step x = m.step (m.step x) := congrArg m.step e
  unfold size
  split
  · omega
  split
  · by_cases z : 2 ≤ k
    · exact z
    · have u := t0 (by omega); have v := t1 (by omega); have w := t2 (by omega)
      exact absurd (And.intro u (And.intro v w)) (by assumption)
  · rename_i impossible
    by_cases z : 3 ≤ k
    · exact z
    · have r0 : x ≠ m.step (m.step x) := fun e => impossible (Or.inl (t1 e))
      have r1 : m.step x ≠ m.step (m.step x) := fun e => impossible (Or.inr (t2 e))
      have r2 : x ≠ m.step x := fun e => r1 (sync e)
      omega

theorem existsOfValid (a b c : Range) (ha : valid a) (hb : valid b) (hc : valid c) :
    fit a b c (size a b c) := by
  unfold valid at *
  unfold size
  split
  next h =>
    rcases h with ⟨h1,h2,h3⟩
    unfold meet at *
    exact ⟨⟨fun _ => 0,fun _ => max a.l (max b.l c.l)⟩,0,by simp only [inside];omega⟩
  split
  next h =>
    rcases h with h|h
    · unfold meet at *
      exact ⟨⟨fun t => if t = 0 then 1 else 0,fun t => if t = 0 then max a.l c.l else b.l⟩,0,
        by simp [inside];omega⟩
    · unfold meet at *
      exact ⟨⟨fun _ => 1,fun t => if t = 0 then a.l else max b.l c.l⟩,0,
        by simp [inside];omega⟩
  · exact ⟨⟨fun t => min 2 (t+1),fun t => if t = 0 then a.l else if t = 1 then b.l else c.l⟩,
      0,by simp [inside];omega⟩

#print axioms least
#print axioms existsOfValid
end LaunchState.Panel

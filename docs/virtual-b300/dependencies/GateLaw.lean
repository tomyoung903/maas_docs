import CompiledFields
/-! Completeness for one ordered stream. No assumption about how a resource
allocator chooses among legal clocks. The gate relation can be arbitrary.
Each opcode class may have a finite result ceiling, a finite bound on decreases
in result time across occurrences, both, or neither. -/
namespace GateLaw
open CompiledRead
structure Stream where
  size : Nat
  base : Nat → Nat
  mono : ∀ a b, a ≤ b → base a ≤ base b
  key : Nat → Nat
  gate : Nat → Nat → Prop

structure Limits where
  cap : Nat → Option Nat
  drop : Nat → Option Nat

def Allowed (v : Stream) (q : Limits) (d : Work) :=
  (∀ i, i < v.size → ∀ c, q.cap (v.key i) = some c → d i ≤ c) ∧
  (∀ i s, i < s → s < v.size → v.key i = v.key s →
     ∀ b, q.drop (v.key i) = some b → d i ≤ d s + b)

def Legal (v : Stream) (t : Clock) (d : Work) :=
  (∀ i j, i ≤ j → j < v.size → t i + v.base j ≤ t j + v.base i) ∧
  (∀ i u, i < u → u < v.size → v.gate i u → t i + d i ≤ t u)

def Guarantees (v : Stream) (q : Limits) (i j : Nat) :=
  ∀ t d, Legal v t d → Allowed v q d → t i + d i ≤ t j

def Own (v : Stream) (i j : Nat) :=
  ∃ u, i < u ∧ u ≤ j ∧ v.gate i u
def Short (v : Stream) (q : Limits) (i j : Nat) :=
  ∃ c, q.cap (v.key i) = some c ∧ c + v.base i ≤ v.base j
def Proxy (v : Stream) (q : Limits) (i j : Nat) :=
  ∃ s u b, i < s ∧ s < u ∧ u ≤ j ∧ v.key s = v.key i ∧ v.gate s u ∧
    q.drop (v.key i) = some b ∧ b + v.base i + v.base u ≤ v.base s + v.base j

def Test (v : Stream) (q : Limits) (i j : Nat) :=
  Own v i j ∨ Short v q i j ∨ Proxy v q i j

theorem sufficient (v : Stream) (q : Limits) (i j : Nat) (lt : i < j)
    (lim : j < v.size) (pass : Test v q i j) : Guarantees v q i j := by
  intro t d l a
  rcases pass with ⟨u,h,e,g⟩|⟨c,cap,bound⟩|⟨s,u,b,x,y,z,same,g,drop,slack⟩
  · have p := l.2 i u h (by omega) g
    have p1 := l.1 u j e lim
    have p2 := v.mono u j e
    omega
  · have p := a.1 i (by omega) c cap
    have p1 := l.1 i j (by omega) lim
    omega
  · have p := l.2 s u y (by omega) g
    have p1 := l.1 u j z lim
    have p2 := l.1 i s (by omega) (by omega)
    have p3 := a.2 i s x (by omega) same.symm b drop
    omega

/-- Return the smallest producer delay that could miss at the minimum gaps.
Other occurrences of this kind are made as fast as allowed. -/
def need (v : Stream) (i j : Nat) := v.base j - v.base i + 1
def following (v : Stream) (q : Limits) (i j : Nat) :=
  need v i j - (q.drop (v.key i)).getD (need v i j)
def costs (v : Stream) (q : Limits) (i j : Nat) (s : Nat) : Nat :=
  if s = i then need v i j
  else if i < s ∧ v.key s = v.key i then following v q i j else 0
def clock (v : Stream) (i j : Nat) (s : Nat) :=
  v.base s + (s-j) * need v i j

theorem cheap (v : Stream) (q : Limits) (i j s : Nat) :
    costs v q i j s ≤ need v i j := by
  unfold costs following
  split <;> try split
  all_goals omega

theorem obeys (v : Stream) (q : Limits) (i j : Nat)
    (lt : i < j) (no : ¬ Short v q i j) : Allowed v q (costs v q i j) := by
  constructor
  · intro s _ c bound
    by_cases h : v.key s = v.key i
    · rw [h] at bound
      have high : ¬ (c + v.base i ≤ v.base j) := fun le => no ⟨c,bound,le⟩
      have min := v.mono i j (by omega)
      apply Nat.le_trans (cheap _ _ _ _ _)
      unfold need
      omega
    · have ne : s ≠ i := by rintro rfl;exact h rfl
      simp [costs,h,ne]
  · intro a s lt _ same b bound
    by_cases z : a = i
    · subst a
      simp [costs,show s ≠ i by omega,lt,same.symm,following,bound]
      omega
    · by_cases h : i < a ∧ v.key a = v.key i
      · have x : i < s := by omega
        have y : v.key s = v.key i := same.symm.trans h.2
        simp [costs,z,h,x,show s ≠ i by omega,y]
      · rw [show costs v q i j a = 0 by simp [costs,z,h]]
        omega

theorem outside (v : Stream) (q : Limits) (i j s u : Nat)
    (lt : s < u) (after : j < u) :
    clock v i j s + costs v q i j s ≤ clock v i j u := by
  have m := v.mono s u (by omega)
  have high := cheap v q i j s
  have r := Nat.mul_le_mul_right (need v i j) (show s-j+1 ≤ u-j by omega)
  rw [Nat.succ_mul] at r
  unfold clock
  omega

theorem running (v : Stream) (q : Limits) (i j : Nat) (lt : i < j)
    (noneOwn : ¬ Own v i j) (noneProxy : ¬ Proxy v q i j) :
    Legal v (clock v i j) (costs v q i j) := by
  constructor
  · intro a b h _
    have adj := Nat.mul_le_mul_right (need v i j) (show a-j ≤ b-j by omega)
    unfold clock
    omega
  · intro s u su _ gate
    by_cases after : j < u
    · exact outside _ _ _ _ _ _ su after
    have m := v.mono s u (by omega)
    have h1 : s - j = 0 := by omega
    have h2 : u - j = 0 := by omega
    simp only [clock,h1,h2,Nat.zero_mul,Nat.add_zero]
    unfold costs
    split
    · rename_i h
      subst s
      exact (noneOwn ⟨u,su,by omega,gate⟩).elim
    · split
      · rename_i pre
        obtain ⟨x,same⟩ := pre
        unfold following
        cases lab : q.drop (v.key i) with
        | none => simp; exact m
        | some b =>
          have miss : ¬ (b + v.base i + v.base u ≤ v.base s + v.base j) :=
            fun h => noneProxy ⟨s,u,b,x,su,by omega,same,gate,lab,h⟩
          have m1 := v.mono i j (by omega)
          simp only [Option.getD_some,need]
          omega
      · omega

theorem complete (v : Stream) (q : Limits) (i j : Nat) (lt : i < j)
    (lim : j < v.size) : Guarantees v q i j ↔ Test v q i j := by
  refine ⟨?_,sufficient v q i j lt lim⟩
  intro h
  by_cases yes : Test v q i j
  · exact yes
  have a : ¬ Own v i j := fun g => yes (Or.inl g)
  have b : ¬ Short v q i j := fun g => yes (Or.inr (Or.inl g))
  have c : ¬ Proxy v q i j := fun g => yes (Or.inr (Or.inr g))
  have bad := h _ _ (running _ _ _ _ lt a c) (obeys _ _ _ _ lt b)
  have hi : i-j = 0 := by omega
  simp only [clock,costs,hi,Nat.sub_self,Nat.zero_mul,Nat.add_zero,
    ite_true,need] at bad
  omega

#print axioms complete
end GateLaw

/-!
Exact integer deadlines for a grid with at most one four-warp block per SM.
Time is normalized at the first store of the first block. The particular
service model, instruction profile and dispatch are conditional inputs.
-/
namespace SmallGrid
set_option maxHeartbeats 2000000
set_option maxRecDepth 64000

def D : Nat := 1077046875
def L : Nat := 48719232
def H : Nat := 146050000

def up (x : Nat) := (x + D - 1) / D
theorem testUp (x t : Nat) : up x ≤ t ↔ x ≤ t * D := by
  unfold up D
  omega

inductive Profile where
  | even
  | split
  | wide
  | compact
  deriving BEq, DecidableEq, Repr

def second : Profile → Nat
  | .even => 4
  | .split => 12
  | .wide => 8
  | .compact => 8

def third : Profile → Nat
  | .even => 8
  | .split => 16
  | .wide => 16
  | .compact => 12

def fourth : Profile → Nat
  | .even => 12
  | .split => 20
  | .wide => 20
  | .compact => 16

def band (n t a : Nat) := n - 4 * (t - a)

def left (p : Profile) (n t : Nat) :=
  band n t 0 + band n t (second p) + band n t (third p) + band n t (fourth p)

def raw (p : Profile) (n t : Nat) := t*D + L + H*left p n t
def endTick (p : Profile) (n : Nat) := fourth p + (n-1)/4
def localEnd (p : Profile) (n : Nat) := endTick p n + 4
def peak (p : Profile) (n : Nat) := second p*D + L + H*(3*n+(n-4*second p))
def shortClock (p : Profile) (n : Nat) := max (localEnd p n) (up (peak p n))

def ticksOK (n : Nat) : Prop := 1 ≤ n ∧ n ≤ 148

theorem countAtSecond (p : Profile) (n : Nat) : raw p n (second p) = peak p n := by
  unfold raw peak
  suffices h : left p n (second p) = 3*n+(n-4*second p) by rw [h]
  cases p <;> simp [left,band,second,third,fourth] <;> omega

theorem beforeEnd (p : Profile) (n : Nat) : second p ≤ endTick p n := by
  cases p <;> simp [second,endTick,fourth] <;> omega

def goodRow (p : Profile) (n : Nat) : Bool :=
  let limit := shortClock p n * D
  (List.range (endTick p n+1)).all fun t => decide (raw p n t ≤ limit)

def allRows (p : Profile) : Bool :=
  (List.range 148).all fun i => goodRow p (i+1)

theorem regular : allRows .even = true := by decide +kernel
theorem staggered : allRows .split = true := by decide +kernel
theorem spaced : allRows .wide = true := by decide +kernel
theorem short : allRows .compact = true := by decide +kernel

theorem certificate (p : Profile) : allRows p = true := by
  cases p
  · exact regular
  · exact staggered
  · exact spaced
  · exact short

theorem sufficesAll {n : Nat} (hn : ticksOK n) (p : Profile) {t : Nat}
    (ht : t ≤ endTick p n) : raw p n t ≤ shortClock p n * D := by
  unfold ticksOK at hn
  have ok := List.all_eq_true.mp (certificate p) (n-1) (List.mem_range.mpr (by omega))
  rw [Nat.sub_add_cancel hn.1] at ok
  exact of_decide_eq_true (List.all_eq_true.mp ok t (List.mem_range.mpr (by omega)))

def test (p : Profile) (n : Nat) (S : Nat → Prop) (T : Nat) :=
  localEnd p n ≤ T ∧ ∀ t, t ≤ endTick p n → S t → raw p n t ≤ T*D

theorem once {n : Nat} (hn : ticksOK n) (p : Profile) (S : Nat → Prop)
    (hs : S (second p)) (T : Nat) : test p n S T ↔ shortClock p n ≤ T := by
  constructor
  · intro h
    have e := h.2 _ (beforeEnd p n) hs
    rw [countAtSecond] at e
    have f := h.1
    have r := (testUp _ _).mpr e
    unfold shortClock
    omega
  · intro h
    refine ⟨Nat.le_trans (Nat.le_max_left _ _) h,?_⟩
    intro t ht _
    exact Nat.le_trans (sufficesAll hn p ht) (Nat.mul_le_mul_right D h)

def witness : Profile → Nat
  | .even => 52
  | .split => 71
  | .wide => 67
  | .compact => 56

def strict (p : Profile) :=
  let n := witness p
  let T := shortClock p n - 1
  decide (1 ≤ n ∧ n ≤ 148 ∧ localEnd p n ≤ T ∧ T < shortClock p n) &&
  (List.range (endTick p n+1)).all fun t =>
    decide (t ≠ second p → raw p n t ≤ T*D)

theorem examples (p : Profile) : strict p = true := by cases p <;> decide +kernel

def exactFor (p : Profile) (S : Nat → Prop) :=
  ∀ n, ticksOK n → ∀ T, test p n S T ↔ shortClock p n ≤ T

theorem least (p : Profile) (S : Nat → Prop) :
    exactFor p S ↔ S (second p) := by
  constructor
  · intro h
    apply Classical.byContradiction
    intro no
    have x := examples p
    simp only [strict,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true,List.mem_range] at x
    have low : ticksOK (witness p) := ⟨x.1.1,x.1.2.1⟩
    have e := (h _ low (shortClock p (witness p)-1)).mp
    apply (Nat.not_le.mpr x.1.2.2.2)
    apply e
    refine ⟨x.1.2.2.1,?_⟩
    intro t ht y
    apply x.2 t (by omega)
    intro z
    rw [z] at y
    exact no y
  · exact fun hs _ hn => once hn p S hs

theorem joint (S : Nat → Prop) :
    (∀ p, exactFor p S) ↔ S 4 ∧ S 8 ∧ S 12 := by
  constructor
  · intro h
    exact ⟨(least .even S).mp (h _),(least .wide S).mp (h _),(least .split S).mp (h _)⟩
  · rintro ⟨a,b,c⟩ p
    apply (least p S).mpr
    cases p
    · exact a
    · exact c
    · exact b
    · exact b

#print axioms once
#print axioms least
#print axioms joint
end SmallGrid

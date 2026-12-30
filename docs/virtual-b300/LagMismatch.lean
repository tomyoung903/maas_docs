import LagCaps

/-!
Hold the code, resources and serial wave boundaries fixed. Allow any
ready-first small schedule, even deliberate stalls on the large run,
and a separate delay for every read. All comparisons are exact.
Only the final application uses measurements.
-/
namespace Fabric.Spread
open Response Audit

structure Pair (lo hi a b : Nat) : Prop where
  small : completes true Plan26W0.launch Plan26W0.init lo hi a
  large : ∃ now, Mul.launch now lo hi b

variable {a b lo hi u v d x y r : Nat}

theorem split (h : Pair lo hi a b) :
    a + 5805 ≤ b + (hi-lo) ∧
    a + 6100 ≤ b + hi ∧ a + 3879 + 3*lo ≤ b + hi := by
  obtain ⟨_,lg⟩ := h.large
  have low := Mul.envelope lg
  have high := Plan26W0.upperDelay h.small
  omega

/-- A bound on the difference. Equality here concerns the bound,
    not whether a pair of grant histories can attain it. -/
def curve (l : Nat) := 2*max 2940 (1977+l) + max 936 (641+l) - (716+l)
theorem floorCurve (h : Pair lo hi a b) : a + curve lo ≤ b + (hi-lo) := by
  obtain ⟨_,lg⟩ := h.large
  have l := Mul.necessary lg
  have s := Plan26W0.upperDelay h.small
  unfold curve
  omega
theorem minimum (l : Nat) : 5805 ≤ curve l ∧
    (curve l = 5805 ↔ 295 ≤ l ∧ l ≤ 963) ∧
    (l ≤ 295 → curve l + l = 6100) ∧
    (963 ≤ l → curve l = 3879+2*l) := by
  unfold curve
  omega

/-- Predictions are x/d and y/d ns, before any rounding. An external
    additive cost is allowed to be larger on the large input. -/
def raw (a b d x y : Nat) : Prop :=
  0 < d ∧ 254*x + 125*b*d ≤ 254*y + 125*a*d

/-- Same definition with the simulator's tick-to-ns rounding. -/
def clock (a b d x y : Nat) : Prop :=
  0 < d ∧ x + Mul.chip.ns b*d ≤ y + Mul.chip.ns a*d

theorem raw_covers {f g : Nat} (h : 0 < d) (o : f ≤ g)
    (s : 254*x = 125*a*d+f) (l : 254*y = 125*b*d+g) : raw a b d x y := by
  unfold raw; omega

theorem clock_covers {f g : Nat} (h : 0 < d) (o : f ≤ g)
    (s : x = Mul.chip.ns a*d+f) (l : y = Mul.chip.ns b*d+g) : clock a b d x y := by
  unfold clock; omega

theorem raw_gap {n : Nat} (h : a+n ≤ b) (z : raw a b d x y) :
    254*x + 125*n*d ≤ 254*y := by
  have t := Nat.mul_le_mul_right d h
  obtain ⟨_,p⟩ := z
  simp only [Nat.add_mul,Nat.mul_assoc] at t p ⊢
  omega

theorem clock_gap {n : Nat} (h : a+n ≤ b) (z : clock a b d x y) :
    x + (n*125/254)*d ≤ y := by
  have f : Mul.chip.ns a + n*125/254 ≤ Mul.chip.ns b := by
    unfold Mul.chip
    rw [clock_2032,clock_2032]
    unfold ceilD
    omega
  have t := Nat.mul_le_mul_right d f
  rw [Nat.add_mul] at t
  obtain ⟨_,p⟩ := z
  omega

def misses (u v d x y num den : Nat) : Prop :=
  den*x ≤ (den-num)*(u*d) ∨ (den+num)*(v*d) ≤ den*y

theorem fixed_raw (h : Pair lo lo a b) (z : raw a b d x y) :
    misses 1312 3552 d x y 156665 1235456 := by
  have t := raw_gap (n:=5805) (by have := split h;omega) z
  unfold misses
  omega

theorem fixed_clock (h : Pair lo lo a b) (z : clock a b d x y) :
    misses 1312 3552 d x y 616 4864 := by
  have t := clock_gap (n:=5805) (by have := split h;omega) z
  change x + 2856*d ≤ y at t
  unfold misses
  omega

/-- Two one-sided constraints implied by relative errors at most r percent.
    No restriction on the other two sides is used in the proof. -/
def target (u v r d x y : Nat) : Prop :=
  (100-r)*(u*d) ≤ 100*x ∧ 100*y ≤ (100+r)*(v*d)

theorem raw_need {w : Nat} (h : Pair lo hi a b)
    (z : raw a b d x y) (t : target u v r d x y)
    (gap : 254*(100+r)*v + 12500*w < 254*(100-r)*u + 12500*5805) :
    w < hi-lo := by
  apply Classical.byContradiction
  intro bad
  have f := split h
  have s := Nat.mul_le_mul_right d (show a+5805 ≤ b+w by omega)
  have t' := Nat.mul_lt_mul_of_pos_right gap z.1
  obtain ⟨_,k⟩ := z
  unfold target at t
  simp only [Nat.add_mul,Nat.mul_assoc] at s t' k t
  omega

theorem clock_need {w : Nat} (h : Pair lo hi a b)
    (z : clock a b d x y) (t : target u v r d x y)
    (enough : w ≤ 5805) (gap : (100+r)*v < (100-r)*u + 100*((5805-w)*125/254)) :
    w < hi-lo := by
  apply Classical.byContradiction
  intro bad
  have f := split h
  have s := clock_gap (n:=5805-w) (by omega) z
  have t' := Nat.mul_lt_mul_of_pos_right gap z.1
  unfold target at t
  simp only [Nat.add_mul,Nat.mul_assoc] at t' t
  omega

theorem raw_widths (h : Pair lo hi a b) (z : raw a b d x y) :
    (target 1312 3552 0 d x y → 1254 ≤ hi-lo) ∧
    (target 1312 3552 3 d x y → 957 ≤ hi-lo) ∧
    (target 1312 3552 5 d x y → 760 ≤ hi-lo) ∧
    (target 1312 3552 10 d x y → 265 ≤ hi-lo) := by
  exact ⟨fun t => raw_need (w:=1253) h z t (by decide +kernel),
    fun t => raw_need (w:=956) h z t (by decide +kernel),
    fun t => raw_need (w:=759) h z t (by decide +kernel),
    fun t => raw_need (w:=264) h z t (by decide +kernel)⟩

theorem clock_widths (h : Pair lo hi a b) (z : clock a b d x y) :
    (target 1312 3552 0 d x y → 1252 ≤ hi-lo) ∧
    (target 1312 3552 3 d x y → 957 ≤ hi-lo) ∧
    (target 1312 3552 5 d x y → 758 ≤ hi-lo) ∧
    (target 1312 3552 10 d x y → 264 ≤ hi-lo) := by
  exact ⟨fun t => clock_need (w:=1251) h z t (by decide) (by decide +kernel),
    fun t => clock_need (w:=956) h z t (by decide) (by decide +kernel),
    fun t => clock_need (w:=757) h z t (by decide) (by decide +kernel),
    fun t => clock_need (w:=263) h z t (by decide) (by decide +kernel)⟩

/- The two frozen lists below have a separate data cross-check in verify.py. -/
def smallTimes : List Nat := [1312,1312,1280,1280,1312,1312,1312,1312,1280,1312,1312,1313,1313,1313,1312,1312,1312,1312,1312,1312,1312,1312,1312,1312,1312,1312,1344,1313,1344,1313,1312]
def largeTimes : List Nat := [3552,3520,3552,3520,3552,3552,3552,3552,3520,3552,3520,3520,3551,3520,3553,3552,3553,3520,3552,3552,3552,3552,3520,3520,3552,3520,3552,3552,3520,3520,3553]
def median31 (xs : List Nat) (m : Nat) : Prop :=
  xs.length = 31 ∧ 16 ≤ (xs.filter (· ≤ m)).length ∧ 16 ≤ (xs.filter (· ≥ m)).length

theorem data :
    median31 smallTimes 1312 ∧ median31 largeTimes 3552 ∧
    (∀ u ∈ smallTimes, 1280 ≤ u ∧ u ≤ 1344) ∧
    (∀ v ∈ largeTimes, 3520 ≤ v ∧ v ≤ 3553) := by
  unfold median31
  decide +kernel

theorem all_pairs_raw (h : Pair lo lo a b) (z : raw a b d x y)
    (sm : u ∈ smallTimes) (lg : v ∈ largeTimes) :
    misses u v d x y 148283 1227582 ∧ ¬ target u v 12 d x y := by
  have t := raw_gap (n:=5805) (by have := split h;omega) z
  have l := Nat.mul_le_mul_right d (data.2.2.1 _ sm).1
  have r := Nat.mul_le_mul_right d (data.2.2.2 _ lg).2
  have := z.1
  unfold misses target
  omega

theorem all_pairs_clock (h : Pair lo lo a b) (z : clock a b d x y)
    (sm : u ∈ smallTimes) (lg : v ∈ largeTimes) :
    misses u v d x y 583 4833 ∧ ¬ target u v 12 d x y := by
  have t := clock_gap (n:=5805) (by have := split h;omega) z
  change x + 2856*d ≤ y at t
  have l := Nat.mul_le_mul_right d (data.2.2.1 _ sm).1
  have r := Nat.mul_le_mul_right d (data.2.2.2 _ lg).2
  have := z.1
  unfold misses target
  omega

theorem all_widths (h : Pair lo hi a b)
    (sm : u ∈ smallTimes) (lg : v ∈ largeTimes) :
    (raw a b d x y → target u v 10 d x y → 205 ≤ hi-lo) ∧
    (clock a b d x y → target u v 10 d x y → 203 ≤ hi-lo) := by
  have l := (data.2.2.1 _ sm).1
  have r := (data.2.2.2 _ lg).2
  exact ⟨fun z t => raw_need (w:=204) h z t (by omega),
    fun z t => clock_need (w:=202) h z t (by decide) (by omega)⟩

theorem all_targets (h : Pair lo hi a b)
    (sm : u ∈ smallTimes) (lg : v ∈ largeTimes) :
    (raw a b d x y → target u v 0 d x y → 1187 ≤ hi-lo) ∧
    (raw a b d x y → target u v 3 d x y → 892 ≤ hi-lo) ∧
    (raw a b d x y → target u v 5 d x y → 696 ≤ hi-lo) ∧
    (raw a b d x y → target u v 10 d x y → 205 ≤ hi-lo) ∧
    (clock a b d x y → target u v 0 d x y → 1185 ≤ hi-lo) ∧
    (clock a b d x y → target u v 3 d x y → 892 ≤ hi-lo) ∧
    (clock a b d x y → target u v 5 d x y → 695 ≤ hi-lo) ∧
    (clock a b d x y → target u v 10 d x y → 203 ≤ hi-lo) := by
  have l := (data.2.2.1 _ sm).1
  have r := (data.2.2.2 _ lg).2
  exact ⟨fun z t => raw_need (w:=1186) h z t (by omega),
    fun z t => raw_need (w:=891) h z t (by omega),
    fun z t => raw_need (w:=695) h z t (by omega),
    fun z t => raw_need (w:=204) h z t (by omega),
    fun z t => clock_need (w:=1184) h z t (by decide) (by omega),
    fun z t => clock_need (w:=891) h z t (by decide) (by omega),
    fun z t => clock_need (w:=694) h z t (by decide) (by omega),
    fun z t => clock_need (w:=202) h z t (by decide) (by omega)⟩

#print axioms floorCurve
#print axioms minimum
#print axioms all_targets
#print axioms fixed_raw
#print axioms fixed_clock
#print axioms raw_widths
#print axioms clock_widths
#print axioms all_pairs_raw
#print axioms all_pairs_clock
#print axioms all_widths
end Fabric.Spread

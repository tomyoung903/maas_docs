import Std
/-!
On a finite record, ignoring a bit can force two forecasts to be equal.
Each measurement is either a point or an interval. We allow a different
function per group of measurements, any nonnegative rational value for
each distinct masked input, and no smoothness assumptions. This defines a
lower bound on the error of any clock with that information. It is a test
of representability. It does not train a predictor.
-/
namespace MaskCut

structure Band where
  key : Nat
  lo : Nat
  hi : Nat
  deriving Inhabited, DecidableEq, Repr

/-- Target = unknown positive number in [lo,hi]. Forecast = v/k.
    The two inequalities are the relaxed interval error constraints
    with relative tolerance e/d, evaluated without floating point. -/
def Meets (d e k v : Nat) (x : Band) : Prop :=
  k*((d-e)*x.lo) ≤ d*v ∧ d*v ≤ k*((d+e)*x.hi)

def Realizable (ls : List Band) (mask d e : Nat) : Prop :=
  ∃ (k : Nat) (f : Nat → Nat), 0 < k ∧
    ∀ x ∈ ls, Meets d e k (f (x.key &&& mask)) x

def Compatible (ls : List Band) (mask d e : Nat) : Prop :=
  ∀ a ∈ ls, ∀ b ∈ ls, a.key &&& mask = b.key &&& mask →
    (d-e)*a.lo ≤ (d+e)*b.hi

theorem necessary {ls : List Band} {m d e : Nat}
    (h : Realizable ls m d e) : Compatible ls m d e := by
  obtain ⟨k,f,hk,fits⟩ := h
  intro x hx y hy same
  have lo := (fits x hx).1
  have hi := (fits y hy).2
  rw [same] at lo
  exact Nat.le_of_mul_le_mul_left (Nat.le_trans lo hi) hk

/-- The highest lower endpoint among all observations with this projection. -/
def choose (m d e q : Nat) : List Band → Nat
  | [] => 0
  | a :: t => max (if a.key &&& m = q then (d-e)*a.lo else 0) (choose m d e q t)

theorem dominates (ls : List Band) (m d e : Nat)
    (a : Band) (ha : a ∈ ls) : (d-e)*a.lo ≤ choose m d e (a.key &&& m) ls := by
  induction ls with
  | nil => contradiction
  | cons h t ih =>
    rw [choose]
    rcases List.mem_cons.mp ha with rfl | hin
    · simpa using (Nat.le_max_left ((d-e)*a.lo) (choose m d e (a.key &&& m) t))
    · exact Nat.le_trans (ih hin) (Nat.le_max_right _ _)

theorem bounded (ls : List Band) (m d e q v : Nat)
    (bound : ∀ x ∈ ls, x.key &&& m = q → (d-e)*x.lo ≤ v) :
    choose m d e q ls ≤ v := by
  induction ls with
  | nil => exact Nat.zero_le _
  | cons h t ih =>
    rw [choose]
    apply Nat.max_le.mpr
    constructor
    · split
      · exact bound h (List.mem_cons_self) ‹_›
      · exact Nat.zero_le _
    · exact ih (fun x hx => bound x (List.mem_cons_of_mem h hx))

theorem sufficient {ls : List Band} {m d e : Nat}
    (hd : 0 < d) (h : Compatible ls m d e) : Realizable ls m d e := by
  refine ⟨d, fun q => choose m d e q ls, hd, ?_⟩
  intro y hy
  exact ⟨Nat.mul_le_mul_left _ (dominates ls m d e y hy),
    Nat.mul_le_mul_left _ (bounded ls m d e _ _ (fun x hx => h x hx y hy))⟩

theorem exact_test {ls : List Band} {m d e : Nat} (hd : 0 < d) :
    Realizable ls m d e ↔ Compatible ls m d e :=
  ⟨necessary, sufficient hd⟩

theorem lower {ls : List Band} {m d e : Nat} {x y : Band}
    (h : Realizable ls m d e) (hx : x ∈ ls) (hy : y ∈ ls)
    (same : x.key &&& m = y.key &&& m) :
    d*(x.lo-y.hi) ≤ e*(x.lo+y.hi) := by
  have a := necessary h x hx y hy same
  rw [Nat.sub_mul,Nat.add_mul] at a
  rw [Nat.mul_sub,Nat.mul_add]
  omega

def Fit (sets : List (List Band)) (mask d e : Nat) : Prop :=
  ∀ ls ∈ sets, Realizable ls mask d e
structure Cut where
  kept : Nat
  num : Nat
  den : Nat
  deriving Inhabited, Repr, DecidableEq

def Cut.works (c : Cut) (ls : List Band) : Bool :=
  ls.all fun a => ls.all fun b =>
    decide (a.key &&& c.kept ≠ b.key &&& c.kept ∨
      (c.den - c.num)*a.lo ≤ (c.den + c.num)*b.hi)

def Cut.attains (c : Cut) (ls : List Band) : Bool :=
  ls.any fun a => ls.any fun b =>
    decide (a.key &&& c.kept = b.key &&& c.kept ∧
      c.num = a.lo - b.hi ∧ c.den = a.lo + b.hi)

def Cut.valid (sets : List (List Band)) (c : Cut) : Bool :=
  decide (c.num < c.den) && sets.all c.works &&
    (decide (c.num = 0) || sets.any c.attains)

def Sharp (sets : List (List Band)) (c : Cut) : Prop :=
  c.num < c.den ∧ Fit sets c.kept c.den c.num ∧
    ∀ d e, Fit sets c.kept d e → d*c.num ≤ e*c.den

theorem optimal {sets : List (List Band)} {c : Cut}
    (h : Cut.valid sets c = true) : Sharp sets c := by
  simp only [Cut.valid, Cut.works, Cut.attains, Bool.and_eq_true, Bool.or_eq_true,
    decide_eq_true_eq, List.all_eq_true, List.any_eq_true] at h
  obtain ⟨⟨lt,good⟩,tight⟩ := h
  refine ⟨lt,?_,?_⟩
  · intro ls hs
    apply sufficient (Nat.lt_of_le_of_lt (Nat.zero_le _) lt)
    intro a ha b hb same
    exact (good ls hs a ha b hb).resolve_left (fun ne => ne same)
  · intro d e ok
    rcases tight with z | ⟨ls,hl,a,ha,b,hb,same,n,dn⟩
    · simp [z]
    · rw [n,dn]
      exact lower (ok ls hl) ha hb same

theorem sharp_iff {sets : List (List Band)} {c : Cut}
    (cert : Sharp sets c) (d e : Nat) (hd : 0 < d) :
    Fit sets c.kept d e ↔ d*c.num ≤ e*c.den := by
  refine ⟨cert.2.2 d e, ?_⟩
  intro eq ls hl
  apply sufficient hd
  intro x hx y hy same
  have one := lower (cert.2.1 ls hl) hx hy same
  have pos : 0 < c.den := Nat.lt_of_le_of_lt (Nat.zero_le _) cert.1
  have h : c.den*(d*(x.lo-y.hi)) ≤ c.den*(e*(x.lo+y.hi)) := by
    calc
      _ = d*(c.den*(x.lo-y.hi)) := Nat.mul_left_comm _ _ _
      _ ≤ d*(c.num*(x.lo+y.hi)) := Nat.mul_le_mul_left _ one
      _ = d*c.num*(x.lo+y.hi) := (Nat.mul_assoc _ _ _).symm
      _ ≤ e*c.den*(x.lo+y.hi) := Nat.mul_le_mul_right _ eq
      _ = e*(c.den*(x.lo+y.hi)) := Nat.mul_assoc _ _ _
      _ = c.den*(e*(x.lo+y.hi)) := Nat.mul_left_comm _ _ _
  have l := Nat.le_of_mul_le_mul_left h pos
  rw [Nat.mul_sub,Nat.mul_add] at l
  rw [Nat.sub_mul,Nat.add_mul]
  omega

theorem complete {sets : List (List Band)} {cs : List Cut}
    (ok : cs.all (Cut.valid sets) = true) :
    ∀ c ∈ cs, Sharp sets c := fun c h => optimal (List.all_eq_true.mp ok c h)
end MaskCut
#print axioms MaskCut.exact_test
#print axioms MaskCut.lower
#print axioms MaskCut.optimal
#print axioms MaskCut.sharp_iff
#print axioms MaskCut.complete

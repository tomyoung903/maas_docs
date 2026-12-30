import ForecastRate
/-!
Finite audits of decisions. The inputs here are costs after the forecast
has been fixed. They cannot change the simulator. A shared decision costs
the same on both sides and cancels. On a changed decision each side can
take any recorded sample, independently, including different orders.
-/
namespace DecisionAudit
open ForecastRate
abbrev Samples := List Nat
structure Change where
  rows : Nat
  before : Samples
  after : Samples
  deriving Repr

def lo (xs : Samples) : Nat := xs.foldr min (xs.headD 0)
def hi (xs : Samples) : Nat := xs.foldr max 0

theorem low (xs : Samples) (x : Nat) (hx : x ∈ xs) :
    ∀ seed, xs.foldr min seed ≤ x := by
  induction xs with
  | nil => simp at hx
  | cons y ys ih =>
    intro seed
    simp only [List.foldr]
    rcases List.mem_cons.mp hx with h|h
    · subst x; exact Nat.min_le_left _ _
    · exact Nat.le_trans (Nat.min_le_right _ _) (ih h seed)

theorem high (xs : Samples) (x : Nat) (hx : x ∈ xs) : x ≤ hi xs := by
  induction xs with
  | nil => simp at hx
  | cons y ys ih =>
    change x ≤ max y (hi ys)
    rcases List.mem_cons.mp hx with h|h
    · subst x; exact Nat.le_max_left _ _
    · exact Nat.le_trans (ih h) (Nat.le_max_right _ _)

theorem lo_member (x : Nat) (xs : Samples) (seed : Nat)
    (s : seed ∈ x :: xs) : (x :: xs).foldr min seed ∈ x :: xs := by
  suffices aux : ∀ ys : Samples, ys.foldr min seed ∈ ys ∨ ys.foldr min seed = seed by
    exact (aux (x :: xs)).elim id (fun e => e.symm ▸ s)
  intro ys
  induction ys with
  | nil => exact .inr rfl
  | cons z zs ih =>
    change min z (zs.foldr min seed) ∈ z :: zs ∨ min z (zs.foldr min seed) = seed
    rcases Nat.le_total z (zs.foldr min seed) with k|k
    · rw [Nat.min_eq_left k]; exact .inl List.mem_cons_self
    · rw [Nat.min_eq_right k]
      exact ih.imp (fun m => List.mem_cons_of_mem _ m) id

theorem hi_member (x : Nat) (xs : Samples) : hi (x :: xs) ∈ x :: xs := by
  induction xs generalizing x with
  | nil => simp [hi]
  | cons y ys ih =>
    change max x (hi (y :: ys)) ∈ x :: y :: ys
    rcases Nat.le_total x (hi (y :: ys)) with k|k
    · rw [Nat.max_eq_right k]; exact List.mem_cons_of_mem _ (ih y)
    · rw [Nat.max_eq_left k]; exact List.mem_cons_self

def cheapest (xs : List Change) := (xs.map fun c => lo c.before).sum
def slowest (xs : List Change) := (xs.map fun c => hi c.after).sum
def populated (xs : List Change) := xs.all (fun c => !c.before.isEmpty && !c.after.isEmpty)

inductive Totals : List Change → Nat → Nat → Prop
  | none : Totals [] 0 0
  | more {c : Change} {cs : List Change} {x y u v : Nat}
      (hx : x ∈ c.before) (hy : y ∈ c.after) (tail : Totals cs u v) :
      Totals (c :: cs) (x+u) (y+v)

theorem sandwich {xs : List Change} {a b : Nat} (w : Totals xs a b) :
    cheapest xs ≤ a ∧ b ≤ slowest xs := by
  induction w with
  | none => exact ⟨Nat.le_refl _, Nat.le_refl _⟩
  | @more c cs x y u v hx hy _ ih =>
    exact ⟨Nat.add_le_add (low _ _ hx _) ih.1, Nat.add_le_add (high _ _ hy) ih.2⟩

theorem attained (xs : List Change) (ok : populated xs = true) :
    Totals xs (cheapest xs) (slowest xs) := by
  induction xs with
  | nil => exact .none
  | cons c cs ih =>
    simp only [populated,List.all_cons,Bool.and_eq_true,Bool.not_eq_true'] at ok
    have h₁ : lo c.before ∈ c.before := by
      obtain ⟨⟨h,_⟩,_⟩ := ok
      revert h
      cases c.before with
      | nil => simp
      | cons x xs => intro; exact lo_member x xs x List.mem_cons_self
    have h₂ : hi c.after ∈ c.after := by
      obtain ⟨⟨_,h⟩,_⟩ := ok
      revert h
      cases c.after with
      | nil => simp
      | cons x xs => intro; exact hi_member x xs
    exact Totals.more h₁ h₂ (ih ok.2)

def Exact (xs : List Change) (amount : Nat) : Prop :=
  (∀ a b, Totals xs a b → b + amount ≤ a) ∧
    ∃ a b, Totals xs a b ∧ b + amount = a

theorem exact_saving {xs : List Change} {amount : Nat}
    (ok : populated xs = true) (eq : slowest xs + amount = cheapest xs) :
    Exact xs amount := by
  refine ⟨?_,_,_,attained xs ok,eq⟩
  intro a b w
  have := sandwich w
  omega

/-- Even a different order-preserving aggregator at every problem size
    cannot reverse strict three-way dominance on a given comparison. -/
theorem forced_8080 (f : Triple → Nat) (h : respects f) :
    f (36848,36903,76259) < f (37594,37605,76955) ∧
    f (36848,36903,76259) < f (43194,43843,113629) ∧
    103*43552 < 100*45151 ∧ 43552+1599 = 45151 := by
  exact ⟨h _ _ (by unfold preferred; decide), h _ _ (by unfold preferred; decide),
    by decide, by decide⟩

/-- Every old/new sample pair on each listed shape satisfies the ratio.
    No exchangeability of trials, temporal independence or asymptotics. -/
def Ratio (xs : List Change) (p q : Nat) : Prop :=
  ∀ c ∈ xs, ∀ a ∈ c.before, ∀ b ∈ c.after, p * b ≤ q * a

theorem ratio_of_extrema {xs : List Change} {p q : Nat}
    (chk : xs.all (fun c => decide (p * hi c.after ≤ q * lo c.before)) = true) :
    Ratio xs p q := by
  intro c member a ha b hb
  have edge := of_decide_eq_true (List.all_eq_true.mp chk c member)
  exact Nat.le_trans (Nat.mul_le_mul_left p (high _ _ hb))
    (Nat.le_trans edge (Nat.mul_le_mul_left q (low _ _ ha _)))

#print axioms ratio_of_extrema
#print axioms exact_saving
#print axioms forced_8080
end DecisionAudit

/-!
An exact criterion for retaining coordinates of a finite product.
The observation type can be the finishing time, an issue sequence, or a
class label obtained by direct comparisons. No probabilistic assumptions
or claims about hardware are made.
-/
namespace HistoryBasis

variable {I X Y : Type}
abbrev Profile (I X : Type) := I → X

def Indispensable (f : Profile I X → Y) (i : I) : Prop :=
  ∃ x y, (∀ j, j ≠ i → x j = y j) ∧ f x ≠ f y

def Sufficient (f : Profile I X → Y) (keep : I → Prop) : Prop :=
  ∀ x y, (∀ i, keep i → x i = y i) → f x = f y

/-- A distinguishing pair forces a coordinate into every sufficient subset. -/
theorem necessary (f : Profile I X → Y) (keep : I → Prop)
    [DecidablePred keep] (s : Sufficient f keep) (i : I) (req : Indispensable f i) : keep i := by
  obtain ⟨x,y,h,neq⟩ := req
  apply Decidable.byContradiction
  intro hn
  apply neq
  apply s x y
  intro j hj
  apply h j
  intro he
  subst j
  exact hn hj

/-- Change one coordinate at a time, preserving both the observation and the agreement on retained coordinates. -/
theorem chain [DecidableEq I] [DecidableEq Y] (f : Profile I X → Y) (keep : I → Prop)
    (contains : ∀ i, Indispensable f i → keep i)
    (xs : List I) (x y : Profile I X)
    (eq : ∀ i, keep i → x i = y i)
    (agree : ∀ i, i ∉ xs → x i = y i) : f x = f y := by
  induction xs generalizing x with
  | nil =>
    have h : x = y := funext fun i => agree i (by simp)
    rw [h]
  | cons i rest ih =>
    let z : Profile I X := fun j => if j=i then y j else x j
    have apart : ∀ j, j ≠ i → x j = z j := by
      intro j h
      simp [z,h]
    have hx : f x = f z := by
      apply Decidable.byContradiction
      intro hn
      have hi := contains i ⟨x,z,apart,hn⟩
      have e : x = z := by
        funext j
        by_cases h : j = i
        · subst j
          simpa [z] using eq i hi
        · exact apart j h
      exact hn (congrArg f e)
    apply Eq.trans hx
    apply ih z
    · intro j hj
      by_cases h : j = i
      · simp [z,h]
      · exact (apart j h).symm.trans (eq j hj)
    · intro j hj
      by_cases h : j = i
      · simp [z,h]
      · exact (apart j h).symm.trans (agree j (by simp [h,hj]))

theorem exact_support [DecidableEq I] [DecidableEq Y] (f : Profile I X → Y)
    (keep : I → Prop) [DecidablePred keep]
    (names : List I) (cover : ∀ i, i ∈ names) :
    Sufficient f keep ↔ ∀ i, Indispensable f i → keep i := by
  refine ⟨necessary f keep, ?_⟩
  intro contains x y eq
  exact chain f keep contains names x y eq fun i h => False.elim (h (cover i))

theorem least_unique [DecidableEq I] [DecidableEq Y] (f : Profile I X → Y)
    (names : List I) (cover : ∀ i, i ∈ names)
    (keep : I → Prop) [DecidablePred keep] [DecidablePred (Indispensable f)]
    (good : Sufficient f keep)
    (small : ∀ k, Sufficient f k → ∀ i, keep i → k i) :
    ∀ i, keep i ↔ Indispensable f i := by
  have ok := (exact_support f (Indispensable f) names cover).2 (fun _ h => h)
  intro i
  exact ⟨small (Indispensable f) ok i, necessary f keep good i⟩

inductive Axis where
  | query | kv | metadata | output
deriving DecidableEq, Repr, Inhabited

open Axis
abbrev Flags := Profile Axis Bool
def axes := [query,kv,metadata,output]
theorem coverage (i : Axis) : i ∈ axes := by cases i <;> decide

def encode (x : Flags) : Nat :=
  (if x query then 1 else 0) + (if x kv then 2 else 0) +
  (if x metadata then 4 else 0) + (if x output then 8 else 0)

def decode (v : Nat) : Flags
  | query => v%2 == 1
  | kv => (v/2)%2 == 1
  | metadata => (v/4)%2 == 1
  | output => (v/8)%2 == 1

theorem bound_and_recover (x : Flags) : encode x < 16 ∧ decode (encode x) = x := by
  have h : ∀ a b c d : Bool,
      let n := (if a then 1 else 0) + (if b then 2 else 0) +
          (if c then 4 else 0) + (if d then 8 else 0)
      n < 16 ∧ decode n query = a ∧ decode n kv = b ∧
      decode n metadata = c ∧ decode n output = d := by decide
  obtain ⟨lt,hq,hk,hm,ho⟩ := h (x query) (x kv) (x metadata) (x output)
  refine ⟨lt, ?_⟩
  funext i
  cases i
  · exact hq
  · exact hk
  · exact hm
  · exact ho

def change (x : Flags) (i : Axis) : Flags :=
  fun j => if j=i then !(x j) else x j

def used (f : Flags → Nat) (i : Axis) : Bool :=
  (List.range 16).any fun v => decide (f (decode v) ≠ f (change (decode v) i))

theorem used_iff (f : Flags → Nat) (i : Axis) :
    used f i = true ↔ Indispensable f i := by
  simp only [used, List.any_eq_true, List.mem_range, decide_eq_true_eq]
  constructor
  · rintro ⟨v,_,ne⟩
    refine ⟨decode v,change (decode v) i,?_,ne⟩
    intro j h
    simp [change,h]
  · rintro ⟨x,y,apart,h⟩
    have hx : x i ≠ y i := by
      intro hx
      apply h
      apply congrArg f
      funext j
      by_cases e : j=i
      · subst j
        exact hx
      · exact apart j e
    have hy : change x i = y := by
      funext j
      by_cases e : j=i
      · subst j
        have m : ∀ a b : Bool, a ≠ b → (!a) = b := by decide
        simpa only [change,eq_self,ite_true] using m (x i) (y i) hx
      · simp [change,e,apart j e]
    obtain ⟨h1,h2⟩ := bound_and_recover x
    exact ⟨encode x,h1,by rwa [h2,hy]⟩

def support (f : Flags → Nat) : Nat := encode (used f)
theorem computed (f : Flags → Nat) (keep : Axis → Prop) [DecidablePred keep] :
    Sufficient f keep ↔ ∀ i, decode (support f) i = true → keep i := by
  rw [exact_support f keep axes coverage, support, (bound_and_recover _).2]
  simp only [used_iff]
/-- A shared representation must cover the union of individual requirements. -/
theorem family {K : Type} (fs : K → Flags → Nat) (keep : Axis → Prop)
    [DecidablePred keep] :
    (∀ k, Sufficient (fs k) keep) ↔
      ∀ i, (∃ k, decode (support (fs k)) i = true) → keep i := by
  constructor
  · rintro h i ⟨k,hk⟩
    exact (computed (fs k) keep).1 (h k) i hk
  · intro h k
    apply (computed (fs k) keep).2
    exact fun i hi => h i ⟨k,hi⟩

/-- Any exact equality classification has the same sufficient coordinates. -/
theorem classes {Z : Type} (f : Flags → Z) (c : Flags → Nat)
    (exactClass : ∀ x y, f x = f y ↔ c x = c y)
    (keep : Axis → Prop) [DecidablePred keep] :
    Sufficient f keep ↔ ∀ i, decode (support c) i = true → keep i := by
  rw [← computed c keep]
  exact ⟨fun h x y a => (exactClass x y).1 (h x y a),
         fun h x y a => (exactClass x y).2 (h x y a)⟩

structure Panel where
  labels : List Nat
  required : Nat
deriving Inhabited

/-- The length check and bound_and_recover exclude the empty branch. -/
def lookup : List Nat → Nat → Nat
  | [], _ => 0
  | v :: _, 0 => v
  | _ :: l, n+1 => lookup l n

def Panel.eval (p : Panel) (x : Flags) := lookup p.labels (encode x)

def Panel.valid (p : Panel) : Bool :=
  decide (p.labels.length = 16 ∧ p.required = support p.eval)

theorem Panel.spec (p : Panel) (checked : p.valid = true)
    (keep : Axis → Prop) [DecidablePred keep] :
    p.labels.length = 16 ∧ p.required < 16 ∧
    (Sufficient p.eval keep ↔ ∀ i, decode p.required i = true → keep i) := by
  obtain ⟨a,b⟩ := of_decide_eq_true checked
  exact ⟨a,by rw [b]; exact (bound_and_recover _).1,
    by rw [b]; exact computed _ _⟩

theorem Panel.forget (p : Panel) (checked : p.valid = true)
    (i : Axis) (absent : decode p.required i = false) :
    ∀ x, p.eval (change x i) = p.eval x := by
  have hh : p.required = support p.eval := (of_decide_eq_true checked).2
  rw [hh,support,(bound_and_recover _).2] at absent
  intro x
  apply Decidable.byContradiction
  intro h
  have h1 := (used_iff p.eval i).2 ⟨change x i,x,by
    intro j neq
    simp [change,neq], h⟩
  rw [h1] at absent
  contradiction

end HistoryBasis
#print axioms HistoryBasis.least_unique
#print axioms HistoryBasis.computed
#print axioms HistoryBasis.classes
#print axioms HistoryBasis.family
#print axioms HistoryBasis.Panel.spec
#print axioms HistoryBasis.Panel.forget

import Std
/-!
Compare two observers without tuning either clock. The event envelope includes
a serial list of nonnegative durations and any nonnegative gaps. Each clock
has an explicit error allowance on a duration. Clock units can be subdivided.
There is no assumption that either observer is exact on actual hardware.
-/
namespace Observer
set_option maxHeartbeats 600000

/-- An observed value x and a hidden value t differ by at most e. -/
def Band (e x t : Nat) := x ≤ t+e ∧ t ≤ x+e
def Consistent (e x f y : Nat) := ∃ t, Band e x t ∧ Band f y t

theorem consistent (e x f y : Nat) :
    Consistent e x f y ↔ x ≤ y+e+f ∧ y ≤ x+e+f := by
  constructor
  · rintro ⟨t,h,j⟩
    unfold Band at h j
    omega
  · intro h
    refine ⟨max (x-e) (y-f), ?_⟩
    unfold Band
    omega

theorem separated {x y e f a b : Nat} (hx : Band e x a) (hy : Band f y b)
    (lt : y+e+f < x) : b < a ∧ x-(y+e+f) ≤ a-b := by
  unfold Band at *
  omega

theorem endpoints {x y e a b : Nat} (hx : Band e x a) (hy : Band e y b) :
    Band (2*e) (y-x) (b-a) := by
  unfold Band at *
  omega

inductive Track (e : Nat) : List Nat → List Nat → Prop where
  | nil : Track e [] []
  | cons {x t xs ts} : Band e x t → Track e xs ts → Track e (x::xs) (t::ts)

def minimum (e : Nat) (xs : List Nat) := (xs.map (· - e)).sum

theorem lower {e : Nat} {xs ts : List Nat} (h : Track e xs ts) :
    minimum e xs ≤ ts.sum := by
  induction h with
  | nil => simp [minimum]
  | cons step _ ih =>
    simp only [minimum,List.map_cons,List.sum_cons] at ih ⊢
    unfold Band at step
    omega

theorem tight (e : Nat) (xs : List Nat) : Track e xs (xs.map (· - e)) := by
  induction xs with
  | nil => exact .nil
  | cons x xs ih =>
    exact .cons (show Band e x (x-e) from by unfold Band; omega) ih

def Fits (e f : Nat) (xs : List Nat) (envelope : Nat) :=
  ∃ ts gap, Track e xs ts ∧ Band f envelope (ts.sum+gap)

/-- Exact existence for this duration-only model. The witness may allow
    zero-duration work. A feasible record need not fit a particular GPU. -/
theorem fits (e f : Nat) (xs : List Nat) (envelope : Nat) :
    Fits e f xs envelope ↔ minimum e xs ≤ envelope+f := by
  constructor
  · rintro ⟨ts,gap,ht,hb⟩
    have := lower ht
    unfold Band at hb
    omega
  · intro h
    refine ⟨xs.map (· - e),envelope+f-minimum e xs,tight e xs,?_⟩
    unfold Band minimum at *
    omega

/-- With several records, the permitted pairings are arbitrary. This
    criterion excludes every pairing, not only equal indices or medians. -/
theorem all_rejected {e f : Nat} {groups : List (List Nat)} {events : List Nat}
    {best largest : Nat} (ga : ∀ xs ∈ groups, best ≤ minimum e xs)
    (gb : ∀ y ∈ events, y ≤ largest) (v : largest+f < best) :
    ∀ xs ∈ groups, ∀ y ∈ events, ¬ Fits e f xs y := by
  intro xs gx y gy h
  have := ga xs gx
  have := gb y gy
  have := (fits _ _ _ _).mp h
  omega

/-- The converse needs both bounds attained. -/
theorem some_pair {e f : Nat} {groups : List (List Nat)} {events : List Nat}
    {best largest : Nat} (ga : ∀ xs ∈ groups, best ≤ minimum e xs)
    (gb : ∀ y ∈ events, y ≤ largest)
    (ax : ∃ xs ∈ groups, minimum e xs = best) (ay : largest ∈ events) :
    (∃ xs ∈ groups, ∃ y ∈ events, Fits e f xs y) ↔ best ≤ largest+f := by
  constructor
  · rintro ⟨xs,gx,y,gy,h⟩
    have p := ga xs gx
    have q := gb y gy
    have r := (fits _ _ _ _).mp h
    omega
  · intro d
    obtain ⟨xs,hx,he⟩ := ax
    exact ⟨xs,hx,largest,ay,(fits _ _ _ _).mpr (he ▸ d)⟩

/-- A fixed overhead per event could fill an envelope only if the inferred
    overhead intervals intersect. Each work prediction is taken as given. -/
def Covers (f y work overhead : Nat) := Band f y (work+overhead)
theorem overhead_impossible {f g y z work work' : Nat}
    (h : work+z+f+g < work'+y) :
    ¬ ∃ c, Covers f y work c ∧ Covers g z work' c := by
  rintro ⟨c,a,b⟩
  unfold Covers Band at *
  omega

/-- A common unknown constant cost cancels from a same-method difference. -/
theorem difference {x y tx ty c f : Nat}
    (hx : Covers f x tx c) (hy : Covers f y ty c) :
    Band (2*f) (y-x) (ty-tx) := by
  unfold Covers Band at *
  omega

#print axioms consistent
#print axioms separated
#print axioms endpoints
#print axioms fits
#print axioms all_rejected
#print axioms some_pair
#print axioms overhead_impossible
#print axioms difference
end Observer

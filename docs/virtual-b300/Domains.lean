import Std

/-! An observation contains the SM labels of one thread-block cluster at
a time. A candidate partition is a total coloring. All members of every
observation must have the same color. No colors of unrelated SMs, cluster
arrival order, time stamps, count of physical GPCs or capacities are given.
-/
namespace Domains
abbrev Records := List (List Nat)
abbrev Partition := Nat → Nat
abbrev Path := List (Nat × Nat)

def uniform (f : Partition) : List Nat → Bool
  | [] => true
  | u::us => us.all fun v => f u == f v

def agrees (data : Records) (f : Partition) : Prop := data.all (uniform f) = true

def together (data : Records) (a b : Nat) : Prop :=
  ∀ f : Partition, agrees data f → f a = f b

theorem uniform_pair {f : Partition} {row : List Nat} {x y : Nat}
    (good : uniform f row = true) (a : x ∈ row) (b : y ∈ row) : f x = f y := by
  cases row with
  | nil => simp at a
  | cons r t =>
    have atHead : ∀ z ∈ r::t, f r = f z := by
      intro z hz
      rcases List.mem_cons.mp hz with h|h
      · rw [h]
      · exact eq_of_beq ((List.all_eq_true.mp good) z h)
    exact (atHead x a).symm.trans (atHead y b)

/-- A link carries a record index and the next vertex. The reverse direction
is equally legal. An absent index cannot witness membership. -/
def checkPath (data : Records) (goal : Nat) : Nat → Path → Bool
  | x, [] => x == goal
  | x, (j,y)::tail =>
    match data[j]? with
    | none => false
    | some row => decide (x ∈ row) && decide (y ∈ row) && checkPath data goal y tail

theorem link_sound {data : Records} {f : Partition} {x goal : Nat} (p : Path)
    (good : agrees data f) (cert : checkPath data goal x p = true) :
    f x = f goal := by
  induction p generalizing x with
  | nil =>
    have h : x = goal := eq_of_beq cert
    rw [h]
  | cons edge tail ih =>
    rcases edge with ⟨j,y⟩
    simp only [checkPath] at cert
    cases h : data[j]? with
    | none => simp [h] at cert
    | some row =>
      simp only [h,Bool.and_eq_true,decide_eq_true_eq] at cert
      have eq := uniform_pair ((List.all_eq_true.mp good) row
        (List.mem_of_getElem? h)) cert.1.1 cert.1.2
      exact eq.trans (ih cert.2)

def certificate (data : Records) (size : Nat) (color : Partition)
    (paths : Nat → Path) : Bool :=
  data.all (uniform color) &&
    (List.range size).all (fun x => checkPath data (color x) x (paths x))

theorem finest {data : Records} {size : Nat} {color : Partition} {paths : Nat → Path}
    (cert : certificate data size color paths = true) {x y : Nat}
    (hx : x < size) (hy : y < size) :
    color x = color y ↔ together data x y := by
  simp only [certificate,Bool.and_eq_true] at cert
  constructor
  · intro eq f good
    have trace : ∀ u, u < size → f u = f (color u) := by
      intro u hu
      exact link_sound (paths u) good ((List.all_eq_true.mp cert.2) u (List.mem_range.mpr hu))
    exact (trace x hx).trans ((congrArg f eq).trans (trace y hy).symm)
  · exact fun same => same color cert.1

theorem merging {data : Records} {color : Partition} (ok : agrees data color)
    (map : Nat → Nat) : agrees data (map ∘ color) := by
  apply List.all_eq_true.mpr
  intro row h
  have h0 := List.all_eq_true.mp ok row h
  cases row with
  | nil => rfl
  | cons r t =>
    apply List.all_eq_true.mpr
    intro v hv
    have eq : color r = color v := eq_of_beq (List.all_eq_true.mp h0 v hv)
    exact beq_iff_eq.mpr (congrArg map eq)

/-- Ignore placement costs. Each cluster occupies exactly w different slots
in one group. There are no further restrictions inside a group. -/
def fits (w : Nat) : List Nat → List Nat → Prop
  | [], [] => True
  | s::ss, k::ks => k*w ≤ s ∧ fits w ss ks
  | _, _ => False

def seats (w : Nat) (sizes : List Nat) := sizes.map (·/w)

theorem upper {w : Nat} (pos : 0 < w) {sizes counts : List Nat}
    (allowed : fits w sizes counts) : counts.sum ≤ (seats w sizes).sum := by
  induction sizes generalizing counts with
  | nil => cases counts <;> simp_all [fits,seats]
  | cons s ss ih =>
    cases counts with
    | nil => simp [fits] at allowed
    | cons k ks =>
      simp only [fits] at allowed
      have cap := (Nat.le_div_iff_mul_le pos).mpr allowed.1
      have rest := ih allowed.2
      exact Nat.add_le_add cap rest

theorem achieve (w : Nat) (sizes : List Nat) : fits w sizes (seats w sizes) := by
  induction sizes with
  | nil => trivial
  | cons s ss ih =>
    exact And.intro (Nat.div_mul_le_self s w) ih

theorem sharp {w : Nat} (pos : 0 < w) (sizes : List Nat) (n : Nat) :
    (∃ counts, fits w sizes counts ∧ n ≤ counts.sum) ↔ n ≤ (seats w sizes).sum := by
  constructor
  · rintro ⟨k,h,e⟩
    exact Nat.le_trans e (upper pos h)
  · exact fun h => ⟨_,achieve w sizes,h⟩

theorem pool_monotone {w : Nat} (pos : 0 < w) (a b : Nat) :
    a/w + b/w ≤ (a+b)/w := by
  apply (Nat.le_div_iff_mul_le pos).mpr
  rw [Nat.add_mul]
  exact Nat.add_le_add (Nat.div_mul_le_self _ _) (Nat.div_mul_le_self _ _)

#print axioms sharp
#print axioms pool_monotone

#print axioms finest
#print axioms merging
end Domains

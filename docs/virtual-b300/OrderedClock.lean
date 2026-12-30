import Fabric
/-!
An ordered schedule interpreted in a second way. Cells represent
resource availability, scoreboard releases and control readiness.
The mathematical statement uses arbitrary lists of grants with arbitrary
cell indices. Reducing any subset of their memory demands while keeping
the list and local costs fixed can never increase the final drain.
The arbitrary-list statement intentionally does not constrain the
machine to choose the same list if it arbitrates again.
-/
namespace OrderedClock
open Fabric

abbrev Cells := Array Nat
def read (s : Cells) (k : Nat) := (s[k]?).getD 0
def put (s : Cells) (k x : Nat) := s.setIfInBounds k (max (read s k) x)
def before (s t : Cells) := s.size = t.size ∧ ∀ k, read s k ≤ read t k

theorem put_le {s t : Cells} (le : before s t) (k : Nat) {x y : Nat} (h : x ≤ y) :
    before (put s k x) (put t k y) := by
  have kk := le.2 k
  have sz := le.1
  constructor
  · simp [put,sz]
  intro j
  by_cases eq : k = j
  · subst j
    have hxy : max (read s k) x ≤ max (read t k) y := by omega
    unfold put
    unfold read at *
    simp only [Array.getElem?_setIfInBounds_self,sz]
    split
    · exact hxy
    · exact Nat.le_refl _
  · simp only [put,read,Array.getElem?_setIfInBounds_ne eq]
    exact le.2 _

def waitAll (s : Cells) (a : Nat) (xs : List Nat) :=
  xs.foldl (fun m i => max m (read s i)) a

theorem wait_le {s t : Cells} (le : before s t) {a b : Nat} (h : a ≤ b) (xs : List Nat) :
    waitAll s a xs ≤ waitAll t b xs := by
  induction xs generalizing a b with
  | nil => exact h
  | cons i xs ih =>
    have hi := le.2 i
    apply ih (a:=max a (read s i)) (b:=max b (read t i))
    omega

inductive Source where
  | issued | localDone | returned | next | post (sync : Nat)
  deriving Inhabited
structure Job where
  depends : List Nat
  grants : List (Nat × Source)
  work : Nat
  gap : Nat
  deriving Inhabited

structure Machine where
  cells : Cells
  prior : Nat := 0
  ticks : Nat := 0
  credit : Nat := 0
  deriving Inhabited

def dominates (a b : Machine) := before a.cells b.cells ∧
  a.prior ≤ b.prior ∧ a.ticks ≤ b.ticks ∧ a.credit ≤ b.credit

def queue (c : Chip) (prior t amount : Nat) :=
  if amount = 0 then prior else reserve c prior t amount

def result (c : Chip) (finish z amount : Nat) :=
  if amount = 0 then finish else max finish (ceilD z c.rate)

def updateTime (s : Cells) (j : Job) (t delivered : Nat) : Source → Nat
  | .issued => t+1
  | .localDone => t+j.work
  | .returned => delivered
  | .next => t+max 1 j.gap
  | .post slot => max (t+1) (read s slot)

def writes (s : Cells) (j : Job) (t delivered : Nat) (xs : List (Nat × Source)) :=
  xs.map (fun p => (p.1,updateTime s j t delivered p.2))

def applyTimes (s : Cells) (xs : List (Nat × Nat)) :=
  xs.foldl (fun mem a => put mem a.1 a.2) s

def advance (c : Chip) (s : Machine) (j : Job) (demand : Nat) : Machine :=
  let t := waitAll s.cells s.prior j.depends
  let z := queue c s.credit t demand
  let done := result c (t+j.work) z demand
  let post := writes s.cells j t done j.grants
  ⟨applyTimes s.cells post, t, max s.ticks (max (t+1) done), z⟩

theorem queue_le {x y a b u v : Nat} (c : Chip) (h : x ≤ y) (t : a ≤ b) (d : u ≤ v) :
    queue c x a u ≤ queue c y b v := by
  have := Nat.mul_le_mul_right c.rate t
  have := Nat.mul_le_mul_right c.khz d
  unfold queue reserve
  split <;> split <;> omega

theorem result_le {x y a b u v : Nat} (c : Chip) (h : x ≤ y) (z : a ≤ b) (d : u ≤ v) :
    result c x a u ≤ result c y b v := by
  have ord : ceilD a c.rate ≤ ceilD b c.rate := Nat.div_le_div_right (Nat.add_le_add_right z _)
  unfold result
  split <;> split <;> omega

theorem time_le {s t : Cells} (le : before s t) (j : Job) {x y a b : Nat}
    (issue : x ≤ y) (done : a ≤ b) (f : Source) :
    updateTime s j x a f ≤ updateTime t j y b f := by
  cases f with
  | post i =>
    have := le.2 i
    simp only [updateTime]
    omega
  | _ => simp only [updateTime] <;> omega

theorem apply_le {s t u v : Cells} (le : before s t) (base : before u v) (j : Job) {x y a b : Nat}
    (issue : x ≤ y) (done : a ≤ b) (xs : List (Nat × Source)) :
    before (applyTimes u (writes s j x a xs)) (applyTimes v (writes t j y b xs)) := by
  induction xs generalizing u v with
  | nil => exact base
  | cons e xs ih => exact ih (put_le base e.1 (time_le le j issue done e.2))

theorem advance_le {s t : Machine} (c : Chip) (j : Job)
    (le : dominates s t) {u v : Nat} (d : u ≤ v) :
    dominates (advance c s j u) (advance c t j v) := by
  have he := wait_le le.1 le.2.1 j.depends
  have hz := queue_le c le.2.2.2 he d
  have hf := result_le c (Nat.add_le_add_right he j.work) hz d
  refine ⟨apply_le le.1 le.1 j he hf j.grants, he, ?_, hz⟩
  have hl := le.2.2.1
  simp only [advance]
  omega

structure Grant where
  job : Job
  less : Nat
  more : Nat
  deriving Inhabited

def execute (c : Chip) (which : Grant → Nat) (s : Machine) (xs : List Grant) :=
  xs.foldl (fun a g => advance c a g.job (which g)) s

theorem any_order {c : Chip} {s t : Machine} {xs : List Grant}
    (h : dominates s t) (ok : ∀ g ∈ xs, g.less ≤ g.more) :
    dominates (execute c Grant.less s xs) (execute c Grant.more t xs) := by
  induction xs generalizing s t with
  | nil => exact h
  | cons g gs ih =>
    exact ih (advance_le c g.job h (ok g List.mem_cons_self))
      (fun k hk => ok k (List.mem_cons_of_mem _ hk))

theorem no_slowdown (c : Chip) (s : Machine) (xs : List Grant)
    (ok : ∀ g ∈ xs, g.less ≤ g.more) :
    (execute c Grant.less s xs).ticks ≤ (execute c Grant.more s xs).ticks := by
  have h : dominates s s := ⟨⟨rfl,fun _ => Nat.le_refl _⟩,Nat.le_refl _,Nat.le_refl _,Nat.le_refl _⟩
  exact (any_order (c:=c) h ok).2.2.1

/-- Each batch starts with empty scoreboards. No bytes are carried past the drain. -/
def waves (c : Chip) (which : Grant → Nat) (script : List (Machine × List Grant)) :=
  (script.map fun e => (execute c which e.1 e.2).ticks).sum

theorem batch_no_slowdown (c : Chip) (script : List (Machine × List Grant))
    (ok : ∀ w ∈ script, ∀ g ∈ w.2, g.less ≤ g.more) :
    waves c Grant.less script ≤ waves c Grant.more script := by
  induction script with
  | nil => exact Nat.le_refl _
  | cons w ws ih =>
    exact Nat.add_le_add (no_slowdown c w.1 w.2 (ok w List.mem_cons_self))
      (ih fun a h => ok a (List.mem_cons_of_mem _ h))

#print axioms batch_no_slowdown
#print axioms advance_le
#print axioms no_slowdown
end OrderedClock

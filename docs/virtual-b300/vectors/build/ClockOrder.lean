import Std
/-!
Information required by an order-preserving summary of a finite archive.
This is an existence theorem and a lower bound. No schedule, instruction
latency, or numeric estimate is taken from its existential construction.
-/
namespace ClockOrder
set_option maxHeartbeats 900000

/-- Bounds expressed in common integer subunits. The denominator is free
in impossibility results. -/
structure Band (α : Type) where
  lo : α → Nat
  hi : α → Nat

def Works {α : Type} (le : α → α → Prop) (bounds : Band α) (rows : List α) :=
  ∃ (scale : Nat) (f : α → Nat), 0 < scale ∧
  (∀ x y, le x y → f x ≤ f y) ∧
  (∀ x ∈ rows, scale * bounds.lo x ≤ f x ∧ f x ≤ scale * bounds.hi x)

def Ordered {α : Type} (le : α → α → Prop) (bounds : Band α) (rows : List α) :=
  ∀ x ∈ rows, ∀ y ∈ rows, le x y → bounds.lo x ≤ bounds.hi y

theorem needed {α : Type} {le : α → α → Prop} {b : Band α} {xs : List α}
    (h : Works le b xs) : Ordered le b xs := by
  obtain ⟨d,f,pos,mono,ok⟩ := h
  intro x hx y hy lt
  exact Nat.le_of_mul_le_mul_left
    (Nat.le_trans (ok x hx).1 (Nat.le_trans (mono x y lt) (ok y hy).2)) pos

section Existence
variable {α : Type} (le : α → α → Prop) [DecidableRel le] (b : Band α)
private def hull (z : α) : List α → Nat
  | [] => 0
  | x::xs => max (if le x z then b.lo x else 0) (hull z xs)

private theorem hullMono (trans : ∀ x y z, le x y → le y z → le x z)
    (x y : α) (lt : le x y) (xs : List α) :
    hull le b x xs ≤ hull le b y xs := by
  induction xs with
  | nil => simp [hull]
  | cons a as ih =>
    simp only [hull]
    by_cases t : le a x
    · rw [ite_eq_left t,ite_eq_left (trans a x y t lt)]
      omega
    · rw [ite_eq_right t]
      omega

private theorem hullLow (x : α) (rx : le x x) (xs : List α) (h : x ∈ xs) :
    b.lo x ≤ hull le b x xs := by
  induction xs with
  | nil => simp at h
  | cons a as ih =>
    simp only [hull]
    rcases List.mem_cons.mp h with e|t
    · subst a
      rw [ite_eq_left rx]
      omega
    · have := ih t
      omega

private theorem hullHigh (x : α) (xs : List α)
    (h : ∀ y ∈ xs, le y x → b.lo y ≤ b.hi x) :
    hull le b x xs ≤ b.hi x := by
  induction xs with
  | nil => simp [hull]
  | cons a as ih =>
    have t := ih (fun y hy => h y (by simp [hy]))
    simp only [hull]
    split
    · next q =>
      have := h a (by simp) q
      omega
    · omega

theorem exactTest (refl : ∀ x, le x x) (trans : ∀ x y z, le x y → le y z → le x z)
    (xs : List α) : Works le b xs ↔ Ordered le b xs := by
  refine ⟨needed, ?_⟩
  intro h
  refine ⟨1,fun x => hull le b x xs,by decide,fun x y lt => hullMono le b trans x y lt xs,?_⟩
  intro x hx
  simpa only [Nat.one_mul] using And.intro (hullLow le b x (refl x) xs hx)
    (hullHigh le b x xs (fun y hy => h y hy x hx))
end Existence

abbrev Axis := Fin 18
structure Trial where
  blocks : Nat
  inputs : Nat
  path : Nat
  aLo : Nat
  a : Nat
  aHi : Nat
  bLo : Nat
  b : Nat
  bHi : Nat
  signals : List Nat
  deriving Inhabited

def value (j : Axis) (x : Trial) : Nat :=
  if j.val = 11 then x.blocks else if j.val = 14 then x.inputs else
  if j.val = 16 then x.path else x.signals[j.val]?.getD 0

def usingAxes (keys : List Axis) (x y : Trial) :=
  ∀ k ∈ keys, value k x ≤ value k y

def three (x y : Trial) :=
  x.blocks ≤ y.blocks ∧ x.inputs ≤ y.inputs ∧ x.path ≤ y.path
instance threeDec : DecidableRel three := fun x y => by unfold three;infer_instance

def trio : List Axis := [11,14,16]

theorem same : usingAxes trio = three := by
  funext x y
  apply propext
  constructor
  · intro h
    exact ⟨h 11 (by decide),h 14 (by decide),h 16 (by decide)⟩
  · intro h j e
    simp only [trio,List.mem_cons,List.not_mem_nil,or_false] at e
    rcases e with rfl|rfl|rfl
    · exact h.1
    · exact h.2.1
    · exact h.2.2

def timing (second middle : Bool) : Band Trial :=
  if second then ⟨fun x => 97 * (if middle then x.b else x.bLo),
                  fun x => 103 * (if middle then x.b else x.bHi)⟩
  else ⟨fun x => 97 * (if middle then x.a else x.aLo),
        fun x => 103 * (if middle then x.a else x.aHi)⟩

def good (x y : Trial) :=
  if (x.blocks.ble y.blocks && x.inputs.ble y.inputs && x.path.ble y.path)
  then (97*x.a).ble (103*y.a) && (97*x.b).ble (103*y.b)
  else true

def worksRow (xs : List Trial) (x : Trial) :=
  ((x.aLo != 0) && (x.bLo != 0) && x.aLo.ble x.a && x.a.ble x.aHi &&
   x.bLo.ble x.b && x.b.ble x.bHi) && xs.all (good x)

theorem unpack {rows : List Trial} (h : rows.all (worksRow rows) = true)
    (card middle : Bool) : Works (usingAxes trio) (timing card middle) rows := by
  rw [same]
  refine (exactTest three _ (by intro;unfold three;omega)
    (by intro x y z;unfold three;omega) rows).mpr ?_
  intro x hx y hy ord
  simp only [List.all_eq_true,worksRow,Bool.and_eq_true,Nat.ble_eq] at h
  have a := h x hx
  have b := h y hy
  have d := a.2 y hy
  unfold three at ord
  simp [good, ord.1, ord.2.1, ord.2.2] at d
  cases card <;> cases middle <;> simp [timing] <;> omega

def Separates (x y : Trial) :=
  97*x.aLo > 103*y.aHi ∧ 97*x.bLo > 103*y.bHi ∧
  97*x.a > 103*y.a ∧ 97*x.b > 103*y.b

instance (x y : Trial) : Decidable (Separates x y) := by unfold Separates;infer_instance

def Up (x y : Trial) (j : Axis) := value j y < value j x

def Split (x y z u v w : Trial) :=
  ∀ k : Axis, (Up x y k → ¬Up z u k) ∧ (Up x y k → ¬Up v w k) ∧
    (Up z u k → ¬Up v w k)

instance (x y z u v w : Trial) : Decidable (Split x y z u v w) := by
  unfold Split Up;infer_instance

theorem must {keys : List Axis} {rows : List Trial} {card mid : Bool}
    (h : Works (usingAxes keys) (timing card mid) rows)
    {x y : Trial} (hx : x ∈ rows) (hy : y ∈ rows) (s : Separates x y) :
    ∃ j ∈ keys, Up x y j := by
  apply Classical.byContradiction
  intro e
  have lt : usingAxes keys x y :=
    fun j hj => Nat.le_of_not_gt (fun gt => e ⟨j,hj,gt⟩)
  have low := needed h x hx y hy lt
  unfold Separates at s
  cases card <;> cases mid <;> simp [timing] at low <;> omega

theorem atLeast {keys : List Axis} {rows : List Trial} {card mid : Bool}
    (h : Works (usingAxes keys) (timing card mid) rows)
    {x y z u v w : Trial}
    (mm : x ∈ rows ∧ y ∈ rows ∧ z ∈ rows ∧ u ∈ rows ∧ v ∈ rows ∧ w ∈ rows)
    (ss : Separates x y ∧ Separates z u ∧ Separates v w ∧ Split x y z u v w) :
    3 ≤ keys.length := by
  obtain ⟨hx,hy,hz,hu,hv,hw⟩ := mm
  obtain ⟨sa,sb,sc,d⟩ := ss
  obtain ⟨i,hi,a⟩ := must h hx hy sa
  obtain ⟨j,hj,b⟩ := must h hz hu sb
  obtain ⟨k,hk,c⟩ := must h hv hw sc
  have ij : i ≠ j := by intro e;subst j;exact (d i).1 a b
  have ik : i ≠ k := by intro e;subst k;exact (d i).2.1 a c
  have jk : j ≠ k := by intro e;subst k;exact (d j).2.2 b c
  cases keys with
  | nil => simp at hi
  | cons p ps =>
    cases ps with
    | nil => simp at hi hj; exact False.elim (ij (hi.trans hj.symm))
    | cons q qs =>
      cases qs with
      | nil =>
        simp only [List.mem_cons,List.not_mem_nil,or_false] at hi hj hk
        rcases hi with rfl|rfl <;> rcases hj with rfl|rfl <;> rcases hk with rfl|rfl <;> simp_all
      | cons r rs => simp

/-- Error n/d around the full recorded range for a single card. -/
def tolerant (card : Bool) (n d : Nat) : Band Trial :=
  ⟨fun x => (d-n) * (if card then x.bLo else x.aLo),
    fun x => (d+n) * (if card then x.bHi else x.aHi)⟩

theorem price {xs : List Trial} {keys : List Axis} {card : Bool} {n d : Nat}
    (h : Works (usingAxes keys) (tolerant card n d) xs)
    {x y : Trial} (hx : x ∈ xs) (hy : y ∈ xs) (xy : usingAxes keys x y)
    {l r : Nat} (lo : (if card then x.bLo else x.aLo) = l)
    (hi : (if card then y.bHi else y.aHi) = r) :
    d*(l-r) ≤ n*(l+r) := by
  have t := needed h x hx y hy xy
  change (d-n)*(if card then x.bLo else x.aLo) ≤ (d+n)*(if card then y.bHi else y.aHi) at t
  rw [lo,hi,Nat.sub_mul,Nat.add_mul] at t
  rw [Nat.mul_sub,Nat.mul_add]
  omega

#print axioms price
#print axioms exactTest
#print axioms unpack
#print axioms atLeast
end ClockOrder

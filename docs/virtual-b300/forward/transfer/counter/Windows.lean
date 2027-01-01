import Six
namespace Grain
namespace Three
open ChoiceStudy
set_option maxHeartbeats 5500000

/-- Three actual laws, one representative of each class. -/
inductive Row where
  | old | slow | scalar
  deriving Repr, DecidableEq

def label : Row → Law
  | .old => .legacy
  | .slow => .slowpack
  | .scalar => .scalarpack

theorem distinct {i j : Row} (h : i ≠ j) : group (label i) ≠ group (label j) := by
  cases i <;> cases j <;> first | exact (h rfl).elim | decide

abbrev Triple := Row → Int
abbrev Matrix := Row → Row → Int

/-- In units of the unknown additive offset (one quarter clock). -/
def shift (q : Query) (i : Row) := 4*(q.op.slow-q.op.base (label i))
def lower (q : Query) (k : Int) := (position q k - 32512)/125 + 1
def upper (q : Query) (k : Int) := (position q k + 32511)/125

theorem wide (q : Query) (k : Int) : lower q k + 519 ≤ upper q k := by
  unfold lower upper
  omega

theorem chooseCount (q : Query) (h : Int) :
    ∃ k, lower q k ≤ h ∧ h+260 ≤ upper q k := by
  refine ⟨(125*h + 32511 + 500*(q.op.slow+q.grid))/32512,?_⟩
  unfold lower upper position
  omega

theorem firstCount (q : Query) :
    ∃ k, lower q k + 520 ≤ upper q k ∧ ∀ i, 0 ≤ lower q k + shift q i := by
  let t (i : Row) := 500*(q.op.base (label i)+q.grid)+32512
  let n := max 0 (max (t .old) (max (t .slow) (t .scalar)))
  have nn : 0 ≤ n := Int.le_max_left ..
  refine ⟨125*(n/32512+1),?_,?_⟩
  · unfold lower upper position
    omega
  intro i
  have h : t i ≤ n := by
    unfold n
    cases i <;> omega
  unfold t at h
  unfold lower position shift
  omega

structure Window where
  lo : Triple
  hi : Triple

def member (p : Window) (i : Row) (x : Int) := p.lo i ≤ x ∧ x ≤ p.hi i
def nonneg (p : Window) := ∀ i, 0 ≤ p.lo i
def accepts (B : Matrix) (p : Window) := ∀ i j, p.lo i - p.hi j ≤ B i j

def reading (q : Query) (k : Int) : Window :=
  ⟨fun i => lower q k + shift q i,fun i => upper q k + shift q i⟩

def insert (p : Window) (q : Query) (k : Int) : Window :=
  ⟨fun i => max (p.lo i) ((reading q k).lo i),
   fun i => min (p.hi i) ((reading q k).hi i)⟩

theorem reads (q : Query) (k : Int) (i : Row) (x : Int) :
    member (reading q k) i x ↔ countFrom q (shifted (label i) x) k := by
  simp only [member,reading,lower,upper,position,shift,countFrom,emptyLag,displays,W]
  omega

theorem retained {p : Window} {q : Query} {k : Int} {i : Row} {x : Int}
    (h : member (insert p q k) i x) :
    member p i x ∧ countFrom q (shifted (label i) x) k := by
  rw [← reads]
  simp only [member,insert] at h ⊢
  omega

theorem notNegative {p : Window} (h : nonneg p) (q : Query) (k : Int) :
    nonneg (insert p q k) := by
  intro i
  exact Int.le_trans (h i) (Int.le_max_left ..)

/-- Witnesses use a zero lag and a fixed nonnegative offset in each world.
The two offsets may differ. One pair must support the whole path. -/
def ambiguous {d : Nat} (t : Plan d) (p : Window) :=
  ∃ i j : Row, i ≠ j ∧ ∃ x y : Int, member p i x ∧ member p j y ∧
     possiblePath (shifted (label i) x) (shifted (label j) y) d t

def safe (d : Nat) (B : Matrix) :=
  ∀ {a : Pool} {t : Plan d} {p : Window}, legal a d t → accepts B p → ambiguous t p

theorem link {d : Nat} {t : Plan (d+1)} {p : Window} {k : Int}
    (h : ambiguous (t.2 k) (insert p t.1 k)) : ambiguous t p := by
  obtain ⟨i,j,r,x,y,u,v,b⟩ := h
  obtain ⟨s,w⟩ := retained u
  obtain ⟨l,m⟩ := retained v
  refine ⟨i,j,r,x,y,s,l,?_⟩
  rw [possiblePath]
  exact ⟨k,w,m,b⟩

theorem terminal {B : Matrix} (i j : Row) (h : i ≠ j)
    (x : B i i ≤ 0) (y : B j j ≤ 0) : safe 0 B := by
  intro a t p _ b
  have e := b i i
  have f := b j j
  exact ⟨i,j,h,p.lo i,p.lo j,⟨Int.le_refl _,by omega⟩,⟨Int.le_refl _,by omega⟩,by trivial⟩

#print axioms chooseCount
#print axioms firstCount
#print axioms link
end Three
end Grain

import Std

/-!
Under free packing within an unchanging partition, any partition consistent
with the SM memberships is obtained by collecting forced components into
groups. Describe each group just by how many components of each size it
contains. This models capacity, not block order or scheduling.
-/
namespace GroupTest
structure Group where
  a : Nat  -- 2 slots
  b : Nat  -- 10
  c : Nat  -- 18
  d : Nat  -- 20
  deriving DecidableEq, Repr

def size (g : Group) := 2*g.a + 10*g.b + 18*g.c + 20*g.d
def separate (k : Nat) (g : Group) :=
  (2/k)*g.a + (10/k)*g.b + (18/k)*g.c + (20/k)*g.d
def pack (k : Nat) (g : Group) := size g / k
def count (f : Group → Nat) (gs : List Group) := (gs.map f).sum
def paired (g : Group) : Prop := g.a + g.b + g.c ≤ 1 ∧ g.d ≤ 1
def ok (gs : List Group) := ∀ g ∈ gs, paired g
def covers (gs : List Group) : Prop :=
  count Group.a gs = 3 ∧ count Group.b gs = 1 ∧
  count Group.c gs = 4 ∧ count Group.d gs = 3
def parts (g : Group) := g.a + g.b + g.c + g.d
def same (gs : List Group) :=
  count (pack 4) gs = count (separate 4) gs ∧
  count (pack 8) gs = count (separate 8) gs

theorem component (g : Group) :
    separate 4 g ≤ pack 4 g ∧ separate 8 g ≤ pack 8 g ∧
    ((pack 4 g = separate 4 g ∧ pack 8 g = separate 8 g) ↔ paired g) := by
  simp only [separate, Nat.reduceDiv, pack, size, paired]
  omega

@[simp] theorem cons (f : Group → Nat) (g : Group) (gs : List Group) :
    count f (g::gs) = f g + count f gs := rfl

theorem all_groups (gs : List Group) :
    count (separate 4) gs ≤ count (pack 4) gs ∧
    count (separate 8) gs ≤ count (pack 8) gs ∧ (same gs ↔ ok gs) := by
  induction gs with
  | nil => simp [count,same,ok]
  | cons g gs ih =>
    have h := component g
    have pp : ok (g::gs) ↔ paired g ∧ ok gs := by simp [ok]
    rw [pp, ← h.2.2, ← ih.2.2]
    simp only [same,cons] at ih ⊢
    omega

theorem linear (gs : List Group) (k : Nat) :
    count (separate k) gs = (2/k)*count Group.a gs + (10/k)*count Group.b gs +
                            (18/k)*count Group.c gs + (20/k)*count Group.d gs := by
  induction gs with
  | nil => simp [count]
  | cons g gs ih =>
    simp only [cons,ih,Nat.mul_add]
    unfold separate
    omega

theorem original {gs : List Group} (h : covers gs) (k : Nat) :
    count (separate k) gs = (2/k)*3 + (10/k)*1 + (18/k)*4 + (20/k)*3 := by
  rw [linear,h.1,h.2.1,h.2.2.1,h.2.2.2]

theorem classify {gs : List Group} (h : covers gs) :
    (count (pack 4) gs = 33 ∧ count (pack 8) gs = 15) ↔ ok gs := by
  rw [← (all_groups gs).2.2]
  unfold same
  rw [original h,original h]

-- Number of two-, ten- and eighteen-slot partners respectively.
def two (g : Group) := if g.d = 0 then 0 else g.a
def ten (g : Group) := if g.d = 0 then 0 else g.b
def eighteen (g : Group) := if g.d = 0 then 0 else g.c

theorem one_diff (g : Group) (p : paired g) :
    pack 3 g = separate 3 g + two g + ten g ∧
    pack 5 g = separate 5 g ∧
    pack 6 g = separate 6 g + ten g ∧
    pack 7 g = separate 7 g + two g + ten g + eighteen g ∧
    (pack 7 g = separate 7 g ↔ parts g ≤ 1) := by
  simp only [separate,Nat.reduceDiv,pack,size,two,ten,eighteen,parts]
  unfold paired at p
  split <;> omega

theorem differences {gs : List Group} (valid : ok gs) :
    count (pack 3) gs = count (separate 3) gs + count two gs + count ten gs ∧
    count (pack 5) gs = count (separate 5) gs ∧
    count (pack 6) gs = count (separate 6) gs + count ten gs ∧
    count (pack 7) gs = count (separate 7) gs + count two gs + count ten gs + count eighteen gs ∧
    (count (pack 7) gs = count (separate 7) gs ↔ ∀ g ∈ gs, parts g ≤ 1) := by
  induction gs with
  | nil => simp [count]
  | cons g gs ih =>
    have h := one_diff g (valid _ List.mem_cons_self)
    have t := ih (fun x hx => valid x (List.mem_cons_of_mem _ hx))
    simp only [cons,List.forall_mem_cons]
    rw [← h.2.2.2.2, ← t.2.2.2.2]
    omega

theorem test {gs : List Group} (h : covers gs)
    (seen : count (pack 4) gs = 33 ∧ count (pack 8) gs = 15) :
    count (pack 3) gs = 45 + count two gs + count ten gs ∧
    count (pack 5) gs = 26 ∧
    count (pack 6) gs = 22 + count ten gs ∧
    count (pack 7) gs = 15 + count two gs + count ten gs + count eighteen gs ∧
    (count (pack 7) gs = 15 ↔ ∀ g ∈ gs, parts g ≤ 1) := by
  have t := differences ((classify h).mp seen)
  simp only [original h] at t
  exact t

theorem identified {xs ys : List Group} (x : covers xs) (y : covers ys)
    (hx : count (pack 4) xs = 33 ∧ count (pack 8) xs = 15)
    (hy : count (pack 4) ys = 33 ∧ count (pack 8) ys = 15)
    (e3 : count (pack 3) xs = count (pack 3) ys)
    (e6 : count (pack 6) xs = count (pack 6) ys)
    (e7 : count (pack 7) xs = count (pack 7) ys) :
    count two xs = count two ys ∧ count ten xs = count ten ys ∧
      count eighteen xs = count eighteen ys := by
  have a := test x hx
  have b := test y hy
  omega

#print axioms classify
#print axioms test
#print axioms identified
end GroupTest

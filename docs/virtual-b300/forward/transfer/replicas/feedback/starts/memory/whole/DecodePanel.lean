import SharedBoard
namespace Board.Decode
open Mixtures
set_option maxHeartbeats 2000000

-- A signed launch count or paired difference in each 18-bit field.
structure Row where
  serial : Nat
  low : Int
  width : Nat
  data : Nat
  early : Bool
  expense : Int
  rate : Int

def count (r : Row) (i : Nat) : Int :=
  Int.ofNat ((r.data >>> (18*i)) % 262144) - 131072

def clock (l h : Int) : PanelTimes Nat Row :=
  ⟨Row.low, fun r => r.low + r.width,
    fun m r => min (l*count r m) (h*count r m),
    fun m r => max (l*count r m) (h*count r m)⟩

theorem clockOrdered (l h : Int) (ms : List Nat) : ordered (clock l h) ms := by
  intro r
  simp only [clock]
  exact ⟨by omega, fun _ _ => by omega⟩

abbrev Group := Int × Combo Row
def parts (g : List Group) : Panel Row := g.map Prod.snd

def pos {R : Type} (w : Combo R) : Bool := w.all (fun v => decide (0 ≤ v.1))

theorem posIff {R : Type} (w : Combo R) : pos w = true ↔ positive w := by
  simp only [pos,List.all_eq_true,decide_eq_true_eq,positive]

def choices (ms : List Nat) (w : Combo Nat) : Bool :=
  pos w && decide (0 < sumW w) && w.all fun m => decide (m.2 ∈ ms)

def inGroup (p : PanelTimes Nat Row) (b : Bool) (w : Combo Nat) (g : Group) : Bool :=
  decide (0 ≤ g.1) && (b || decide (g.1 = 0)) &&
  (pos g.2 && (!b || decide (lin g.2 (polarity Row.early) ≤ 0))) &&
  g.2.all fun v =>
    let r := v.2
    decide (0 ≤ r.expense) &&
    decide (lin w (fun m => (difference p).early m r) ≤ r.expense + g.1) &&
    decide (lin w (fun m => (difference p).late m r) ≤ r.expense - g.1)

theorem goodGroup {p : PanelTimes Nat Row} {b : Bool} {w : Combo Nat} {g : Group}
    (ok : inGroup p b w g = true) :
    balanced b Row.early g.2 ∧ fitsGroup (difference p) b w Row.expense g.2 := by
  simp only [inGroup,Bool.and_eq_true,Bool.or_eq_true,posIff,
    Bool.not_eq_true',List.all_eq_true,decide_eq_true_eq] at ok
  obtain ⟨⟨⟨n,k⟩,a,t⟩,q⟩ := ok
  refine ⟨⟨a,fun h => t.resolve_left (by simp [h])⟩,
    g.1,⟨n,fun h => k.resolve_left (by simp [h])⟩,?_⟩
  intro v hv
  have h := q v hv
  exact ⟨h.1.1,h.1.2,h.2⟩

-- Avoid evaluating a zero term in the dual sum.
def sparse (xs : Combo Row) (f : Row → Int) : Int :=
  match xs with
  | [] => 0
  | v::vs => if v.1=0 then sparse vs f else v.1*f v.2 + sparse vs f

theorem sparseEq (xs : Combo Row) (f : Row → Int) : sparse xs f = lin xs f := by
  induction xs with
  | nil => rfl
  | cons h t ih =>
    rw [sparse,lin,ih]
    split
    · rename_i z;rw [z,Int.zero_mul,Int.zero_add]
    · rfl

def atColumn (p : PanelTimes Nat Row) (g : List Group) (z : Int) (m : Nat) : Bool :=
  decide (z ≤ sparse (parts g).flatten (pick Row.early (difference p) m))

theorem cert {p : PanelTimes Nat Row} {b : Bool} {w : Combo Nat} {g : List Group}
    {ms : List Nat} {z : Int}
    (legal : choices ms w = true)
    (rows : g.all (inGroup p b w) = true)
    (cols : ms.all (atColumn p g z) = true) :
    fits (difference p) b ms (parts g) w Row.expense ∧
    separates (difference p) b ms (parts g) Row.early z := by
  simp only [choices,Bool.and_eq_true,posIff,List.all_eq_true,decide_eq_true_eq] at legal
  rw [List.all_eq_true] at rows
  simp only [List.all_eq_true,atColumn,decide_eq_true_eq,sparseEq] at cols
  refine ⟨⟨legal.1.1,legal.1.2,legal.2,?_⟩,⟨?_,cols⟩⟩
  · intro rs h
    obtain ⟨t,ht,rfl⟩ := List.mem_map.mp h
    exact (goodGroup (rows t ht)).2
  · intro rs h
    obtain ⟨t,ht,rfl⟩ := List.mem_map.mp h
    exact (goodGroup (rows t ht)).1
#print axioms cert
end Board.Decode

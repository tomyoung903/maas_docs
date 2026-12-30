import PortClock
/-!
Constructive half of the test. The only instructions in each window are n
FMUL2s. Opening and closing clock reads each take one issue slot. Body grants
cannot coincide with them. Each warp has gaps 1, 2, ... , 2, 1. Arbitrary
idle ticks are legal. Clock positions may move by e in either direction.
We add e to the origin to keep all candidate times nonnegative.
-/
namespace PortClock.Placement
structure Marks where
  a : Nat
  b : Nat
  c : Nat
  d : Nat
  deriving Repr

def Marks.valid (q : Marks) : Bool :=
  q.a != q.c && q.b != q.d && max q.a q.c < min q.b q.d

def inside (e x y : Nat) : Bool := x ≤ y && y ≤ x+2*e

def observed (e : Nat) (r : Sample) (p : Edge) (q : Marks) : Bool :=
  q.valid && inside e r.lo[p.1]! q.a && inside e r.hi[p.1]! q.b &&
  inside e r.lo[p.2]! q.c && inside e r.hi[p.2]! q.d

structure Cursor where
  time : Nat := 0
  x : Nat := 0
  y : Nat := 0
  left : Nat
  right : Nat

structure Op where
  tick : Nat
  rhs : Bool
  deriving Repr

def initial (q : Marks) (n : Nat) : Cursor := {x := q.a+1, y := q.c+1, left := n, right := n}

def openSlot (q : Marks) (t : Nat) : Bool := t != q.a && t != q.b && t != q.c && t != q.d

def enabled (q : Marks) (s : Cursor) (u : Op) : Bool :=
  s.time ≤ u.tick && openSlot q u.tick &&
    if u.rhs then s.right > 0 && s.y ≤ u.tick && u.tick < q.d
    else s.left > 0 && s.x ≤ u.tick && u.tick < q.b

def grant (width : Nat) (s : Cursor) (u : Op) : Cursor :=
  if u.rhs then
    {s with time := u.tick+width,y := u.tick+2,right := s.right-1}
  else
    {s with time := u.tick+width,x := u.tick+2,left := s.left-1}

inductive Execution (width : Nat) (q : Marks) : Cursor → List Op → Prop
  | done {s} : s.left = 0 → s.right = 0 → Execution width q s []
  | more {s u us} : enabled q s u = true →
      Execution width q (grant width s u) us → Execution width q s (u::us)

def check (width : Nat) (q : Marks) (s : Cursor) : List Op → Bool
  | [] => s.left == 0 && s.right == 0
  | u::us => enabled q s u && check width q (grant width s u) us

theorem iffExecution {width q s us} :
    check width q s us = true ↔ Execution width q s us := by
  induction us generalizing s with
  | nil =>
    simp [check]
    exact ⟨fun h => .done h.1 h.2, fun h => by cases h; constructor <;> assumption⟩
  | cons u us ih =>
    simp only [check,Bool.and_eq_true,ih]
    exact ⟨fun h => .more h.1 h.2, fun h => by cases h; constructor <;> assumption⟩

theorem size {width q s us} (h : Execution width q s us) :
    us.length = s.left + s.right := by
  induction h with
  | done l r => simp [l,r]
  | @more s u us a _ ih =>
    simp only [List.length_cons,ih]
    cases h : u.rhs <;> simp [enabled,h,grant] at a ⊢ <;> omega

theorem separation {q s us} (h : Execution 2 q s us) {t : Nat}
    (l : t ≤ s.time ∨ (t ≤ s.x ∧ t ≤ s.y))
    (cap : s.time ≤ max q.b q.d + 1) (ok : t ≤ max q.b q.d + 1) :
    spaced (max q.b q.d) t (us.map Op.tick) := by
  induction h generalizing t with
  | done _ _ => exact ok
  | @more s u us a _ ih =>
    have start : t ≤ u.tick ∧ u.tick < max q.b q.d := by
      cases hx : u.rhs <;> simp [enabled,hx] at a <;> omega
    refine ⟨start.1,ih (Or.inl ?_) ?_ (by omega)⟩
    · cases hx : u.rhs <;> simp [grant,hx]
    · cases hx : u.rhs <;> simp [grant,hx] <;> omega

theorem necessary {q : Marks} {r p e us} (obs : observed e r p q = true)
    (legal : check 2 q (initial q r.n) us = true) :
    feasible e r p = true := by
  have exec := iffExecution.mp legal
  have n := size exec
  simp [initial] at n
  simp [observed,Marks.valid,inside] at obs
  have tight : min q.a q.c + 1 ≤ max q.b q.d + 1 := by omega
  have h := separation exec (t:=min q.a q.c+1) (Or.inr (by simp [initial];omega))
    (by simp [initial]) tight
  have lim := width h
  rw [List.length_map,n] at lim
  simp [feasible,need,lower,upper]
  omega

#print axioms iffExecution
#print axioms necessary
end PortClock.Placement

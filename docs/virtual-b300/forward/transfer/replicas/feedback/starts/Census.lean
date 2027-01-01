import MinimumThree
namespace LaunchState.Panel
set_option maxHeartbeats 1200000

-- An admissible interval of observed durations, expanded by 32 ns.
def cycles (low high : Int) (v : Range) : Range :=
  ⟨low * (max 0 (v.l-32)),high * (v.h+32)⟩

def input (v : Range) := 0 ≤ v.l ∧ v.l ≤ v.h
theorem enough (lo hi : Int) (h : 0 ≤ lo) (j : lo ≤ hi) (v : Range)
    (r : input v) : valid (cycles lo hi v) := by
  unfold input at r
  unfold valid cycles
  have x : 0 ≤ max 0 (v.l-32) := by omega
  have t := Int.mul_le_mul_of_nonneg_right j x
  have y := Int.mul_le_mul_of_nonneg_left (show max 0 (v.l-32) ≤ v.h+32 by omega) (show 0 ≤ hi by omega)
  exact ⟨Int.mul_nonneg h x,Int.le_trans t y⟩

structure Row where
  a : Range
  b : Range
  c : Range

def needed (l h : Int) (v : Row) := size (cycles l h v.a) (cycles l h v.b) (cycles l h v.c)

structure Census where
  one : Nat
  two : Nat
  three : Nat
  deriving DecidableEq

def add (x y : Census) : Census := ⟨x.one+y.one,x.two+y.two,x.three+y.three⟩
def vote (x : Nat) : Census :=
  ⟨if x = 1 then 1 else 0,if x = 2 then 1 else 0,if x = 3 then 1 else 0⟩
def count (l h : Int) : List Row → Census
  | [] => ⟨0,0,0⟩
  | v::t => add (vote (needed l h v)) (count l h t)
def recorded (r : Row) : Bool :=
  decide (0 ≤ r.a.l ∧ r.a.l ≤ r.a.h ∧ 0 ≤ r.b.l ∧ r.b.l ≤ r.b.h ∧ 0 ≤ r.c.l ∧ r.c.l ≤ r.c.h)

theorem join (l h : Int) (x y : List Row) :
    count l h (x++y) = add (count l h x) (count l h y) := by
  induction x with
  | nil => simp [count,add]
  | cons v t ih => simp [count,ih,add,Nat.add_assoc]

def report (r : List Row) (x y : Census) :=
  r.all recorded = true ∧ count 2032 2032 r = x ∧ count 1800 2400 r = y

theorem merge {a b : List Row} {p q r s : Census} (x : report a p q) (y : report b r s) :
    report (a++b) (add p r) (add q s) := by
  simp [report,List.all_append,join,x.1,x.2.1,x.2.2,y.1,y.2.1,y.2.2]

theorem validRow {rs : List Row} {p q : Census} (z : report rs p q) (r : Row) (hr : r ∈ rs)
    (l h : Int) (a : 0 ≤ l) (b : l ≤ h) :
    fit (cycles l h r.a) (cycles l h r.b) (cycles l h r.c) (needed l h r) := by
  have u := List.all_eq_true.mp z.1 r hr
  simp only [recorded,decide_eq_true_eq] at u
  apply existsOfValid <;> apply enough l h a b <;> unfold input <;> omega

#print axioms validRow
#print axioms merge
end LaunchState.Panel

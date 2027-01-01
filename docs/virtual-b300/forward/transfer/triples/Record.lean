import Validate
namespace ThreeSizes.Records
set_option maxRecDepth 50000
set_option maxHeartbeats 6000000

/-- A signed difference on a single tagged input. All forecasts use
ceiling to integer nanoseconds. For a model that finishes earlier
than every observed launch this equals the MAE numerator change. -/
def ns (tick : Nat) : Nat := (125*tick+253)/254

structure Launch where
  blocks : Nat
  times : List Nat
  boardA : List Nat
  boardB : List Nat

def low (u v : List Nat) : Bool :=
  u.all fun t => v.all (fun y => decide (ns t < y))

def fast (r : Launch) : Bool :=
  decide (r.times.length = 6 ∧ r.boardA.length = 21 ∧ r.boardB.length = 21) &&
  low r.times r.boardA && low r.times r.boardB

def exact (xs : List Nat) (x : Box) : Bool :=
  xs.any (fun y => (y:Int) == x.lo) && xs.any (fun y => (y:Int) == x.hi) &&
  xs.all (fun y => decide (x.lo ≤ y ∧ (y:Int) ≤ x.hi))

def same (r : Launch) (a b : Sample) : Bool :=
  decide (a.ticks = b.ticks) && exact r.times a.ticks && exact r.boardA a.recorded && exact r.boardB b.recorded

theorem span {xs : List Nat} {x : Box} (v : exact xs x = true) :
    (∃ y ∈ xs, (y:Int)=x.lo) ∧ (∃ y ∈ xs, (y:Int)=x.hi) ∧
    (∀ y ∈ xs, x.lo ≤ y ∧ (y:Int) ≤ x.hi) := by
  simp only [exact,Bool.and_eq_true,List.all_eq_true,List.any_eq_true,beq_iff_eq,
    decide_eq_true_eq] at v
  exact ⟨v.1.1,v.1.2,v.2⟩

def changeBy (r : Launch) : Int := (ns (r.times[0]?.getD 0) : Int) - ns (r.times[1]?.getD 0)

theorem below {u v : List Nat} (h : low u v = true) {t y : Nat}
    (ht : t ∈ u) (hy : y ∈ v) : ns t < y := by
  have a := List.all_eq_true.mp h t ht
  exact of_decide_eq_true (List.all_eq_true.mp a y hy)

theorem allEarly {r : Launch} (h : fast r = true) {t y : Nat} (ht : t ∈ r.times)
    (hy : y ∈ r.boardA ∨ y ∈ r.boardB) : ns t < y := by
  simp only [fast,Bool.and_eq_true] at h
  rcases hy with yl|yr
  · exact below h.1.2 ht yl
  · exact below h.2 ht yr

def loss (p y : Nat) : Int := ↑(p-y) + (↑(y-p) : Int)

theorem errorDelta {r : Launch} (h : fast r = true) {y : Nat}
    (hy : y ∈ r.boardA ∨ y ∈ r.boardB) :
    loss (ns (r.times[1]?.getD 0)) y - loss (ns (r.times[0]?.getD 0)) y = changeBy r := by
  have z := h
  simp only [fast,Bool.and_eq_true,decide_eq_true_eq] at z
  have n := z.1.1.1
  have c : 0 < r.times.length := by omega
  have d : 1 < r.times.length := by omega
  have e := allEarly h (List.getElem_mem c) hy
  have f := allEarly h (List.getElem_mem d) hy
  simp only [changeBy,List.getElem?_eq_getElem c,List.getElem?_eq_getElem d,Option.getD_some,loss]
  omega

def sizes : List Nat := [37,64,147,148,149,256,512,1024,1792,2368,3072,4096,5888,8192,16384,32768]

def group (rows : List Launch) (a b : Test) (v : Int) : Bool :=
  decide (a.key = b.key ∧ a.arity = b.arity ∧ rows.map Launch.blocks = sizes) &&
  rows.all fast && decide ((rows.map changeBy).sum = v) &&
  (match rows.drop 13 with
   | [x,y,z] => same x a.a b.a && same y a.b b.b && same z a.c b.c
   | _ => false)

end ThreeSizes.Records

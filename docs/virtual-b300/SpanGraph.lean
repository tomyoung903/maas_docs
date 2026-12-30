import WaitGraph
/-!
A span contains consecutive issued instructions of one warp. Its final
instruction may wait on several other spans. Zero is reserved for a
logical signal, counted separately as one event. Each row is indexed
by its position in a certificate. Positions are a proposed ordering,
never timestamps. We validate every edge before drawing a conclusion.
-/
namespace SpanGraph
open WaitGraph
structure Row where
  width : Nat
  previous : List Nat
  deriving Repr
abbrev Rows := List Row
abbrev Node := Nat × Nat
def slots (a : Row) := max 1 a.width

def valid (b i : Nat) (a : Row) : Bool :=
  slots a ≤ b && a.previous.all (fun j => j < i)

def check (b : Nat) : Nat → Rows → Bool
  | _, [] => true
  | i, a::t => valid b i a && check b (i+1) t

def issues (rows : Rows) := (rows.map Row.width).sum
def steps (rows : Rows) := (rows.map slots).sum

def events (rows : Rows) :=
  rows.zipIdx.flatMap fun t => (List.range (slots t.1)).map fun i => (t.2,i)
inductive Needs (rows : Rows) : Node → Node → Prop
  | successive (i j) : Needs rows (i,j+1) (i,j)
  | receipt {i j a b} (target : (a,i) ∈ rows.zipIdx) (source : (b,j) ∈ rows.zipIdx)
      (edge : j ∈ a.previous) : Needs rows (i,slots a-1) (j,slots b-1)

theorem member {b start : Nat} {rows : Rows} (pass : check b start rows = true)
    {a i} (h : (a,i) ∈ rows.zipIdx start) :
    slots a ≤ b ∧ ∀ j ∈ a.previous, j < i := by
  induction rows generalizing start with
  | nil => simp at h
  | cons x xs ih =>
    simp only [check,Bool.and_eq_true] at pass
    simp only [List.zipIdx_cons,List.mem_cons,Prod.mk.injEq] at h
    rcases h with ⟨rfl,rfl⟩|h
    · simpa [valid] using pass.1
    · exact ih pass.2 h

def rank (b : Nat) (x : Node) := x.1*b+x.2
theorem decreases {b} {rows : Rows} (pass : check b 0 rows = true)
    {x y} (h : Needs rows x y) : rank b y < rank b x := by
  cases h with
  | successive i j => simp [rank]
  | @receipt i j a u target source edge =>
    have lt := (member pass target).2 _ edge
    have hi := (member pass source).1
    have lo : 1 ≤ slots u := Nat.le_max_left 1 u.width
    have m := Nat.mul_le_mul_right b (show j+1 ≤ i from lt)
    rw [Nat.succ_mul] at m
    simp only [rank]
    omega

theorem countAux (rows : Rows) (off : Nat) :
    ((rows.zipIdx off).flatMap fun t =>
      (List.range (slots t.1)).map fun i => (t.2,i)).length = steps rows := by
  induction rows generalizing off with
  | nil => simp [steps]
  | cons x xs ih =>
    simp only [List.zipIdx_cons,List.flatMap_cons,List.length_append,
      List.length_map,List.length_range,ih]
    simp [steps]

theorem schedules {b n} {rows : Rows} (pass : check b 0 rows = true)
    {z} (r : Run (Needs rows) (events rows) n z) (halt : Stuck (Needs rows) z) :
    z = [] ∧ n = steps rows := by
  have cert := certified (rank := rank b) (fun _ _ _ _ h => decreases pass h) r halt
  exact ⟨cert.1, cert.2.trans (countAux rows 0)⟩

#print axioms schedules

def Part (b off : Nat) (xs : Rows) (len ops bill : Nat) : Prop :=
  check b off xs = true ∧ xs.length = len ∧ issues xs = ops ∧ steps xs = bill
instance (b off : Nat) (xs : Rows) (len ops bill : Nat) :
    Decidable (Part b off xs len ops bill) := by unfold Part;infer_instance

theorem append (b off : Nat) (xs ys : Rows) :
    check b off (xs++ys) = (check b off xs && check b (off+xs.length) ys) := by
  induction xs generalizing off with
  | nil => simp [check]
  | cons x xs ih =>
    simp only [List.cons_append,List.length_cons,check,ih,Bool.and_assoc]
    rw [show off+1+xs.length = off+(xs.length+1) by omega]
theorem join {b off i j a c h k : Nat} {xs ys}
    (p : Part b off xs i a h) (q : Part b (off+i) ys j c k) :
    Part b off (xs++ys) (i+j) (a+c) (h+k) := by
  obtain ⟨px,ix,ax,hx⟩ := p
  obtain ⟨py,iy,ay,hy⟩ := q
  refine ⟨by rw [append,px,ix,py];rfl, by simp [ix,iy],?_,?_⟩
  · simp only [issues,List.map_append,List.sum_append] at ax ay ⊢
    rw [ax,ay]
  · simp only [steps,List.map_append,List.sum_append] at hx hy ⊢
    rw [hx,hy]

theorem result {b len ops bill n : Nat} {rows : Rows}
    (ok : Part b 0 rows len ops bill)
    {z} (r : Run (Needs rows) (events rows) n z) (halt : Stuck (Needs rows) z) :
    z = [] ∧ n = bill ∧ issues rows = ops := by
  obtain ⟨h,_,l,m⟩ := ok
  have done := schedules h r halt
  exact ⟨done.1, done.2.trans m, l⟩
#print axioms result

end SpanGraph

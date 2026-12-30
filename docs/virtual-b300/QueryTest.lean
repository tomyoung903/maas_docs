import GroupTest

/-! Adaptive query lower bound for exactly the floor-packing experiment.
Only widths 1 through 8 are allowed. Assume an exact, always supported
capacity oracle. The result concerns the histogram of group sizes, never
which SMs are grouped or whether the oracle is realized in silicon. -/
namespace GroupTest

abbrev Class := Nat × Nat × Nat
def counts (gs : List Group) : Class := (count two gs, count ten gs, count eighteen gs)
def query (gs : List Group) (k : Nat) := count (pack k) gs
def plausible (gs : List Group) : Prop := covers gs ∧ query gs 4 = 33 ∧ query gs 8 = 15
def recover (gs : List Group) : Class :=
  let b := query gs 6 - 22
  let a := query gs 3 - (45+b)
  let c := query gs 7 - (15+a+b)
  (a,b,c)

theorem three_suffice {gs : List Group} (valid : plausible gs) :
    recover gs = counts gs := by
  have := test valid.1 valid.2
  simp only [recover,query,counts,Prod.mk.injEq]
  omega

-- A deterministic adaptive decision tree. Each path has finite depth.
inductive Policy where
  | done (report : Class)
  | ask (width : Fin 8) (next : Nat → Policy)

def output (world : List Group) : Policy → Class
  | .done result => result
  | .ask w more => output world (more (query world (w.val+1)))

def questions (world : List Group) : Policy → List Nat
  | .done _ => []
  | .ask w more => (w.val+1)::questions world (more (query world (w.val+1)))

theorem skips {a b : List Group} {k : Nat}
    (same : ∀ w : Fin 8, w.val+1 ≠ k → query a (w.val+1) = query b (w.val+1))
    (p : Policy) (skip : k ∉ questions a p) : output a p = output b p := by
  induction p with
  | done => rfl
  | ask w more ih =>
    simp only [questions,List.mem_cons,not_or] at skip
    simp only [output]
    rw [← same w (Ne.symm skip.1)]
    exact ih _ skip.2

def accurate (p : Policy) := ∀ g, plausible g → output g p = counts g

theorem must_ask {p : Policy} (correct : accurate p) {a b : List Group} {k : Nat}
    (va : plausible a) (vb : plausible b)
    (same : ∀ w : Fin 8, w.val+1 ≠ k → query a (w.val+1) = query b (w.val+1))
    (different : counts a ≠ counts b) : k ∈ questions a p := by
  by_cases h : k ∈ questions a p
  · exact h
  have contradiction := skips same p h
  rw [correct a va,correct b vb] at contradiction
  exact False.elim (different contradiction)

-- Combine a, b and c of the 20-slot components with components of
-- sizes 2, 10 and 18 respectively. These four worlds have the same
-- observations at widths 1, 2, 4 and 8. Each neighbor changes just one reading.
def exampleGroups (a b c : Nat) : List Group :=
  List.replicate a ⟨1,0,0,1⟩ ++ List.replicate b ⟨0,1,0,1⟩ ++
  List.replicate c ⟨0,0,1,1⟩ ++ List.replicate (3-a) ⟨1,0,0,0⟩ ++
  List.replicate (1-b) ⟨0,1,0,0⟩ ++ List.replicate (4-c) ⟨0,0,1,0⟩ ++
  List.replicate (3-(a+b+c)) ⟨0,0,0,1⟩

def focus := exampleGroups 1 0 1
def near3 := exampleGroups 0 0 2
def near6 := exampleGroups 0 1 1
def near7 := exampleGroups 1 0 0

theorem lower {p : Policy} (v : accurate p) :
    3 ∈ questions focus p ∧ 6 ∈ questions focus p ∧ 7 ∈ questions focus p := by
  have all : plausible focus ∧ plausible near3 ∧ plausible near6 ∧ plausible near7 := by
    unfold plausible covers
    decide +kernel
  exact ⟨must_ask v all.1 all.2.1 (by decide +kernel) (by decide +kernel),
         must_ask v all.1 all.2.2.1 (by decide +kernel) (by decide +kernel),
         must_ask v all.1 all.2.2.2 (by decide +kernel) (by decide +kernel)⟩

def optimal : Policy :=
  .ask 2 fun r3 => .ask 5 fun r6 => .ask 6 fun r7 =>
    let b := r6 - 22
    let a := r3 - (45+b)
    .done (a,b,r7-(15+a+b))

theorem upper : accurate optimal ∧ ∀ g, questions g optimal = [3,6,7] := by
  constructor
  · exact fun _ val => three_suffice val
  · intro g; rfl

#print axioms lower
#print axioms upper
end GroupTest

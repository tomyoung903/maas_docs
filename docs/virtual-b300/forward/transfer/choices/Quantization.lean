import FixedOptimal
namespace ChoiceStudy.Quantized
set_option maxHeartbeats 2200000

def encode (q : Int) := (125*q+1015)/1016
def low (v : Int) := (1016*(v-1))/125+1
def high (v : Int) := 1016*v/125
def middle (v : Int) := (low v + high v)/2

theorem cell (q v : Int) :
    encode q = v ↔ low v ≤ q ∧ q ≤ high v := by
  unfold encode low high
  omega

theorem width (v : Int) : 7 ≤ high v - low v ∧ high v - low v ≤ 8 := by
  unfold high low
  omega

theorem precision (q : Int) : close 4 q (middle (encode q)) := by
  have w := width (encode q)
  have z := (cell q _).mp rfl
  unfold middle close
  omega

theorem unavoidable (guess : Int → Int) :
    ∃ q, ¬close 3 q (guess (encode q)) := by
  by_cases h : close 3 57 (guess (encode 57))
  · refine ⟨65,?_⟩
    rw [show encode 57 = 8 by decide +kernel] at h
    rw [show encode 65 = 8 by decide +kernel]
    unfold close at *
    omega
  · exact ⟨57,h⟩

/-- g is the known grid term in quarter ticks, subtracted after decoding. -/
def observed (e : Int) (x : Test) (u : World) (g v : Int) :=
  ∃ q, encode q = v ∧ possible e x u (q-g)

theorem center {e g v : Int} {x : Test} {u : World} (h : observed e x u g v) :
    possible (e+4) x u (middle v-g) := by
  obtain ⟨q,rfl,k⟩ := h
  have b := precision q
  unfold possible close at *
  omega

/-- A single intersection of nonnegative integer intervals in the
unknown common offset. Keep the full cell, not just its center. -/
def inInterval (e : Int) (x : Test) (u : World) (g v : Int) :=
  let a := signal x {u with overhead := 0}
  low v-g-a-e ≤ u.overhead ∧ u.overhead ≤ high v-g-a+e

theorem decode {e : Int} (he : 0 ≤ e) (x : Test) (u : World) (g v : Int) :
    observed e x u g v ↔ inInterval e x u g v := by
  have l := width v
  simp only [observed,cell,possible,inInterval,close,signal]
  constructor
  · rintro ⟨q,h⟩
    omega
  · intro h
    refine ⟨max (low v) (signal x u+g-e),?_⟩
    unfold signal
    omega

def same {a : Pool} (e : Int) (u v : World) : {k : Nat} → Tree a k → Prop
  | 0,_ => True
  | _+1,t => ∃ g z, observed e t.probe u g z ∧ observed e t.probe v g z ∧
    same e u v (t.rest (middle z-g))

theorem lift {a : Pool} {n : Nat} (t : Tree a n) (u v : World) (e : Int) :
    same e u v t → Tree.sharedPath (e+4) u v t := by
  induction n with
  | zero => intro _;trivial
  | succ n ih =>
    rintro ⟨g,z,l,r,h⟩
    exact ⟨middle z-g,⟨center l,center r⟩,ih _ h⟩

theorem transfer {a : Pool} {n : Nat} {t : Tree a n} {e f : Int}
    (sol : t.solves f) (le : e+4 ≤ f) (u v : World) (i : good u) (j : good v) :
    same e u v t → u.law = v.law :=
  fun h => Tree.stable le sol u v i j (lift _ u v e h)

#print axioms transfer
#print axioms decode
#print axioms unavoidable
end ChoiceStudy.Quantized

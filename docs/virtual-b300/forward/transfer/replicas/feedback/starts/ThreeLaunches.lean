import AdditiveCheck
namespace ThreeLaunches
set_option maxHeartbeats 2400000

structure Event where
  index : Nat
  prior : Nat
  warm : Nat
  last : Nat
  deriving Repr, DecidableEq

structure Reading where
  one : Nat
  two : Nat
  three : Nat
  deriving Repr, DecidableEq

-- At a qualifying observation, the final target is followed by two
-- primers of the next observation, with no intervening sweep.
def extract (qualifier : Nat) : List Event → List Reading
  | [] => []
  | [_] => []
  | a::b::rest =>
    let later := extract qualifier (b::rest)
    if a.index = qualifier then ⟨a.last,b.prior,b.warm⟩ :: later else later

theorem adjacent (q : Nat) (xs : List Event) (r : Reading) :
    r ∈ extract q xs ↔
     ∃ a b left right, xs = left ++ a::b::right ∧
      a.index = q ∧ r = ⟨a.last,b.prior,b.warm⟩ := by
  induction xs with
  | nil =>
    constructor
    · simp [extract]
    · rintro ⟨a,b,l,t,e,_⟩; simp at e
  | cons x l ih =>
    cases l with
    | nil =>
      constructor
      · simp [extract]
      · rintro ⟨a,b,l,t,e,_⟩
        have z := congrArg List.length e
        simp at z
        omega
    | cons y t =>
      have e : r ∈ extract q (x::y::t) ↔
        (x.index=q ∧ r=⟨x.last,y.prior,y.warm⟩) ∨ r ∈ extract q (y::t) := by
        by_cases h : x.index = q <;> simp [extract,h]
      rw [e,ih]
      constructor
      · rintro (⟨a,b⟩|⟨a,b,l,u,g,j,k⟩)
        · exact ⟨x,y,[],t,rfl,a,b⟩
        · exact ⟨a,b,x::l,u,by simp [g],j,k⟩
      · rintro ⟨a,b,l,u,g,j,k⟩
        cases l with
        | nil =>
          simp at g
          exact .inl (by rw [g.1,g.2.1];exact ⟨j,k⟩)
        | cons z s =>
          simp at g
          exact .inr ⟨a,b,s,u,g.2,j,k⟩

def change (r : Reading) : Int := r.one - (r.two:Int)

def put (a : Int) : List Int → List Int
  | [] => [a]
  | b::bs => if a ≤ b then a::b::bs else b::put a bs

def ordered : List Int → List Int
  | [] => []
  | a::t => put a (ordered t)

theorem put_perm (a : Int) (xs : List Int) : (put a xs).Perm (a::xs) := by
  induction xs with
  | nil => exact List.Perm.refl _
  | cons b t ih =>
    rw [put]
    split
    · exact List.Perm.refl _
    · exact (List.Perm.cons b ih).trans (List.Perm.swap a b t)

theorem put_pairwise (a : Int) (xs : List Int) (h : xs.Pairwise (· ≤ ·)) :
    (put a xs).Pairwise (· ≤ ·) := by
  induction xs with
  | nil => simp [put]
  | cons b t ih =>
    rw [put]
    have d := List.pairwise_cons.mp h
    split
    next ha =>
      refine List.pairwise_cons.mpr ⟨?_,h⟩
      intro x hx
      rcases List.mem_cons.mp hx with rfl | hx
      · exact ha
      · exact Int.le_trans ha (d.1 x hx)
    next ha =>
      refine List.pairwise_cons.mpr ⟨?_,ih d.2⟩
      intro x hx
      rcases List.mem_cons.mp ((put_perm a t).mem_iff.mp hx) with rfl | hx
      · omega
      · exact d.1 x hx

theorem ordered_valid (xs : List Int) :
    (ordered xs).Perm xs ∧ (ordered xs).Pairwise (· ≤ ·) := by
  induction xs with
  | nil => simp [ordered]
  | cons a t h =>
    rw [ordered]
    exact ⟨(put_perm a (ordered t)).trans (List.Perm.cons a h.1),put_pairwise a _ h.2⟩

#print axioms ordered_valid

def twiceMedian (xs : List Int) : Int :=
  let ys := ordered xs
  ys[(ys.length-1)/2]?.getD 0 + ys[ys.length/2]?.getD 0

-- Every term uses units of 1/4064 ns, including half-integral medians.
def error (p : Reading) (rs : List Reading) : Nat :=
  (2000*change p - 2032*twiceMedian (rs.map change)).natAbs
def baseline (rs : List Reading) : Nat :=
  (2032*twiceMedian (rs.map change)).natAbs

-- A positive drop prediction beats zero exactly when the observed
-- paired median exceeds half that prediction. This remains signed.
theorem wins (d m : Int) :
    (d-m).natAbs < m.natAbs ↔ (0 < d ∧ d < 2*m) ∨ (d < 0 ∧ 2*m < d) := by omega

theorem test (p : Reading) (rs : List Reading) (positive : p.two < p.one) :
    error p rs < baseline rs ↔ 1000*change p < 2032*twiceMedian (rs.map change) := by
  unfold error baseline
  rw [wins];unfold change;omega

#print axioms adjacent
#print axioms test
end ThreeLaunches

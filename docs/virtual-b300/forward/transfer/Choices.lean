import Corrections
/-!
The interval certificate is equivalent to making independent choices of a
measurement and a simulated time inside each pair of closed intervals.
Both choices may be rational. The operator and size offsets are shared.
No assumption about a discrete selection from the eight rules is needed.
-/
namespace Corrections
def satisfies (r : Row) (b s e d : Int) : Prop :=
  ∃ m z n y : Int, 0 < m ∧ r.fast*m ≤ z ∧ z ≤ r.slow*m ∧
                     0 < n ∧ r.low*n ≤ y ∧ y ≤ r.high*n ∧
    (d-e)*y*m ≤ (b*m+s*z)*n ∧ (b*m+s*z)*n ≤ (d+e)*y*m

theorem pickModel (l h s b a : Int) (m : l ≤ h) (ok : 0 ≤ s)
    (left : b+s*l ≤ a) (right : a ≤ b+s*h) :
    ∃ t z : Int, 0 < t ∧ l*t ≤ z ∧ z ≤ h*t ∧ a*t = b*t+s*z := by
  by_cases p : s = 0
  · subst s
    simp only [Int.zero_mul,Int.add_zero] at left right
    exact ⟨1,l,by decide,by omega,by omega,by simp;omega⟩
  refine ⟨s,a-b,by omega,?_,?_,?_⟩
  · rw [Int.mul_comm l s];omega
  · rw [Int.mul_comm h s];omega
  · rw [Int.mul_sub,Int.mul_comm s a,Int.mul_comm s b];omega

theorem pickMeasure (l h u v a : Int) (pos : 0 < l) (m : l ≤ h)
    (ord : u ≤ v) (ok : 0 < v)
    (left : u*l ≤ a) (right : a ≤ v*h) :
    ∃ t y : Int, 0 < t ∧ l*t ≤ y ∧ y ≤ h*t ∧ u*y ≤ a*t ∧ a*t ≤ v*y := by
  by_cases p : a ≤ v*l
  · exact ⟨1,l,by decide,by omega,by omega,by omega,by omega⟩
  refine ⟨v,a,ok,?_,?_,?_,Int.le_of_eq (Int.mul_comm a v)⟩
  · rw [Int.mul_comm l v];omega
  · rw [Int.mul_comm h v];omega
  · rw [Int.mul_comm a v]
    have := Int.mul_pos ok pos
    exact Int.mul_le_mul_of_nonneg_right ord (by omega)

theorem withinRow (r : Row) (x : Nat → Int) (s e d : Int)
    (validRow : valid r) (nonneg : 0 ≤ s) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    satisfies r (x r.op - x r.size) s e d ↔ covers x s e d r := by
  let b := x r.op - x r.size
  obtain ⟨lp,lh,_,fs⟩ := validRow
  have le := Int.mul_le_mul_of_nonneg_left fs nonneg
  have lo := Int.mul_le_mul_of_nonneg_left lh (by omega : 0 ≤ d-e)
  have hi := Int.mul_le_mul_of_nonneg_right (by omega : d-e ≤ d+e)
    (Int.le_trans (Int.le_of_lt lp) lh)
  constructor
  · rintro ⟨m,z,n,y,mp,fl,fh,np,yl,yh,left,right⟩
    have a := Int.mul_le_mul_of_nonneg_left fl nonneg
    have c := Int.mul_le_mul_of_nonneg_left fh nonneg
    have f := Int.mul_le_mul_of_nonneg_left yl (by omega : 0 ≤ d-e)
    have g := Int.mul_le_mul_of_nonneg_left yh (by omega : 0 ≤ d+e)
    rw [← Int.mul_assoc] at a
    rw [← Int.mul_assoc] at g
    rw [← Int.mul_assoc] at c
    rw [← Int.mul_assoc] at f
    constructor
    · have lhs := Int.mul_le_mul_of_nonneg_right f (Int.le_of_lt mp)
      have rhs := Int.mul_le_mul_of_nonneg_right
        (Int.add_le_add_left c (b*m)) (Int.le_of_lt np)
      rw [← Int.add_mul] at rhs
      rw [Int.mul_right_comm _ n m] at lhs
      exact Int.le_of_mul_le_mul_right (Int.le_of_mul_le_mul_right
        (Int.le_trans lhs (Int.le_trans left rhs)) np) mp
    · have lhs := Int.mul_le_mul_of_nonneg_right
        (Int.add_le_add_left a (b*m)) (Int.le_of_lt np)
      have rhs := Int.mul_le_mul_of_nonneg_right g (Int.le_of_lt mp)
      rw [← Int.add_mul] at lhs
      rw [Int.mul_right_comm _ n m] at rhs
      exact Int.le_of_mul_le_mul_right (Int.le_of_mul_le_mul_right
        (Int.le_trans lhs (Int.le_trans right rhs)) np) mp
  · rintro ⟨left,right⟩
    let a := max (b+s*r.fast) ((d-e)*r.low)
    obtain ⟨m,z,mp,fl,fh,f⟩ := pickModel r.fast r.slow s b a fs nonneg
      (by unfold a;omega) (by unfold a b;omega)
    obtain ⟨n,y,np,yl,yh,j,k⟩ := pickMeasure r.low r.high (d-e) (d+e) a lp lh
      (by omega) (by omega) (by unfold a;omega) (by unfold a b;omega)
    refine ⟨m,z,n,y,mp,fl,fh,np,yl,yh,?_,?_⟩
    · have h := Int.mul_le_mul_of_nonneg_right j (Int.le_of_lt mp)
      rw [Int.mul_right_comm a n m,f] at h
      exact h
    · have h := Int.mul_le_mul_of_nonneg_right k (Int.le_of_lt mp)
      rw [Int.mul_right_comm a n m,f] at h
      exact h

#print axioms withinRow

def realizable (rows : Data) (free : Bool) (e d : Int) :=
  ∃ (k : Int) (x : Nat → Int) (s : Int), 0 < k ∧ 0 ≤ s ∧
    (free = false → s=k*d) ∧
    ∀ r ∈ rows, satisfies r (x r.op - x r.size) s (k*e) (k*d)

/-- Rational error targets between 0 and 100 percent. -/
theorem exactIntervals (rows : Data) (free : Bool) (e d : Int)
    (ranges : ∀ r ∈ rows, valid r)
    (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable rows free e d ↔ admits rows free e d := by
  have each (k : Int) (x : Nat → Int) (s : Int)
      (kp : 0 < k) (sn : 0 ≤ s) (r : Row) (mem : r ∈ rows) :=
    withinRow r x s (k*e) (k*d) (ranges r mem) sn (Int.mul_pos kp pos)
      (Int.mul_nonneg (Int.le_of_lt kp) p)
      (Int.mul_le_mul_of_nonneg_left q (Int.le_of_lt kp))
  constructor
  · rintro ⟨k,x,s,kp,sn,fix,seen⟩
    exact ⟨k,kp,x,s,sn,fix,fun r mem => (each k x s kp sn r mem).mp (seen r mem)⟩
  · rintro ⟨k,kp,x,s,sn,fix,seen⟩
    exact ⟨k,x,s,kp,sn,fix,fun r mem => (each k x s kp sn r mem).mpr (seen r mem)⟩

#print axioms exactIntervals
end Corrections

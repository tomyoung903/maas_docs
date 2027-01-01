import Windows
namespace Grain.Three
open ChoiceStudy
set_option maxHeartbeats 3600000

def covers (C : Matrix) (q : Query) := ∀ i j, shift q i - shift q j ≤ C i j

/-- A single local test for the induction. C bounds the probe's contrasts.
The adversary can choose either successor after seeing the probe. -/
def relation (B C X Y : Matrix) :=
  (∀ i j, B i j ≤ X i j ∧ B i j ≤ Y i j ∧
          C i j - 519 ≤ X i j ∧ C i j - 519 ≤ Y i j) ∧
  (∀ i j k m, B i j + C k m ≤ X i m + Y k j + 260 ∧
             B i j + C k m ≤ Y i m + X k j + 519)

theorem minOfThree (f : Triple) : ∃ i, ∀ j, f i ≤ f j := by
  by_cases h : f .old ≤ f .slow
  · by_cases h' : f .old ≤ f .scalar
    · exact ⟨.old, by intro j; cases j <;> omega⟩
    · exact ⟨.scalar, by intro j; cases j <;> omega⟩
  by_cases h' : f .slow ≤ f .scalar
  · exact ⟨.slow, by intro j; cases j <;> omega⟩
  exact ⟨.scalar, by intro j; cases j <;> omega⟩

theorem smallest (f : Matrix) : ∃ i j, ∀ k m, f i j ≤ f k m := by
  classical
  let g (i : Row) := Classical.choose (minOfThree (f i))
  obtain ⟨i,h⟩ := minOfThree (fun j => f j (g j))
  refine ⟨i,g i,?_⟩
  intro k m
  exact Int.le_trans (h k) (Classical.choose_spec (minOfThree (f k)) m)

theorem added {B C X : Matrix} {p : Window} {q : Query} {k : Int}
    (b : accepts B p) (c : covers C q)
    (r : ∀ i j, B i j ≤ X i j ∧ C i j - 519 ≤ X i j)
    (lo : ∀ i j, lower q k ≤ p.hi j + X i j - shift q i)
    (hi : ∀ i j, p.lo i - X i j - shift q j ≤ upper q k) :
    accepts X (insert p q k) := by
  intro i j
  have e := b i j
  have g := c i j
  have t := r i j
  have w := wide q k
  have m := lo i j
  have n := hi i j
  simp only [insert,reading]
  omega

theorem move {B C X Y : Matrix} {p : Window} {q : Query} (r : relation B C X Y)
    (b : accepts B p) (c : covers C q) :
    ∃ k, accepts X (insert p q k) ∨ accepts Y (insert p q k) := by
  obtain ⟨g,h,s⟩ := smallest (fun i j => p.hi j + Y i j - shift q i)
  obtain ⟨k,u,v⟩ := chooseCount q (p.hi h + Y g h - shift q g)
  refine ⟨k,?_⟩
  by_cases d : ∀ i j, p.lo i - Y i j - shift q j ≤ upper q k
  · right
    exact added b c (fun i j => ⟨(r.1 i j).2.1,(r.1 i j).2.2.2⟩)
      (fun i j => Int.le_trans u (s i j)) d
  left
  obtain ⟨i,t⟩ := Classical.not_forall.mp d
  obtain ⟨m,e⟩ := Classical.not_forall.mp t
  apply added b c (fun i j => ⟨(r.1 i j).1,(r.1 i j).2.2.1⟩)
  · intro a j
    have d1 := b i j
    have d2 := c a m
    have d3 := (r.2 i j a m).2
    have d4 := wide q k
    omega
  · intro a j
    have d1 := b a h
    have d2 := c g j
    have d3 := (r.2 a h g j).1
    omega

def usable (d : Nat) (B : Matrix) (q : Query) :=
  ∃ C X Y, covers C q ∧ relation B C X Y ∧ safe d X ∧ safe d Y

theorem extendSafe {d : Nat} {B : Matrix}
    (r : ∀ {a : Pool} {q : Query}, admissible a q → usable d B q) : safe (d+1) B := by
  intro a t p h b
  rw [legal] at h
  obtain ⟨_,_,_,c,m,x,y⟩ := r h.1
  obtain ⟨k,e|e⟩ := move m b c
  · exact link (k:=k) (x (h.2 k) e)
  · exact link (k:=k) (y (h.2 k) e)

#print axioms move
#print axioms extendSafe
end Grain.Three

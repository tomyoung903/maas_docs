import Seventeen
import NoSeventeen
namespace Grain
open ChoiceStudy
set_option maxHeartbeats 4600000

theorem baseCompare {u v : World} (g : good u) (h : good v) (m : agree study u v) :
    same (500*392+125*sharedOffset u) (500*392+125*sharedOffset v) := by
  have a (l : Law) : (lowTest 392).op.base l + (lowTest 392).grid = 392 := by
    cases l <;> decide
  have b := lift g h (q := lowTest 392) (by decide +kernel) (m _ (by decide +kernel))
  rwa [a,a] at b

theorem splitEarly {u v : World} (g : good u) (h : good v)
    (c : agree study u v) (l : group u.law = .early) (r : group v.law ≠ .early) : False := by
  have p := baseCompare g h c
  have t := lift g h (q:=fork.question) (by decide +kernel) (c _ (by decide +kernel))
  have lo : fork.question.op.base u.law ≤ 912 := by
    cases e : u.law <;> simp [e,group] at l <;> decide
  have hi : 1218 ≤ fork.question.op.base v.law := by
    cases e : v.law <;> simp [e,group] at r <;> decide
  obtain ⟨k,a,b⟩ := p
  obtain ⟨z,f,j⟩ := t
  unfold displays W at a b f j
  omega

theorem notBoth (a b : Int)
    (l : same (500*392+125*a) (500*392+125*b))
    (r : same (500*493+125*a) (500*726+125*b))
    (s : same (500*526+125*a) (500*759+125*b)) : False := by
  obtain ⟨i,t,u⟩ := l
  obtain ⟨j,v,w⟩ := r
  obtain ⟨k,x,y⟩ := s
  unfold displays W at t u v w x y
  have : k ≤ j ∨ j+1 ≤ k := by omega
  rcases this with h|h <;> omega

theorem splitLast {u v : World} (g : good u) (h : good v)
    (c : agree study u v) (l : group u.law = .packed) (r : group v.law = .scalar) : False := by
  have w : v.law = .scalarpack := by
    cases e : v.law <;> simp [e,group] at r <;> rfl
  by_cases p : u.law = .slowpack
  · exact detectPair u v g h p w (fun q i => c q (List.mem_cons_of_mem _ i))
  have a : slope.base u.law = 444 := by
    cases e : u.law <;> simp [e,group] at l p <;> decide
  have b : slope.base v.law = 677 := by rw [w];decide
  have t := lift g h (q:=s 587) (by decide +kernel) (c _ (by decide +kernel))
  have k := lift g h (q:=s 620) (by decide +kernel) (c _ (by decide +kernel))
  simp only [s,a,b] at t k
  exact notBoth _ _ (baseCompare g h c) t k

theorem detectThree : identifies study := by
  intro u v g h c
  cases e : group u.law <;> cases f : group v.law
  · rfl
  · exact False.elim (splitEarly g h c e (by rw [f];decide))
  · exact False.elim (splitEarly g h c e (by rw [f];decide))
  · exact False.elim (splitEarly h g (swapped c) f (by rw [e];decide))
  · rfl
  · exact False.elim (splitLast g h c e f)
  · exact False.elim (splitEarly h g (swapped c) f (by rw [e];decide))
  · exact False.elim (splitLast h g (swapped c) f e)
  · rfl

theorem pairSharp (a : Pool) (n : Nat) :
    (∃ xs : List Query, xs.length ≤ n ∧ (∀ q ∈ xs, admissible a q) ∧
      separates xs .slowpack .scalarpack) ↔ 17 ≤ n := by
  constructor
  · rintro ⟨xs,h,v,z⟩
    exact Nat.le_trans (minimumPair v z) h
  · exact fun h => ⟨menu,by rw [many.1];exact h,validMenu a,detectPair⟩

theorem menuSharp (a : Pool) (n : Nat) :
    (∃ xs : List Query, xs.length ≤ n ∧ (∀ q ∈ xs, admissible a q) ∧ identifies xs) ↔
      18 ≤ n := by
  constructor
  · rintro ⟨xs,h,v,z⟩
    exact Nat.le_trans (minimumMenu v z) h
  · exact fun h => ⟨study,by rw [many.2];exact h,fromPool a,detectThree⟩

#print axioms pairSharp
#print axioms menuSharp
end Grain

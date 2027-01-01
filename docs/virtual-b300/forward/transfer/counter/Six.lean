import Five
namespace Grain
open ChoiceStudy
set_option maxHeartbeats 4000000

def six : Plan 6 := ask fork.question fun _ => five

theorem sixOK (a : Pool) : legal a 6 six := by
  rw [six,legalNext]
  exact ⟨fromPool a _ (List.mem_cons_self ..),fun _ => fiveOK a⟩

theorem tailFive {u v : World} (k : possiblePath u v 6 six) : possiblePath u v 5 five := by
  rw [six,next] at k
  obtain ⟨_,_,_,p⟩ := k
  exact p

theorem early {u v : World} (g : good u) (h : good v) (c : possiblePath u v 6 six)
    (l : group u.law = .early) (r : group v.law ≠ .early) : False := by
  rw [six,next] at c
  obtain ⟨i,x,y,t⟩ := c
  rw [five,next] at t
  obtain ⟨j,p,q,_⟩ := t
  have a (f : Law) : (lowTest 392).op.base f + (lowTest 392).grid = 392 := by
    cases f <;> decide
  have z := lift g h (q:=lowTest 392) (by decide +kernel) ⟨j,p,q⟩
  have b := lift g h (q:=fork.question) (by decide +kernel) ⟨i,x,y⟩
  rw [a,a] at z
  have lo : fork.question.op.base u.law ≤ 912 := by
    cases e : u.law <;> simp [e,group] at l <;> decide
  have hi : 1218 ≤ fork.question.op.base v.law := by
    cases e : v.law <;> simp [e,group] at r <;> decide
  obtain ⟨_,d,e⟩ := z
  obtain ⟨_,m,n⟩ := b
  unfold displays W at d e m n
  omega

theorem packed {u v : World} (g : good u) (h : good v) (p : possiblePath u v 6 six)
    (l : group u.law = .packed) (r : group v.law = .scalar) : False := by
  have w : v.law = .scalarpack := by
    cases e : v.law <;> simp [e,group] at r <;> rfl
  exact fiveSplit ⟨g,h,l,w⟩ (tailFive p)

theorem sixSplit : resolves six := by
  intro u v g h c
  cases e : group u.law <;> cases f : group v.law
  · rfl
  · exact False.elim (early g h c e (by rw [f];decide))
  · exact False.elim (early g h c e (by rw [f];decide))
  · exact False.elim (early h g (pathSwap c) f (by rw [e];decide))
  · rfl
  · exact False.elim (packed g h c e f)
  · exact False.elim (early h g (pathSwap c) f (by rw [e];decide))
  · exact False.elim (packed h g (pathSwap c) f e)
  · rfl

#print axioms sixSplit
#print axioms sixOK
end Grain

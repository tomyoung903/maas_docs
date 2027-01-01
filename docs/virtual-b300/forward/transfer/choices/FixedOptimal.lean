import Policy
namespace ChoiceStudy
set_option maxHeartbeats 1800000

def fixedCritical (a : Pool) (budget : Nat) : Int :=
  if budget ≤ 1 then 0 else if budget ≤ 3 then two a
  else if budget = 4 then three a else ceiling a

theorem needTwo {xs : List Test} {e : Int} (he : 0 ≤ e)
    (h : identifies e xs) : 2 ≤ xs.length := by
  match xs with
  | [] =>
    obtain ⟨u,v,⟨i,j,k⟩,_⟩ := Tree.oneFails angle
    exact (k (h u v i j (by simp))).elim
  | [x] =>
    obtain ⟨u,v,⟨i,j,k⟩,w⟩ := Tree.oneFails x
    have o := weaken he w
    exact (k (h u v i j (by simp [o]))).elim
  | _::_::_ => simp

theorem needFour {a : Pool} {xs : List Test} (p : ∀ x ∈ xs, spec a x)
    (h : identifies (two a) xs) : 4 ≤ xs.length := by
  have s := needTwo (by have := sizesBound a;omega) h
  match xs with
  | [] | [_] => simp at s
  | [x,y] =>
    apply False.elim
    have hx := p x (by simp)
    have hy := p y (by simp)
    apply fixed3Lower hx hy hy
    intro u v i j k
    exact h u v i j (fun z g => k z (by simp at g;rcases g with rfl|rfl <;> simp))
  | [x,y,z] =>
    exact (fixed3Lower (p x (by simp)) (p y (by simp)) (p z (by simp)) h).elim
  | _::_::_::_::_ => simp

theorem fixedOptimal (a : Pool) (budget : Nat) {e : Int} (he : 0 ≤ e) :
    (∃ xs : List Test, xs.length ≤ budget ∧ (∀ x ∈ xs, member a x) ∧ identifies e xs)
      ↔ e < fixedCritical a budget := by
  have sz := sizesBound a
  constructor
  · rintro ⟨xs,n,b,h⟩
    have s : ∀ x ∈ xs, spec a x := fun x g => included (b x g)
    have c := needTwo he h
    have d : two a ≤ e → 4 ≤ xs.length := fun g => needFour s (smaller g h)
    have f : three a ≤ e → 5 ≤ xs.length := fun g => fixed4Lower s (smaller g h)
    have l : e < ceiling a := Int.lt_of_not_ge (fun g => noPanel s (smaller g h))
    unfold fixedCritical
    split
    · omega
    split
    · omega
    split <;> omega
  · intro h
    obtain ⟨u,v,s,d,t,x,y⟩ := selected a
    unfold fixedCritical at h
    split at h
    · omega
    split at h
    · refine ⟨pair a,?_,?_,smaller (by omega) (fixed2 a)⟩
      · simp [pair];omega
      · simp [pair,u,v]
    split at h
    · refine ⟨four a,?_,?_,smaller (by omega) (fixed4 a)⟩
      · simp [four];omega
      · simp [four,s,d,t,x]
    · refine ⟨five a,?_,?_,smaller (by omega) (fixed5 a)⟩
      · simp [five];omega
      · simp [five,s,d,t,x,y]

#print axioms fixedOptimal
end ChoiceStudy

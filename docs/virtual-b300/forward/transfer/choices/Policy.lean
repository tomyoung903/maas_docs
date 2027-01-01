import PerfectClocks
namespace ChoiceStudy
set_option maxHeartbeats 2000000

/-- Any strategy may stop early by ignoring the remaining answers. -/
inductive Tree (a : Pool) : Nat → Type where
  | done : Tree a 0
  | ask {n : Nat} (x : Test) (available : member a x)
    (after : Int → Tree a n) : Tree a (n+1)

namespace Tree
variable {a : Pool} {n : Nat}
def probe : Tree a (n+1) → Test
  | ask x _ _ => x

def rest : Tree a (n+1) → Int → Tree a n
  | ask _ _ f => f

theorem usable (t : Tree a (n+1)) : spec a t.probe := by
  cases t with
  | ask x h _ => exact included h

def sharedPath (e : Int) (u v : World) : {k : Nat} → Tree a k → Prop
  | 0,_ => True
  | _+1,t => ∃ y, common e t.probe u v y ∧ sharedPath e u v (t.rest y)

def solves (t : Tree a n) (e : Int) :=
  ∀ u v, good u → good v → sharedPath e u v t → u.law = v.law

theorem expand {e f : Int} (h : e ≤ f) (t : Tree a n) {u v : World} :
    sharedPath e u v t → sharedPath f u v t := by
  induction n with
  | zero => intro _;trivial
  | succ n ih =>
    rintro ⟨y,p,s⟩
    exact ⟨y,wider h p,ih (t.rest y) s⟩

theorem stable {e f : Int} {t : Tree a n} (h : e ≤ f) (s : solves t f) :
    solves t e := fun u v i j k => s u v i j (expand h t k)

theorem always {u v : World} {e : Int}
    (agreeAll : ∀ x, spec a x → overlaps e x u v) (t : Tree a n) :
    sharedPath e u v t := by
  induction n with
  | zero => trivial
  | succ n ih =>
    obtain ⟨z,h⟩ := agreeAll _ t.usable
    exact ⟨z,h,ih _⟩

theorem forever (t : Tree a n) : ¬solves t (ceiling a) := by
  intro k
  obtain ⟨u,v,⟨i,j,m⟩,r,twin⟩ := permanent a
  exact m (k u v i j (always (fun x h => ⟨r x,twin x h⟩) t))

theorem oneFails (x : Test) : ∃ u v, twin u v ∧ overlaps 0 x u v := by
  let u : World := ⟨.legacy,0,max 0 (4*(x.rate-x.legacy))⟩
  let v : World := ⟨.rate,0,max 0 (4*(x.legacy-x.rate))⟩
  have g : twin u v := by simp [twin,good,u,v] <;> omega
  refine ⟨u,v,g,(compatible (by decide)).mpr ?_⟩
  unfold close signal
  cases h : x.wave <;> cases k : x.hidden <;>
    simp [Test.base,Test.knee,u,v,h,k] <;> omega

theorem noFirst (t : Tree a 1) : ¬solves t 0 := by
  intro g
  obtain ⟨u,v,⟨i,j,k⟩,z,h⟩ := oneFails t.probe
  exact k (g u v i j ⟨z,h,by trivial⟩)

theorem noTwo (t : Tree a 2) : ¬solves t (two a) := by
  intro k
  apply twoLower (f:=fun r => (t.rest r).probe) t.usable (fun r => (t.rest r).usable)
  rintro u v r i j h ⟨z,p⟩
  exact k u v i j ⟨r,h,z,p,by trivial⟩

theorem noThree (t : Tree a 3) : ¬solves t (three a) := by
  intro k
  apply adaptive3Lower (f:=fun r => (t.rest r).probe)
    (g:=fun r s => ((t.rest r).rest s).probe)
    t.usable (fun r => (t.rest r).usable) (fun r s => ((t.rest r).rest s).usable)
  rintro u v r s i j h g ⟨z,p⟩
  exact k u v i j ⟨r,h,s,g,z,p,by trivial⟩

def twice (a : Pool) : Tree a 2 :=
  ask (shortA a) (selected a).1 (fun _ => ask (shortB a) (selected a).2.1 (fun _ => done))

theorem win2 (a : Pool) : solves (twice a) (two a-1) := by
  rintro u v i j ⟨r,h,s,g,_⟩
  apply fixed2 a u v i j
  intro x hx
  simp [pair] at hx
  rcases hx with rfl|rfl
  · exact ⟨r,h⟩
  · exact ⟨s,g⟩

def onceMore (a : Pool) : Tree a 3 :=
  ask (baseS a) (selected a).2.2.1 fun r =>
    ask (baseD a) (selected a).2.2.2.1 fun s =>
      ask (plan a r s) (by obtain ⟨_,_,_,_,d,x,_⟩ := selected a;unfold plan;split <;> assumption)
        (fun _ => done)

theorem win3 (a : Pool) : solves (onceMore a) (three a-1) := by
  rintro u v i j ⟨r,h,s,g,p,w,_⟩
  exact adaptive3 a u v r s i j h g ⟨p,w⟩

def twiceMore (a : Pool) : Tree a 4 :=
  ask (baseS a) (selected a).2.2.1 fun r =>
    ask (baseD a) (selected a).2.2.2.1 fun s =>
      ask (plan a r s) (by obtain ⟨_,_,_,_,d,x,_⟩ := selected a;unfold plan;split <;> assumption)
        fun p => ask (finish a r s p)
          (by obtain ⟨_,_,_,_,d,_,x⟩ := selected a;unfold finish;split <;> assumption)
          (fun _ => done)

theorem win4 (a : Pool) : solves (twiceMore a) (ceiling a-1) := by
  rintro u v i j ⟨r,h,s,g,p,w,z,b,_⟩
  exact adaptive4 a u v r s p i j h g w ⟨z,b⟩

def critical (a : Pool) : Nat → Int
  | 0 | 1 => 0
  | 2 => two a
  | 3 => three a
  | _+4 => ceiling a

theorem optimal (a : Pool) (budget : Nat) {e : Int} (he : 0 ≤ e) :
    (∃ k, k ≤ budget ∧ ∃ t : Tree a k, solves t e) ↔ e < critical a budget := by
  have sz := sizesBound a
  constructor
  · rintro ⟨k,l,t,h⟩
    have gap : e < ceiling a := by
      exact Int.lt_of_not_ge (fun ne => forever t (stable ne h))
    have lower : e < critical a k := by
      match k with
      | 0 =>
        obtain ⟨u,v,⟨i,j,m⟩,_⟩ := oneFails (shortA a)
        exact (m (h u v i j (by trivial))).elim
      | 1 => exact (noFirst t (stable he h)).elim
      | 2 => exact Int.lt_of_not_ge (fun b => noTwo t (stable b h))
      | 3 => exact Int.lt_of_not_ge (fun b => noThree t (stable b h))
      | _+4 => exact gap
    match budget with
    | 0 | 1 | 2 | 3 =>
      have few : k = 0 ∨ k = 1 ∨ k = 2 ∨ k = 3 := by omega
      rcases few with rfl|rfl|rfl|rfl <;> simp only [critical] at * <;> omega
    | _+4 => exact gap
  · intro h
    match budget with
    | 0 | 1 => simp only [critical] at h;omega
    | 2 =>
      change e < two a at h
      exact ⟨2,by decide,twice a,stable (by omega) (win2 a)⟩
    | 3 =>
      change e < three a at h
      exact ⟨3,by decide,onceMore a,stable (by omega) (win3 a)⟩
    | _+4 =>
      change e < ceiling a at h
      exact ⟨4,by omega,twiceMore a,stable (by omega) (win4 a)⟩

#print axioms optimal
end Tree
end ChoiceStudy

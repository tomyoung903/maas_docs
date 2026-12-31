import ForwardMenu
/-!
Sharp minimum number of full-kernel timings over the fixed panel. First
prove attainability. Then state the exact bounds for all integer margins.
Each strategy answers uniquely whenever at least one model survives.
-/
namespace ForwardChoice
set_option maxRecDepth 12000
set_option maxHeartbeats 5000000

abbrev listed (p : Row) := p ∈ menu
abbrev legal (ps : List Row) := ∀ p ∈ ps, listed p

theorem atZero : ¬ ambiguous 0 [read,flip] := by
  have test : ∀ i j : Law, gap 0 read i j → gap 0 flip i j → i = j := by decide +kernel
  intro h
  obtain ⟨i,j,n,z⟩ := fixed.mp h
  exact n (test i j (z read (by simp)) (z flip (by simp)))

theorem at54 : ¬ ambiguous 54 [add,clip,flip] := by
  have test : ∀ i j : Law, gap 54 add i j → gap 54 clip i j → gap 54 flip i j → i = j := by
    decide +kernel
  intro h
  obtain ⟨i,j,n,z⟩ := fixed.mp h
  exact n (test i j (z add (by simp)) (z clip (by simp)) (z flip (by simp)))

theorem at66 : ¬ ambiguous 66 [maxima,tiny,strong,flip] := by
  have test : ∀ i j : Law, gap 66 maxima i j → gap 66 tiny i j → gap 66 strong i j →
      gap 66 flip i j → i = j := by decide +kernel
  intro h
  obtain ⟨i,j,n,z⟩ := fixed.mp h
  exact n (test i j (z maxima (by simp)) (z tiny (by simp)) (z strong (by simp)) (z flip (by simp)))

def follow (t : Nat) := if t ≤ 2000 then flip else back
theorem at46 : ¬ failTwo 46 mix follow := by
  have low : ∀ i j : Law, lo 46 (value mix i) ≤ 2000 → gap 46 mix i j →
      gap 46 flip i j → i = j := by decide +kernel
  have high : ∀ i j : Law, 2000 < hi 46 (value mix i) → gap 46 mix i j →
      gap 46 back i j → i = j := by decide +kernel
  rintro ⟨i,j,t,u,n,a,b⟩
  by_cases h : t ≤ 2000
  · rw [follow,ite_eq_left h] at b
    exact n (low i j (Nat.le_trans a.1.1 h) (gap_of a) (gap_of b))
  · rw [follow,ite_eq_right h] at b
    exact n (high i j (Nat.lt_of_lt_of_le (Nat.lt_of_not_ge h) a.1.2) (gap_of a) (gap_of b))

def nextWide (t : Nat) := if t ≤ 1000 then flip else strong
theorem at66adaptive : ¬ failThree 66 maxima nextWide (fun _ _ => tiny) := by
  have low : ∀ i j : Law, lo 66 (value maxima i) ≤ 1000 → gap 66 maxima i j →
      gap 66 flip i j → i = j := by decide +kernel
  have high : ∀ i j : Law, 1000 < hi 66 (value maxima i) → gap 66 maxima i j →
      gap 66 strong i j → gap 66 tiny i j → i = j := by decide +kernel
  rintro ⟨i,j,t,u,v,n,a,b,c⟩
  by_cases h : t ≤ 1000
  · rw [nextWide,ite_eq_left h] at b
    exact n (low i j (Nat.le_trans a.1.1 h) (gap_of a) (gap_of b))
  · rw [nextWide,ite_eq_right h] at b
    exact n (high i j (Nat.lt_of_lt_of_le (Nat.lt_of_not_ge h) a.1.2)
      (gap_of a) (gap_of b) (gap_of c))

theorem upper (e : Nat) (he : 67 ≤ e) (p : Row) (hp : listed p) :
    shared e p 2 3 (oracle p) := share_wider he (always p (complete p hp))

theorem unlimited (e : Nat) (he : 67 ≤ e) (ps : List Row) (h : legal ps) :
    ambiguous e ps := by
  exact ⟨2,3,by decide,fun p h' => ⟨oracle p,upper e he p (h p h')⟩⟩

theorem oneNever (e : Nat) (p : Row) (h : listed p) : ambiguous e [p] :=
  wider (Nat.zero_le _) (failOne p (complete _ h))

theorem fixedTwo (e : Nat) :
    (∃ p q, legal [p,q] ∧ ¬ ambiguous e [p,q]) ↔ e = 0 := by
  constructor
  · rintro ⟨p,q,l,s⟩
    apply Classical.byContradiction
    intro h
    exact s (wider (by omega : 1 ≤ e)
      (failPair _ _ (complete p (l p (by simp))) (complete q (l q (by simp)))))
  · rintro rfl
    refine ⟨read,flip,?_,atZero⟩
    intro p h
    exact selected_mem p (by simp at h ⊢;grind)

theorem fixedThree (e : Nat) :
    (∃ p q r, legal [p,q,r] ∧ ¬ ambiguous e [p,q,r]) ↔ e ≤ 54 := by
  constructor
  · rintro ⟨p,q,r,l,s⟩
    apply Classical.byContradiction
    intro h
    exact s (wider (by omega : 55 ≤ e)
      (failTrio _ _ _ (complete p (l p (by simp))) (complete q (l q (by simp))) (complete r (l r (by simp)))))
  · intro h
    refine ⟨add,clip,flip,?_,fun z => at54 (wider h z)⟩
    intro p hp
    exact selected_mem p (by simp at hp ⊢;grind)

theorem fixedFour (e : Nat) :
    (∃ p q r u, legal [p,q,r,u] ∧ ¬ ambiguous e [p,q,r,u]) ↔ e ≤ 66 := by
  constructor
  · rintro ⟨p,q,r,u,l,s⟩
    apply Classical.byContradiction
    intro h
    exact s (unlimited e (by omega) _ l)
  · intro h
    refine ⟨maxima,tiny,strong,flip,?_,fun z => at66 (wider h z)⟩
    intro p hp
    exact selected_mem p (by simp at hp ⊢;grind)

theorem adaptiveTwo (e : Nat) :
    (∃ p q, listed p ∧ (∀ t, listed (q t)) ∧ ¬ failTwo e p q) ↔ e ≤ 46 := by
  constructor
  · rintro ⟨p,q,l,m,s⟩
    apply Classical.byContradiction
    intro h
    exact s (widerTwo (by omega : 47 ≤ e) (noBranch p q (complete _ l) (fun t => complete _ (m t))))
  · intro h
    refine ⟨mix,follow,selected_mem _ (by simp),?_,fun z => at46 (widerTwo h z)⟩
    intro t
    apply selected_mem
    unfold follow
    split <;> simp

theorem uniqueStart (p : Row) (q : Nat → Row) (l : listed p) (g : ∀ t, listed (q t))
    (s : ¬ failTwo 46 p q) : p = mix ∧ menu.count mix = 1 :=
  ⟨forced _ _ (complete _ l) (fun t => complete _ (g t)) s,singleton⟩

theorem adaptiveThree (e : Nat) :
    (∃ p q r, listed p ∧ (∀ t, listed (q t)) ∧ (∀ t u, listed (r t u)) ∧
      ¬ failThree e p q r) ↔ e ≤ 66 := by
  constructor
  · rintro ⟨p,q,r,l,m,k,s⟩
    apply Classical.byContradiction
    intro h
    have joint := upper e (by omega)
    let t := oracle p
    let u := oracle (q t)
    exact s ⟨2,3,t,u,oracle (r t u),by decide,joint p l,joint _ (m t),joint _ (k t u)⟩
  · intro h
    refine ⟨maxima,nextWide,fun _ _ => tiny,selected_mem _ (by simp),?_,
      fun _ _ => selected_mem _ (by simp),fun z => at66adaptive (widerThree h z)⟩
    intro t
    apply selected_mem
    unfold nextWide
    split <;> simp

#print axioms oneNever
#print axioms fixedTwo
#print axioms fixedThree
#print axioms fixedFour
#print axioms adaptiveTwo
#print axioms uniqueStart
#print axioms adaptiveThree
#print axioms upper
end ForwardChoice

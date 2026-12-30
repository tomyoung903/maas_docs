import Std
/-!
Is simultaneous admission essential? A counterfactual scheduler fills
one block slot at a time in a single pool. An incomplete cluster holds
onto its slots. A full cluster can always release after doing its work.
The completion action contracts that work to one event. The model
tests a scheduling constraint, not the placement policy used by CUDA.
-/
namespace ClusterAdmission
abbrev Pool := List Nat
def fits (k : Nat) (s : Pool) := ∀ x ∈ s, x ≤ k
def cost (k : Nat) (s : Pool) := (k+1)*s.length-s.sum
inductive Move (k c : Nat) : Pool → Pool → Prop
 | fill (l r : Pool) (x : Nat) (pool : (l++x::r).sum < c) (need : x < k) :
    Move k c (l++x::r) (l++(x+1)::r)
 | finish (l r : Pool) : Move k c (l++k::r) (l++r)
inductive Path (k c : Nat) : Pool → Nat → Pool → Prop
 | zero (s : Pool) : Path k c s 0 s
 | next {s t u n} (a : Move k c s t) (b : Path k c t n u) : Path k c s (n+1) u
def terminal (k c : Nat) (s : Pool) := ∀ u, ¬ Move k c s u
variable {n k c : Nat} {s t u : Pool}

theorem ceiling (h : fits k s) : s.sum ≤ k*s.length := by
  induction s with
  | nil => simp
  | cons x xs ih =>
    simp only [fits,List.forall_mem_cons] at h
    have h' := ih h.2
    simp only [List.sum_cons,List.length_cons,Nat.mul_succ]
    omega

theorem fillable (cap : s.sum < c) (under : ∃ x ∈ s, x < k) :
    ∃ t, Move k c s t ∧ t.sum = s.sum+1 ∧ t.length = s.length := by
  obtain ⟨x,h,lt⟩ := under
  obtain ⟨l,r,eq⟩ := List.append_of_mem h
  subst s
  exact ⟨_,.fill l r x cap lt,by simp;omega,by simp⟩

theorem step (ok : fits k s) (h : Move k c s t) :
    fits k t ∧ t.length ≤ s.length ∧ cost k s = cost k t + 1 := by
  have hi := ceiling ok
  cases h with
  | fill l r x _ less =>
    have a : fits k (l++(x+1)::r) := by
      simp only [fits,List.forall_mem_append,List.forall_mem_cons] at ok ⊢
      exact ⟨ok.1,less,ok.2.2⟩
    have lo := ceiling a
    have mono : k*(l++(x+1)::r).length ≤ (k+1)*(l++(x+1)::r).length := Nat.mul_le_mul_right _ (by omega)
    refine ⟨a,by simp,?_⟩
    simp only [cost,List.length_append,List.length_cons,List.sum_append,List.sum_cons] at lo hi mono ⊢
    omega
  | finish l r =>
    have a : fits k (l++r) := by
      simp only [fits,List.forall_mem_append,List.forall_mem_cons] at ok ⊢
      exact ⟨ok.1,ok.2.2⟩
    have lo := ceiling a
    have le : k * (l ++ r).length ≤ (k + 1)*(l ++ r).length :=
      Nat.mul_le_mul_right _ (by omega)
    have le' : k * (l ++ k::r).length ≤ (k + 1)*(l ++ k::r).length :=
      Nat.mul_le_mul_right _ (by omega)
    refine ⟨a,by simp,?_⟩
    simp only [cost,List.length_append,List.length_cons,List.sum_append,
      List.sum_cons,← Nat.add_assoc,Nat.mul_succ] at lo hi le le' ⊢
    omega

theorem accounting (ok : fits k s) (r : Path k c s n t) :
    fits k t ∧ t.length ≤ s.length ∧ cost k s = cost k t + n := by
  induction r with
  | zero => exact ⟨ok,Nat.le_refl _,rfl⟩
  | next x _ ih =>
    obtain ⟨a,b,d⟩ := step ok x
    obtain ⟨e,f,h⟩ := ih a
    exact ⟨e,by omega,by omega⟩

theorem maximal (k c : Nat) (s : Pool) (ok : fits k s) :
    ∃ n z, Path k c s n z ∧ terminal k c z := by
  by_cases h : terminal k c s
  · exact ⟨_,_,.zero _,h⟩
  have go : ∃ t, Move k c s t := Classical.byContradiction fun f => h fun t a => f ⟨t,a⟩
  obtain ⟨t,m⟩ := go
  obtain ⟨v,_,eq⟩ := step ok m
  obtain ⟨n,z,u,last⟩ := maximal k c t v
  exact ⟨n+1,z,.next m u,last⟩
termination_by cost k s
decreasing_by omega

theorem full (ok : fits k s) (endState : terminal k c s) (ne : s ≠ []) :
    c ≤ s.sum ∧ fits (k-1) s := by
  have lt : ∀ x ∈ s, x < k := by
    intro x hx
    have := ok x hx
    by_cases e : x = k
    · subst x
      obtain ⟨l,r,eq⟩ := List.append_of_mem hx
      subst s
      exact False.elim (endState _ (.finish l r))
    · omega
  refine ⟨?_,fun x hx => by have := lt x hx; omega⟩
  obtain ⟨x,hx⟩ := List.exists_mem_of_ne_nil s ne
  by_cases f : s.sum < c
  · obtain ⟨t,u,_⟩ := fillable f ⟨x,hx,lt x hx⟩
    exact False.elim (endState t u)
  · omega

def start (m : Nat) := List.replicate m 0
theorem initial (k m : Nat) : fits k (start m) := by
  intro x h
  have := (List.mem_replicate.mp h).2
  omega
theorem safe {m : Nat} (space : (k-1)*m < c)
    (r : Path k c (start m) n t) (e : terminal k c t) :
    t = [] ∧ n = (k+1)*m := by
  obtain ⟨a,b,d⟩ := accounting (initial _ _) r
  have done : t = [] := by
    refine Classical.byContradiction fun ne => ?_
    obtain ⟨u,v⟩ := full a e ne
    have lo := Nat.le_trans (ceiling v) (Nat.mul_le_mul_left (k-1) b)
    simp only [start,List.length_replicate] at lo
    omega
  subst t
  exact ⟨rfl,by simpa [cost,start] using d.symm⟩

theorem below {b : Nat} (strict : s.sum < b*s.length) : ∃ x ∈ s, x < b := by
  induction s with
  | nil => simp at strict
  | cons x xs ih =>
    by_cases h : x < b
    · exact ⟨x,by simp,h⟩
    · simp only [List.sum_cons,List.length_cons,Nat.mul_succ] at strict
      obtain ⟨y,hy,u⟩ := ih (by omega)
      exact ⟨y,by simp [hy],u⟩

theorem another (pos : 0 < k) (bound : c ≤ (k-1)*s.length)
    (a : fits (k-1) s) (more : s.sum < c) :
    ∃ t, Move k c s t ∧ fits (k-1) t ∧ t.length = s.length ∧ t.sum = s.sum+1 := by
  obtain ⟨x,hx,lt⟩ := below (b := k-1) (by omega : s.sum < (k-1)*s.length)
  obtain ⟨l,r,eq⟩ := List.append_of_mem hx
  subst s
  refine ⟨_,.fill l r x more (by omega),?_,by simp,by simp;omega⟩
  simp only [fits,List.forall_mem_append,List.forall_mem_cons] at a ⊢
  exact ⟨a.1,lt,a.2.2⟩

-- Keep each cluster one block below completion. At every step there
-- is room to admit some block without completing its cluster.
theorem scatter (k c : Nat) (s : Pool) (pos : 0 < k) (bound : c ≤ (k-1)*s.length)
    (a : fits (k-1) s) (feasible : s.sum ≤ c) :
    ∃ n t, Path k c s n t ∧ terminal k c t ∧ t.length = s.length ∧ t.sum = c := by
  by_cases more : s.sum < c
  · obtain ⟨t,u,v,len,sum⟩ := another pos bound a more
    obtain ⟨n,z,h,e,m,j⟩ := scatter k c t pos (by rw [len];exact bound) v (by omega)
    exact ⟨n+1,z,.next u h,e,m.trans len,j⟩
  · refine ⟨0,s,.zero _,?_,rfl,by omega⟩
    intro u move
    cases move with
    | fill l r x h _ => exact more h
    | finish l r =>
      have := a k (by simp)
      omega
termination_by c-s.sum
decreasing_by omega

theorem threshold {m : Nat} (pos : 0 < k) (ne : 0 < m) :
    (∀ n t, Path k c (start m) n t → terminal k c t → t = []) ↔ (k-1)*m < c := by
  constructor
  · intro always
    by_cases fitsAll : (k-1)*m < c
    · exact fitsAll
    · have bound : c ≤ (k-1)*(start m).length := by simp only [start,List.length_replicate];omega
      obtain ⟨i,t,r,e,l,_⟩ := scatter k c _ pos bound (initial _ _) (by simp [start])
      rw [always i t r e] at l
      simp [start] at l
      omega
  · intro h n t r e
    exact (safe h r e).1

-- If the hardware guarantees a whole cluster at once, even a single
-- full set of k slots works for any finite number of identical clusters.
-- The abstraction contracts admission, work, and release into one move.
inductive Gang (k c : Nat) : Nat → Nat → Prop
 | complete (m : Nat) (room : k ≤ c) : Gang k c (m+1) m
def blocked (k c m : Nat) := ∀ n, ¬ Gang k c m n
theorem gang_threshold : (∀ m, blocked k c m → m = 0) ↔ k ≤ c := by
  constructor
  · intro h
    by_cases room : k ≤ c
    · exact room
    · have a : blocked k c 1 := by
        intro n e
        cases e with
        | complete _ ok => exact room ok
      have := h 1 a
      omega
  · rintro room (_|m) stop
    · rfl
    · exact False.elim (stop _ (.complete m room))

#print axioms threshold
#print axioms gang_threshold
end ClusterAdmission

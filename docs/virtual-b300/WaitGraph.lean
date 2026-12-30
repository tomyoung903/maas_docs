import Std
/-!
A finite set of events presented as a list. All prerequisites are
conjunctive. An event can fire once every prerequisite has left the
pending list. Selecting a ready event removes exactly that entry.
No stuttering or fairness axiom is built into a step.
-/
namespace WaitGraph
variable {α : Type} (needs : α → α → Prop)
def Ready (x : α) (g : List α) := ∀ y ∈ g, ¬ needs x y
inductive Step : List α → List α → Prop
 | fire (l r : List α) (x : α) (can : Ready needs x (l ++ x::r)) :
    Step (l ++ x::r) (l ++ r)
inductive Run : List α → Nat → List α → Prop
 | here (g : List α) : Run g 0 g
 | next {g h z : List α} {n : Nat} (a : Step needs g h) (b : Run h n z) : Run g (n+1) z
def Stuck (g : List α) := ∀ h, ¬ Step needs g h

-- This also allows the initial list to contain unrelated independent work.
def Trap (g : List α) :=
  ∃ U : α → Prop, (∃ x, U x) ∧ (∀ x, U x → x ∈ g) ∧ (∀ x, U x → ∃ y, U y ∧ needs x y)
def Ordered (g : List α) (rank : α → Nat) :=
  ∀ x ∈ g, ∀ y ∈ g, needs x y → rank y < rank x
variable {needs} {g h z : List α} {n : Nat}
theorem count_one (a : Step needs g h) : g.length = h.length+1 := by
  cases a <;> simp <;> omega
theorem count (a : Run needs g n z) : g.length = z.length+n := by
  induction a with
  | here => simp
  | next a _ ih => have := count_one a; omega

theorem terminal (needs : α → α → Prop) (g : List α) :
    ∃ n z, Run needs g n z ∧ Stuck needs z := by
  by_cases f : Stuck needs g
  · exact ⟨_,_,.here _,f⟩
  have can : ∃ h, Step needs g h :=
    Classical.byContradiction fun h => f fun t a => h ⟨t,a⟩
  obtain ⟨h,a⟩ := can
  have m := count_one a
  obtain ⟨n,z,p,k⟩ := terminal needs h
  exact ⟨n+1,z,.next a p,k⟩
termination_by g.length
decreasing_by omega

theorem trap_step (a : Step needs g h) : Trap needs g ↔ Trap needs h := by
  cases a with
  | fire l r x can =>
    constructor
    · rintro ⟨U,ne,inG,closed⟩
      have absent : ¬ U x := by
        intro hx
        obtain ⟨y,u,d⟩ := closed x hx
        exact can y (inG y u) d
      refine ⟨U,ne,?_,closed⟩
      intro y hy
      have mem := inG y hy
      have : y ≠ x := by rintro rfl; exact absent hy
      simpa [this] using mem
    · rintro ⟨U,ne,sub,closed⟩
      refine ⟨U,ne,?_,closed⟩
      intro y hy
      have mem := sub y hy
      simp only [List.mem_append,List.mem_cons] at mem ⊢
      exact mem.imp_right Or.inr

theorem conserved (p : Run needs g n z) : Trap needs g ↔ Trap needs z := by
  induction p with
  | here => exact Iff.rfl
  | next a _ ih => exact (trap_step a).trans ih

theorem stopped (f : Stuck needs z) : ¬ Trap needs z ↔ z = [] := by
  constructor
  · intro ht
    refine Classical.byContradiction fun nonempty => ?_
    apply ht
    refine ⟨fun x => x ∈ z,List.exists_mem_of_ne_nil z nonempty,fun _ h => h,?_⟩
    intro x hx
    refine Classical.byContradiction fun blocked => ?_
    have r : Ready needs x z := fun y hy edge => blocked ⟨y,hy,edge⟩
    obtain ⟨l,u,eq⟩ := List.append_of_mem hx
    subst z
    exact f _ (.fire l u x r)
  · rintro rfl ⟨U,⟨x,hx⟩,sub,_⟩
    exact List.not_mem_nil (sub x hx)

theorem exact_criterion (p : Run needs g n z) (f : Stuck needs z) :
    ¬ Trap needs g ↔ z = [] ∧ n = g.length := by
  rw [conserved p,stopped f]
  constructor
  · rintro rfl
    exact ⟨rfl,by simpa using (count p).symm⟩
  · exact And.left

theorem certified {rank : α → Nat} (order : Ordered needs g rank)
    (p : Run needs g n z) (f : Stuck needs z) : z = [] ∧ n = g.length := by
  apply (exact_criterion p f).mp
  rintro ⟨U,⟨x,hx⟩,sub,closed⟩
  have impossible (i : Nat) : ∀ a, rank a = i → U a → False := by
    induction i using Nat.strongRecOn with
    | ind i ih =>
      rintro a rfl u
      obtain ⟨b,v,e⟩ := closed a u
      exact ih (rank b) (order a (sub a u) b (sub b v) e) b rfl v
  exact impossible _ x rfl hx

#print axioms exact_criterion
#print axioms certified
end WaitGraph

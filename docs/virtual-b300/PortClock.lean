import Std
/-!
The interval test makes no arbitration or fairness assumption.
Opening and closing markers bracket the program. On one resource,
two consecutive paired multiplies must start at least two ticks apart.
Every observed marker may differ from the actual tick by at most r.
-/
namespace PortClock

structure Sample where
  n : Nat
  lo : Array Nat
  hi : Array Nat
  deriving Inhabited, Repr, DecidableEq

abbrev Edge := Nat × Nat
abbrev Matching := List Edge

def lower (r : Sample) (p : Edge) := min r.lo[p.1]! r.lo[p.2]!
def upper (r : Sample) (p : Edge) := max r.hi[p.1]! r.hi[p.2]!
def need (r : Sample) (p : Edge) := (lower r p + 4*r.n) - upper r p
def feasible (e : Nat) (r : Sample) (p : Edge) : Bool := need r p ≤ 2*e
def fits (e : Nat) (r : Sample) (m : Matching) : Bool := m.all (feasible e r)
def passes (e : Nat) (rs : List Sample) (m : Matching) : Bool := rs.all fun r => fits e r m

/-- Lower bound before imposing the placement rule. Time zero may be
    shifted uniformly so all observed and actual times are nonnegative. -/
def spaced (stop : Nat) : Nat → List Nat → Prop
  | t, [] => t ≤ stop+1
  | t, u::rest => t ≤ u ∧ spaced stop (u+2) rest

theorem width {stop t : Nat} {ts : List Nat} (h : spaced stop t ts) :
    t + 2*ts.length ≤ stop+1 := by
  induction ts generalizing t with
  | nil => simpa [spaced] using h
  | cons x xs ih =>
    obtain ⟨le,next⟩ := h
    have := ih next
    simp only [List.length_cons]
    omega

theorem capacity {e first last start stop k : Nat} {ts : List Nat}
    (openOK : first ≤ start+e) (closeOK : stop ≤ last+e)
    (h : spaced stop (start+1) ts) (count : ts.length = k) :
    first + 2*k ≤ last + 2*e := by
  have := width h
  omega

theorem required {e start stop : Nat} {r : Sample} {p : Edge} {ts : List Nat}
    (a : lower r p ≤ start+e) (b : stop ≤ upper r p+e)
    (h : spaced stop (start+1) ts) (c : ts.length = 2*r.n) :
    feasible e r p = true := by
  have := capacity a b h c
  simp [feasible,need]
  omega

/-- Remove the first vertex and its chosen partner, then recurse. -/
def pairings : Nat → List Nat → List Matching
  | _, [] => [[]]
  | 0, _::_ => []
  | k+1, x::xs => xs.flatMap fun y =>
    (pairings k (xs.erase y)).map fun pairs => (x,y)::pairs

def covers (f : Nat → Nat) (us : List Nat) (m : Matching) : Prop :=
  (∀ i ∈ us, (i,f i) ∈ m ∨ (f i,i) ∈ m) ∧
  (∀ p ∈ m, p.1 ∈ us ∧ p.2 = f p.1)

theorem complete (f : Nat → Nat) (k : Nat) (us : List Nat)
    (uniq : us.Nodup) (fuel : us.length ≤ 2*k)
    (legal : ∀ a ∈ us, f a ∈ us ∧ f a ≠ a ∧ f (f a) = a) :
    ∃ m ∈ pairings k us, covers f us m := by
  induction k generalizing us with
  | zero =>
    have : us = [] := by simpa using fuel
    subst us
    exact ⟨[],by simp [pairings],by simp [covers]⟩
  | succ k ih =>
    cases us with
    | nil => exact ⟨[],by simp [pairings],by simp [covers]⟩
    | cons x xs =>
      obtain ⟨no,nd⟩ := List.nodup_cons.mp uniq
      obtain ⟨atx,neq,back⟩ := legal x (by simp)
      have inc : f x ∈ xs := (List.mem_cons.mp atx).resolve_left neq
      have less : (xs.erase (f x)).length ≤ 2*k := by
        rw [List.length_erase_of_mem inc]
        simp only [List.length_cons] at fuel
        omega
      have sub : ∀ a ∈ xs.erase (f x), f a ∈ xs.erase (f x) ∧ f a ≠ a ∧ f (f a) = a := by
        intro a ha
        have inx := List.mem_of_mem_erase ha
        obtain ⟨m,d,u⟩ := legal a (List.mem_cons_of_mem _ inx)
        refine ⟨?_,d,u⟩
        have n : f a ≠ f x := by
          intro eq
          rw [eq,back] at u
          exact no (u.symm ▸ inx)
        apply (List.mem_erase_of_ne n).mpr
        apply (List.mem_cons.mp m).resolve_left
        intro eq
        rw [eq] at u
        exact nd.not_mem_erase (u.symm ▸ ha)
      obtain ⟨m,mem,left,right⟩ := ih _ (nd.erase _) less sub
      refine ⟨(x,f x)::m,?_,?_,?_⟩
      · exact List.mem_flatMap.mpr ⟨f x,inc,List.mem_map.mpr ⟨m,mem,rfl⟩⟩
      · intro i hi
        rcases List.mem_cons.mp hi with rfl|tail
        · exact Or.inl (List.mem_cons_self)
        by_cases eq : i = f x
        · subst i
          exact Or.inr (by rw [back]; exact List.mem_cons_self)
        · exact (left i ((List.mem_erase_of_ne eq).mpr tail)).imp
            (List.mem_cons_of_mem _) (List.mem_cons_of_mem _)
      · intro p hp
        rcases List.mem_cons.mp hp with rfl|h
        · exact ⟨List.mem_cons_self,rfl⟩
        obtain ⟨u,v⟩ := right _ h
        exact ⟨List.mem_cons_of_mem _ (List.mem_of_mem_erase u),v⟩

def allPairs := pairings 4 (List.range 8)
def striped : Matching := [(0,4),(1,5),(2,6),(3,7)]
def live (e : Nat) (rs : List Sample) (ms : List Matching) := ms.filter (fun m => passes e rs m)
theorem count : allPairs.length = 105 ∧ allPairs.Nodup := by decide +kernel

theorem splitLength {α : Type} (p : α → Bool) (ms : List α) :
    (ms.filter p).length + (ms.filter fun x => !p x).length = ms.length := by
  induction ms with
  | nil => rfl
  | cons x xs ih =>
    cases h : p x <;> simp [h] <;> omega

def kills (e : Nat) (ms : List Matching) (r : Sample) :=
  (ms.filter fun m => !fits e r m).length

theorem few (e : Nat) (ms : List Matching) (ys : List Sample)
    (single : ∀ r ∈ ys, kills e ms r ≤ 1) :
    ms.length ≤ ys.length + (live e ys ms).length := by
  induction ys with
  | nil =>
    have same : live e [] ms = ms := List.filter_eq_self.mpr fun _ _ => rfl
    simp [same]
  | cons r ys ih =>
    have rest := ih (fun x hx => single x (List.mem_cons_of_mem _ hx))
    have old : (live e ys ms).Sublist ms := List.filter_sublist
    have small := (old.filter (fun m => !fits e r m)).length_le
    have one := single r List.mem_cons_self
    unfold kills at one
    have cut := splitLength (fits e r) (live e ys ms)
    have same : (live e ys ms).filter (fits e r) = live e (r::ys) ms := by
      simp only [live, List.filter_filter,passes,List.all_cons]
    rw [same] at cut
    rw [List.length_cons]
    omega

theorem minimum (e : Nat) (ms : List Matching) (bank : List Sample)
    (single : ∀ r ∈ bank, kills e ms r ≤ 1)
    (rivals : ∀ m ∈ ms, m ∈ allPairs ∧ m ≠ striped)
    (ys : List Sample) (fromBank : ys ⊆ bank)
    (identifies : live e ys allPairs = [striped]) :
    ms.length ≤ ys.length := by
  have l := few e ms ys fun r h => single r (fromBank h)
  have empty : live e ys ms = [] := by
    apply List.eq_nil_iff_forall_not_mem.mpr
    intro x hin
    obtain ⟨hm,hp⟩ := List.mem_filter.mp hin
    obtain ⟨hx,bad⟩ := rivals x hm
    have inc : x ∈ live e ys allPairs := List.mem_filter.mpr ⟨hx,hp⟩
    rw [identifies] at inc
    exact bad (by simpa using inc)
  simpa [empty] using l

#print axioms minimum

#print axioms required
#print axioms complete
end PortClock

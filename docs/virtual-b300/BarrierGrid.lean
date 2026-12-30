import BarrierOrder
/-!
A grid of finite, independent warp paths with full-block barriers.
Any block may be selected at any step. The proof counts release steps
as well as issues. It does not provide a physical bound on instruction
service or an assumption of progress by outside agents.
-/
namespace BarrierOrder.Grid

abbrev Grid := List Block
def budget (g : Grid) := (g.map steps).sum
def valid (g : Grid) := ∀ b ∈ g, uniform b
def retired (g : Grid) := ∀ b ∈ g, complete b

inductive Step : Grid → Grid → Prop
 | one {s t : Block} (l r : Grid) (h : Move s t) : Step (l ++ s::r) (l ++ t::r)

def terminal (g : Grid) := ∀ z, ¬ Step g z
inductive Path : Grid → Nat → Grid → Prop
 | zero (s : Grid) : Path s 0 s
 | more {s t u : Grid} {n : Nat} (x : Step s t) (y : Path t n u) : Path s (n+1) u

theorem step_account {g k : Grid} (h : Step g k) :
    budget g = budget k + 1 ∧ (valid g ↔ valid k) := by
  cases h with
  | one l r m =>
    refine ⟨?_,?_⟩
    · simp only [budget,List.map_append,List.map_cons,List.sum_append,List.sum_cons]
      have := progress m
      omega
    · simp only [valid,List.forall_mem_append,List.forall_mem_cons,preserved m]

theorem count {g k : Grid} {n : Nat} (h : Path g n k) :
    budget g = budget k + n ∧ (valid g ↔ valid k) := by
  induction h with
  | zero => simp
  | more x _ ih =>
    obtain ⟨eq,v⟩ := step_account x
    exact ⟨by omega,v.trans ih.2⟩

theorem from_any (g : Grid) : ∃ n k, Path g n k ∧ terminal k := by
  by_cases done : terminal g
  · exact ⟨_,_,.zero g,done⟩
  have can : ∃ k, Step g k :=
    Classical.byContradiction (fun h => done (fun k m => h ⟨k,m⟩))
  obtain ⟨k,x⟩ := can
  have lt := (step_account x).1
  obtain ⟨n,z,path,last⟩ := from_any k
  exact ⟨n+1,z,.more x path,last⟩
termination_by budget g
decreasing_by omega

theorem settled {g : Grid} (f : terminal g) : valid g ↔ retired g := by
  constructor
  · intro ok b hb
    apply (stationary _).mp (ok b hb)
    intro t w
    obtain ⟨l,r,eq⟩ := List.append_of_mem hb
    subst g
    exact f _ (.one l r w)
  · exact fun ok b hb => (finish (ok b hb)).2

theorem empty_budget {g : Grid} (h : retired g) : budget g = 0 := by
  induction g with
  | nil => rfl
  | cons b g ih =>
    have x := (finish (h b List.mem_cons_self)).1
    have y := ih (fun z hz => h z (List.mem_cons_of_mem _ hz))
    change steps b + budget g = 0
    rw [x,y]

theorem all_orders {g k : Grid} {n : Nat} (h : Path g n k) (endState : terminal k) :
    valid g ↔ retired k ∧ n = budget g := by
  obtain ⟨e,v⟩ := count h
  constructor
  · intro a
    have done := (settled endState).mp (v.mp a)
    exact ⟨done,by rw [empty_budget done,Nat.zero_add] at e;exact e.symm⟩
  · exact fun a => v.mpr ((settled endState).mpr a.1)

/-- Positive service gaps are arbitrary but bounded by D. This premise
    is deliberately separate from the untimed argument above. -/
inductive Clocked (D : Nat) : Grid → Nat → Nat → Grid → Prop
 | zero (s : Grid) : Clocked D s 0 0 s
 | more {s t u : Grid} {n d e : Nat} (x : Step s t) (p : 1 ≤ d) (limit : d ≤ D)
     (y : Clocked D t n e u) : Clocked D s (n+1) (e+d) u

theorem ticks {D n e : Nat} {g z : Grid} (h : Clocked D g n e z) :
    Path g n z ∧ n ≤ e ∧ e ≤ D*n := by
  induction h with
  | zero g => exact ⟨.zero g,by omega,by simp⟩
  | more x p limit _ ih =>
    rw [Nat.mul_succ]
    exact ⟨.more x ih.1,by omega,by omega⟩

theorem conditional_bound {D n e : Nat} {g z : Grid} (h : Clocked D g n e z)
    (f : terminal z) (ok : valid g) :
    retired z ∧ budget g ≤ e ∧ e ≤ D * budget g := by
  obtain ⟨path,low,high⟩ := ticks h
  obtain ⟨done,eq⟩ := (all_orders path f).mp ok
  exact ⟨done,eq ▸ low,eq ▸ high⟩

/-- Untimed progress alone implies no finite wall-clock deadline. -/
theorem stretch {n : Nat} {g z : Grid} (path : Path g n z) (D : Nat) (pos : 1 ≤ D) :
    Clocked D g n (D*n) z := by
  induction path with
  | zero => rw [Nat.mul_zero];exact .zero _
  | more e _ h =>
    rw [Nat.mul_succ]
    exact .more e pos (Nat.le_refl _) h

theorem no_deadline {n : Nat} {g z : Grid} (path : Path g n z)
    (positive : 0 < n) (T : Nat) : ∃ D e, Clocked D g n e z ∧ T < e := by
  have x := Nat.mul_le_mul_left (T+1) (show 1 ≤ n by omega)
  rw [Nat.mul_one] at x
  exact ⟨_,_,stretch path (T+1) (by omega),by omega⟩

#print axioms no_deadline

#print axioms all_orders
#print axioms conditional_bound
end BarrierOrder.Grid

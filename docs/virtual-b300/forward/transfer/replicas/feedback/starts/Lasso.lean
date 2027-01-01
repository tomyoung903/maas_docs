import MoEBounds
namespace LaunchState
namespace Repeated
set_option maxHeartbeats 1900000

-- A deterministic state updated between identical launches.
variable {α : Type}
def orbit (step : α → α) (x : α) : Nat → α
  | 0 => x
  | n+1 => step (orbit step x n)

theorem pigeon (f : Nat → Nat) (k : Nat) (h : ∀ t, f t < k) :
    ∃ i j, i < j ∧ j ≤ k ∧ f i = f j := by
  apply Classical.byContradiction
  intro no
  let xs := (List.range (k+1)).map f
  have unique : xs.Nodup := by
    apply List.nodup_iff_pairwise_ne.mpr
    apply List.pairwise_iff_getElem.mpr
    intro i j hi hj lt
    simp [xs] at hi hj
    simpa [xs] using (show f i ≠ f j from fun d => no ⟨i,j,lt,by omega,d⟩)
  have sub : xs ⊆ List.range k := by
    intro u hu
    obtain ⟨n,_,rfl⟩ := List.mem_map.mp hu
    exact List.mem_range.mpr (h n)
  have impossible := unique.length_le_of_subset sub
  simp [xs] at impossible;omega

def back (i j x : Nat) : Nat := if x+1 < j then x+1 else i
def index (i j : Nat) := orbit (back i j) 0

theorem stays (i j : Nat) (h : i < j) (n : Nat) : index i j n < j := by
  cases n with
  | zero => change 0 < j; omega
  | succ n => simp only [index,orbit,back]; split <;> omega

-- The first repeated state closes the walk. No assumption that
-- two different states have different cost.
theorem realizes (f : α → α) (x : α) (i j : Nat) (lt : i < j)
    (eq : orbit f x i = orbit f x j) (n : Nat) :
    orbit f x n = orbit f x (index i j n) := by
  induction n with
  | zero => rfl
  | succ n h =>
    change f (orbit f x n) = orbit f x (back i j (index i j n))
    rw [h,back]
    have old := stays i j lt n
    split
    · rfl
    · rw [eq]; exact congrArg (orbit f x) (show index i j n + 1 = j by omega)

def bounded (k : Nat) (P : Nat → Int → Prop) : Prop :=
  ∃ m : Machine Nat, ∃ x, ∀ t, orbit m.step x t < k ∧ P t (m.cost (orbit m.step x t))

def candidate (k : Nat) (P : Nat → Int → Prop) : Prop :=
  ∃ i j, i < j ∧ j ≤ k ∧ ∃ cost : Nat → Int, ∀ t, P t (cost (index i j t))

theorem enumeration (k : Nat) (P : Nat → Int → Prop) : bounded k P ↔ candidate k P := by
  constructor
  · rintro ⟨m,x,h⟩
    obtain ⟨i,j,lt,cap,e⟩ := pigeon (orbit m.step x) k (fun t => (h t).1)
    refine ⟨i,j,lt,cap,fun u => m.cost (orbit m.step x u),fun t => ?_⟩
    change P t (m.cost (orbit m.step x (index i j t)))
    rw [← realizes m.step x i j lt e t]
    exact (h t).2
  · rintro ⟨i,j,lt,cap,g,h⟩
    exact ⟨⟨back i j,g⟩,0,fun t => ⟨Nat.lt_of_lt_of_le (stays i j lt t) cap,h t⟩⟩

#print axioms enumeration
end Repeated
end LaunchState

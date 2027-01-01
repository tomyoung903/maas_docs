import Transition

namespace StackLaw.Copies.Pairs
set_option maxHeartbeats 1800000

-- Pairs travel together. The first half of a pair is touched first,
-- so a recency list records the second half before the first.
def expand : Stack → Stack
  | [] => []
  | k::t => (2*k+1)::(2*k)::expand t

def words : Stack → Stack
  | [] => []
  | k::t => (2*k)::(2*k+1)::words t

theorem contains (s : Stack) (k : Nat) :
    (2*k ∈ expand s ↔ k ∈ s) ∧ (2*k+1 ∈ expand s ↔ k ∈ s) := by
  induction s with
  | nil => simp [expand]
  | cons j s ih =>
    simp only [expand,List.mem_cons,ih.1,ih.2]
    grind

theorem truncate (c : Nat) (s : Stack) :
    (expand s).take (2*c) = expand (s.take c) := by
  induction c generalizing s with
  | zero => simp [expand]
  | succ c ih =>
    cases s with
    | nil => simp [expand]
    | cons k t =>
      rw [Nat.mul_succ,expand,List.take_succ_cons,List.take_succ_cons,
          List.take_succ_cons,expand,ih]

theorem prune (k : Nat) (s : Stack) :
    ((expand s).filter (· != 2*k)).filter (· != (2*k+1)) = expand (s.filter (· != k)) := by
  induction s with
  | nil => rfl
  | cons j t ih =>
    by_cases eq : j = k
    · subst j
      simp [expand,ih]
    · have a : 2*j+1 ≠ 2*k := by omega
      have b : 2*j ≠ 2*k := by omega
      have f : 2*j ≠ 2*k+1 := by omega
      simp [expand,a,b,f,eq,ih]

theorem updateBoth (s : Stack) (k : Nat) :
    touch (touch (expand s) (2*k)) (2*k+1) = expand (touch s k) := by
  have h := prune k s
  unfold touch
  rw [List.filter_cons]
  simp only [bne_iff_ne,ne_eq,Nat.ne_add_one,not_false_eq_true,ite_true]
  rw [h,expand]

theorem visit (s t : Stack) : pass (words t) (expand s) = expand (pass t s) := by
  induction t generalizing s with
  | nil => rfl
  | cons k t ih =>
    change pass (words t) (touch (touch (expand s) (2*k)) (2*k+1)) =
      expand (pass t (touch s k))
    rw [updateBoth,ih]

theorem evenLookup (s : Stack) (c k : Nat) :
    (2*k ∈ (expand s).take (2*c) ↔ k ∈ s.take c) ∧
    (2*k+1 ∈ (touch (expand s) (2*k)).take (2*c) ↔ k ∈ s.take c) := by
  constructor
  · rw [truncate]; exact (contains _ _).1
  · induction s generalizing c with
    | nil => cases c <;> simp [touch,expand,Nat.mul_succ]
    | cons j t ih =>
      cases c with
      | zero => simp
      | succ c =>
        by_cases eq : j = k
        · subst j; simp [touch,expand,Nat.mul_succ]
        · have a : 2*j+1 ≠ 2*k := by omega
          have b : 2*j ≠ 2*k := by omega
          have f : 2*k+1 ≠ 2*j := by omega
          have g : 2*k+1 ≠ 2*j+1 := by omega
          have first : touch (expand (j::t)) (2*k) =
                (2*k)::(2*j+1)::(2*j)::(expand t).filter (· != 2*k) := by
            simp [touch,expand,a,b]
          rw [first,Nat.mul_succ,List.take_succ_cons,List.take_succ_cons,
              List.take_succ_cons]
          have same : ∀ (r : Nat) (l : Stack),
              2*k+1 ∈ ((2*j)::l).take r ↔ 2*k+1 ∈ ((2*k)::l).take r := by
            intro r l
            cases r <;> simp [f]
          simp only [List.mem_cons,g,Ne.symm eq,show 2*k+1 ≠ 2*k by omega,
            false_or,same]
          exact ih c

#print axioms visit
#print axioms evenLookup
end StackLaw.Copies.Pairs

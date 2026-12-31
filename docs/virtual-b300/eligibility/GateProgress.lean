import Deferred

/-!
A single CTA, any finite family of partially consumed issue paths.
The remaining number of deferred barriers supplies a generation number.
At the start, positions are arbitrary and barrier counts must agree.
An arrival moves its own generation one step ahead. The slot opens when
the last warp arrives. A pending warp may run a prefix, but cannot
arrive twice. The proof ignores latency in cycles. It assumes ordinary
scoreboards eventually clear and excludes waits for a future producer.
-/
namespace GateProgress
open Deferred
abbrev Path := List Instr
abbrev Block := List Path

def bars : Path → Nat
  | [] => 0
  | i::xs => (if i.kind = .barrier then 1 else 0) + bars xs

theorem matches_decoder (op : Kind) : (op == Kind.barrier) = true ↔ op = .barrier := by
  cases op <;> constructor <;> intro h <;> first | rfl | cases h

def work : Block → Nat
  | [] => 0
  | x::xs => x.length + work xs

theorem work_append (l r : Block) : work (l ++ r) = work l + work r := by
  induction l with
  | nil => simp [work]
  | cons x xs ih => simp [work,ih,Nat.add_assoc]

def Band (phase : Nat) (xs : Block) : Prop :=
  ∀ p ∈ xs, bars p ≤ phase ∧ phase ≤ bars p + 1

def Top (phase : Nat) (xs : Block) : Prop :=
  ∃ p ∈ xs, bars p = phase

def Good (phase : Nat) (xs : Block) : Prop :=
  Band phase xs ∧ (phase = 0 ∨ Top phase xs)

def Permit (defer : Bool) (k : Nat) (j : Instr) (s : Path) : Prop :=
  bars (j::s) = k ∨ (defer = true ∧ j.mayPass = true ∧ j.kind ≠ .barrier)

noncomputable def advance (k : Nat) (after : Block) : Nat := by
  classical
  exact if Top k after then k else k-1

inductive Step (defer : Bool) : Nat → Block → Nat → Block → Prop where
  | grant (k : Nat) (l r : Block) (i : Instr) (s : Path)
      (can : Permit defer k i s) :
      Step defer k (l ++ (i::s)::r) (advance k (l ++ s::r)) (l ++ s::r)

variable {d : Bool} {k k' : Nat} {xs ys : Block}

theorem initial (h : ∀ v ∈ xs, bars v = k) (p : xs ≠ []) : Good k xs := by
  constructor
  · intro v hv
    rw [h v hv]
    omega
  · cases xs with
    | nil => contradiction
    | cons v vs => exact .inr ⟨v,by simp,h v (by simp)⟩

theorem progressAt (d : Bool) (i : Instr) (s : Path)
    (mem : i::s ∈ xs) (ready : bars (i::s) = k) :
    ∃ q y, Step d k xs q y := by
  obtain ⟨l,r,eq⟩ := List.append_of_mem mem
  subst xs
  exact ⟨_,_,.grant k l r i s (.inl ready)⟩

theorem live_of_work (h : 0 < work xs) :
    ∃ i s, i::s ∈ xs := by
  induction xs with
  | nil => simp [work] at h
  | cons v vs ih =>
    cases v with
    | nil =>
      simp [work] at h
      obtain ⟨i,s,t⟩ := ih h
      exact ⟨i,s,List.mem_cons_of_mem _ t⟩
    | cons i s => exact ⟨i,s,by simp⟩

/-- For every unfinished CTA there is a legal instruction even if
    arithmetic forwarding is disabled. -/
theorem progress (d : Bool) (h : Good k xs) (nonzero : 0 < work xs) :
    ∃ q y, Step d k xs q y := by
  rcases h.2 with hz | ⟨p,m,e⟩
  · obtain ⟨i,s,mem⟩ := live_of_work nonzero
    have := h.1 _ mem
    exact progressAt d i s mem (by omega)
  · cases p with
    | nil =>
      simp [bars] at e
      obtain ⟨i,s,mem⟩ := live_of_work nonzero
      have := h.1 _ mem
      exact progressAt d i s mem (by omega)
    | cons i s => exact progressAt d i s m e

theorem round (h : Band k xs) (ne : xs ≠ []) :
    Good (advance k xs) xs := by
  classical
  unfold advance
  by_cases top : Top k xs
  · rw [ite_eq_left top]; exact ⟨h,.inr top⟩
  · rw [ite_eq_right top]
    have all : ∀ x ∈ xs, bars x = k - 1 := by
      intro x mem
      have ne : bars x ≠ k := fun eq => top ⟨x,mem,eq⟩
      have := h x mem
      omega
    exact initial all ne

theorem invariant (h : Good k xs) (e : Step d k xs k' ys) :
    Good k' ys ∧ work xs = work ys + 1 ∧ (k' = k ∨ k'+1 = k) := by
  cases e with
  | grant l r i s can =>
    have h1 := h.1 (i::s) (by simp)
    have hs : bars s ≤ k ∧ k ≤ bars s + 1 := by
      unfold Permit at can
      by_cases b : i.kind = .barrier
      · have eq := can.resolve_right (fun q => q.2.2 b)
        simp [bars,b] at eq
        omega
      · simpa [bars,b] using h1
    have band : Band k (l ++ s::r) := by
      intro p hp
      simp only [List.mem_append,List.mem_cons] at hp
      rcases hp with left | eq | right
      · exact h.1 p (by simp [left])
      · exact eq.symm ▸ hs
      · exact h.1 p (by simp [right])
    refine ⟨round band (by simp),?_,?_⟩
    · rw [work_append,work_append,work,work,List.length_cons]
      omega
    · unfold advance
      split <;> omega

inductive Steps (d : Bool) : Nat → Nat → Block → Nat → Block → Prop where
  | nil (k : Nat) (xs : Block) : Steps d 0 k xs k xs
  | cons {k q e n : Nat} {x y z : Block}
      (head : Step d k x q y) (tail : Steps d n q y e z) : Steps d (n+1) k x e z

theorem accounts {n : Nat} (h : Good k xs) (e : Steps d n k xs k' ys) :
    Good k' ys ∧ work xs = n + work ys := by
  induction e with
  | nil => simp [h]
  | cons head _ ih =>
    obtain ⟨next,h1,_⟩ := invariant h head
    obtain ⟨endState,h2⟩ := ih next
    exact ⟨endState,by omega⟩

theorem finished (h : Good k xs) (done : work xs = 0) : k = 0 := by
  rcases h.2 with hz | ⟨p,m,e⟩
  · exact hz
  · obtain ⟨l,r,eq⟩ := List.append_of_mem m
    subst xs
    rw [work_append,work] at done
    cases p with
    | nil => simp [bars] at e; omega
    | cons i s => simp at done

/-- Every maximal run ends with no arrivals left, after exactly the
    original number of warp instructions. No bound on silicon cycles. -/
theorem maximal {n : Nat} (h : Good k xs) (e : Steps d n k xs k' ys)
    (stuck : ¬ ∃ q z, Step d k' ys q z) : k'=0 ∧ work ys=0 ∧ work xs=n := by
  obtain ⟨ok,w⟩ := accounts h e
  have empty : work ys = 0 := by
    exact Nat.eq_zero_of_not_pos (fun pos => stuck (progress d ok pos))
  exact ⟨finished ok empty,empty,by omega⟩

theorem completes (d : Bool) {k : Nat} {xs : Block} (h : Good k xs) :
    ∃ z, Steps d (work xs) k xs 0 z ∧ work z = 0 := by
  by_cases q : work xs = 0
  · have kz := finished h q
    subst k
    rw [q]
    exact ⟨xs,.nil ..,q⟩
  obtain ⟨m,y,e⟩ := progress d h (by omega)
  obtain ⟨ok,decr,_⟩ := invariant h e
  obtain ⟨z,tail,done⟩ := completes d ok
  rw [decr]
  exact ⟨z,.cons e tail,done⟩
termination_by work xs
decreasing_by omega

#print axioms matches_decoder
#print axioms invariant
#print axioms maximal
#print axioms completes
end GateProgress

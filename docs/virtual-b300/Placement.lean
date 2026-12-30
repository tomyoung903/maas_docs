import Std
/-!
A launch on a list of placement domains. Each slot admits one block. An
admission consumes k slots in a single domain. A first pass ends when
no domain can admit another cluster without a retirement.
-/
namespace Placement
abbrev Grid := List (List Nat)
inductive Order where | rotate | compact
  deriving DecidableEq,Repr

def slots (w : Nat) (q : Grid) := (q.map fun row => row.length/w).sum

def next (mode : Order) (row : List Nat) (rest : Grid) : Grid :=
  match mode with
  | .rotate => rest ++ [row]
  | .compact => row :: rest

def offer (w : Nat) (mode : Order) : Grid → Option (List Nat × Grid)
  | [] => none
  | g::gs => if g.length < w then offer w mode gs
             else some (g.take w, next mode (g.drop w) gs)

def run (w : Nat) (mode : Order) (q : Grid) : Nat → Grid
  | 0 => []
  | fuel+1 =>
    match offer w mode q with
    | none => []
    | some (g,q') => g :: run w mode q' fuel

theorem push (w : Nat) (mode : Order) (row : List Nat) (gs : Grid) :
    slots w (next mode row gs) = row.length/w + slots w gs := by
  cases mode <;> simp [slots,next,Nat.add_comm]

theorem empty {w : Nat} {mode : Order} {q : Grid}
    (e : offer w mode q = none) : slots w q = 0 := by
  induction q with
  | nil => rfl
  | cons g gs ih =>
    simp only [offer] at e
    split at e
    · rename_i h
      change g.length/w + slots w gs = 0
      rw [ih e,Nat.div_eq_of_lt h]
    · contradiction

theorem one_less {w : Nat} (pos : 0 < w) {mode : Order} {q : Grid}
    {g : List Nat} {r : Grid} (step : offer w mode q = some (g,r)) :
    g.length = w ∧ slots w q = 1 + slots w r := by
  induction q with
  | nil => simp [offer] at step
  | cons row rest ih =>
    simp only [offer] at step
    change g.length = w ∧ row.length/w + slots w rest = 1 + slots w r
    split at step
    · rename_i h
      rw [Nat.div_eq_of_lt h,Nat.zero_add]
      exact ih step
    · rename_i h
      have le : w ≤ row.length := by omega
      cases step
      rw [List.length_take, Nat.min_eq_left le, push, List.length_drop]
      have eq := Nat.add_div_right (row.length-w) pos
      rw [Nat.sub_add_cancel le] at eq
      omega

theorem run_exact (w : Nat) (pos : 0 < w) (mode : Order) (q : Grid) (fuel : Nat) :
    (run w mode q fuel).length = min fuel (slots w q) ∧
    ∀ row ∈ run w mode q fuel, row.length = w := by
  induction fuel generalizing q with
  | zero => simp [run]
  | succ fuel ih =>
    simp only [run]
    cases h : offer w mode q with
    | none => simp [empty h]
    | some grant =>
      rcases grant with ⟨g,r⟩
      have e := one_less pos h
      have t := ih r
      simp only [List.length_cons,List.forall_mem_cons]
      exact ⟨by omega,e.1,t.2⟩

theorem rearrange (mode : Order) (row : List Nat) (gs : Grid) :
    (next mode row gs).flatten.Perm (row ++ gs.flatten) := by
  cases mode with
  | rotate =>
    simp only [next,List.flatten_append,List.flatten_cons,List.flatten_nil,List.append_nil]
    exact List.perm_append_comm
  | compact => exact List.Perm.refl _

theorem consume {w : Nat} {mode : Order} {q : Grid} {g : List Nat} {r : Grid}
    (step : offer w mode q = some (g,r)) :
    ∃ spare, ((g ++ r.flatten) ++ spare).Perm q.flatten := by
  induction q with
  | nil => simp [offer] at step
  | cons row rest ih =>
    simp only [offer] at step
    split at step
    · obtain ⟨extra,perm⟩ := ih step
      refine ⟨extra ++ row,?_⟩
      rw [← List.append_assoc,List.flatten_cons]
      exact (List.Perm.append_right row perm).trans List.perm_append_comm
    · cases step
      refine ⟨[],?_⟩
      rw [List.append_nil,List.flatten_cons]
      have h := List.Perm.append_left (row.take w) (rearrange mode (row.drop w) rest)
      rw [← List.append_assoc,List.take_append_drop] at h
      exact h

theorem inventory (w : Nat) (mode : Order) (q : Grid) (fuel : Nat) :
    ∃ spare, ((run w mode q fuel).flatten ++ spare).Perm q.flatten := by
  induction fuel generalizing q with
  | zero => exact ⟨q.flatten,List.Perm.refl _⟩
  | succ n ih =>
    simp only [run]
    cases h : offer w mode q with
    | none => exact ⟨q.flatten,List.Perm.refl _⟩
    | some grant =>
      rcases grant with ⟨g,r⟩
      obtain ⟨x,pr⟩ := consume h
      obtain ⟨y,ps⟩ := ih r
      refine ⟨y++x,?_⟩
      simp only [List.flatten_cons,← List.append_assoc]
      have lhs := List.Perm.append_left g ps
      rw [← List.append_assoc] at lhs
      exact (List.Perm.append_right x lhs).trans pr

theorem once (w : Nat) (mode : Order) (q : Grid) (fuel : Nat)
    (uniq : q.flatten.Nodup) : (run w mode q fuel).flatten.Nodup := by
  obtain ⟨extra,h⟩ := inventory w mode q fuel
  exact List.Nodup.sublist (List.sublist_append_left _ extra) (h.nodup_iff.mpr uniq)

#print axioms once
#print axioms run_exact
end Placement

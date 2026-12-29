/-!
A fixed access trace updates a least-recently-used stack in each set.
The head is the most recent tag. An actual cache with C ways in a set
uses just the first C tags. Keeping the full rank order lets us quantify
over every choice of C at once. No distinctness of the trace is assumed.
-/
namespace StackLaw
abbrev Stack := List Nat

def touch (s : Stack) (k : Nat) : Stack := k :: s.filter (· != k)
def pass (trace s : Stack) := trace.foldl touch s

def outside (trace s : Stack) := s.filter (fun k => !(trace.contains k))

theorem advance (s tr : Stack) (k : Nat) :
    outside tr (touch s k) =
      (if tr.contains k then [] else [k]) ++ outside (k::tr) s := by
  unfold outside touch
  simp only [List.filter_cons,List.filter_filter,List.contains_cons]
  simp only [bne_eq,Bool.not_or,Bool.and_comm]
  cases tr.contains k <;> simp

theorem depends (tr a b : Stack) (eq : outside tr a = outside tr b) :
    pass tr a = pass tr b := by
  induction tr generalizing a b with
  | nil =>
    have clear (l : Stack) : outside [] l = l := List.filter_eq_self.mpr (by simp)
    rw [clear,clear] at eq
    exact eq
  | cons k t ih =>
    apply ih
    rw [advance,advance,eq]

theorem unaffected (tr whole s : Stack) (h : ∀ k ∈ tr, k ∈ whole) :
    outside whole (pass tr s) = outside whole s := by
  induction tr generalizing s with
  | nil => rfl
  | cons k t ih =>
    change outside whole (pass t (touch s k)) = _
    rw [ih _ (fun j hj => h _ (List.mem_cons_of_mem _ hj)),advance]
    have yes : whole.contains k := by simpa using h k (by simp)
    have same : (fun a => !(k :: whole).contains a) = (fun a => !whole.contains a) := by
      funext a
      by_cases ha : a = k
      · simp [ha,h k (by simp)]
      · simp [ha]
    rw [ite_eq_left yes,List.nil_append]
    unfold outside
    rw [same]

/-- The complete recency order is fixed after one execution, even for
    overlapping arrays, repeated keys or an arbitrary starting state. -/
theorem fixed (tr s : Stack) : pass tr (pass tr s) = pass tr s :=
  depends _ _ _ (unaffected tr tr s (by simp))

/-- A conventional finite set. A miss inserts at the front. A hit promotes
    its tag. Both paths evict the tail if necessary. A capacity of zero
    is allowed. -/
def finiteTouch (c : Nat) (s : Stack) (k : Nat) := (touch s k).take c
def finitePass (c : Nat) (tr s : Stack) := tr.foldl (finiteTouch c) s

theorem unique {s : Stack} (ok : s.Nodup) (k : Nat) : (touch s k).Nodup :=
  List.nodup_cons.mpr ⟨by simp, List.Nodup.sublist List.filter_sublist ok⟩

theorem uniquePass (tr : Stack) {s : Stack} (ok : s.Nodup) : (pass tr s).Nodup := by
  induction tr generalizing s with
  | nil => exact ok
  | cons k t ih => exact ih (unique ok k)

theorem truncate (c k : Nat) {s : Stack} (ok : s.Nodup) :
    finiteTouch c (s.take c) k = (touch s k).take c := by
  cases c with
  | zero => simp [finiteTouch]
  | succ n =>
    by_cases small : s.length ≤ n+1
    · rw [List.take_of_length_le small]; rfl
    have h := (List.take_sublist (n+1) s).nodup ok
    have enough : n ≤ ((s.take (n+1)).filter (· != k)).length := by
      rw [←h.erase_eq_filter,List.length_erase,List.length_take]
      split <;> omega
    unfold finiteTouch touch
    rw [List.take_succ_cons, List.take_succ_cons]
    congr 1
    conv => rhs; rw [← List.take_append_drop (n+1) s, List.filter_append,
      List.take_append_of_le_length enough]

theorem finiteEquivalent (c : Nat) (tr : Stack) {s : Stack} (ok : s.Nodup) :
    finitePass c tr (s.take c) = (pass tr s).take c := by
  induction tr generalizing s with
  | nil => rfl
  | cons k t ih =>
    change finitePass c t (finiteTouch c (s.take c) k) = (pass t (touch s k)).take c
    rw [truncate c k ok]
    exact ih (unique ok k)

theorem finiteFixed (c : Nat) (tr : Stack) {s : Stack} (ok : s.Nodup) (fits : s.length ≤ c) :
    finitePass c tr (finitePass c tr s) = finitePass c tr s := by
  have h := finiteEquivalent c tr ok
  rw [List.take_of_length_le fits] at h
  rw [h,finiteEquivalent c tr (uniquePass tr ok),fixed]

abbrev Ranks (ι : Type) := ι → Stack
def update {ι : Type} (tr a : Ranks ι) : Ranks ι := fun i => pass (tr i) (a i)
def resident {ι : Type} (cap : ι → Nat) (a : Ranks ι) : Ranks ι :=
  fun i => (a i).take (cap i)
theorem everySet {ι : Type} (tr a : Ranks ι) :
    update tr (update tr a) = update tr a := by
  funext i
  exact fixed _ _

/-- The decoder can use every recency rank, the entire hit mask, an
    arbitrary timing function and arbitrary geometry. Everything it
    observes at the start of a pass must be a function of these ranks. -/
theorem stable {ι α : Type} (tr a : Ranks ι) (price : Ranks ι → α) (n : Nat) :
    price ((List.replicate n tr).foldl (fun s w => update w s) (update tr a)) =
    price (update tr a) := by
  induction n with
  | zero => rfl
  | succ n ih =>
    rw [List.replicate_succ, List.foldl_cons, everySet]
    exact ih

#print axioms fixed
#print axioms finiteFixed
#print axioms stable
end StackLaw

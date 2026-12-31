import ReadRank
/-!
An arbitrary deterministic scheduler can depend on the replies to previous
references. Flatten each vector demand into four full-line references in
order. For a write, both continuations coincide. Empty initial state and
reset of all non-cache state at every invocation are explicit.
-/
namespace VectorCycle
open StackLaw ReadRank
open StackLaw.Tree
variable {α : Type}
abbrev Program (α : Type) := StackLaw.Tree Unit α

def tags : Program α → Stack
  | done _ => []
  | ask _ k _ m => k :: tags m

def miss : Program α → α
  | done x => x
  | ask _ _ _ m => miss m

def state (p : Program α) (c : Nat) : Nat → Ranks Unit
  | 0 => fun _ => []
  | n+1 => (walk (fun _ => c) (state p c n) p).2

def result (p : Program α) (c n : Nat) :=
  (walk (fun _ => c) (state p c n) p).1

theorem concat (a b s : Stack) : pass (a++b) s = pass b (pass a s) := by
  simp [pass]

theorem size {xs : Stack} (nd : xs.Nodup) : (pass xs []).length = xs.length := by
  induction xs with
  | nil => rfl
  | cons a t ih =>
    obtain ⟨fresh,d⟩ := List.nodup_cons.mp nd
    change (pass t (touch [] a)).length = _
    rw [decompose,advance,ite_eq_right (by simpa using fresh)]
    simp [outside,ih d]

theorem split {l r : Stack} {k : Nat} (nd : (l++k::r).Nodup) :
    k ∉ l ∧ k ∉ r++l ∧ (r++l).Nodup := by
  obtain ⟨u,v,w⟩ := List.nodup_append.mp nd
  obtain ⟨nr,d⟩ := List.nodup_cons.mp v
  have nl : k ∉ l := fun h => w k h k (by simp) rfl
  exact ⟨nl,by simp [nr,nl],List.nodup_append.mpr
    ⟨d,u,fun a ha b hb => Ne.symm (w b hb a (List.mem_cons_of_mem _ ha))⟩⟩

theorem distance {l r : Stack} {k : Nat} (nd : (l++k::r).Nodup) :
    rank (pass l (pass (l++k::r) [])) k = (l++k::r).length := by
  obtain ⟨_,f,d⟩ := split nd
  rw [concat]
  change rank (pass l (pass r (touch (pass l []) k))) k = _
  rw [← concat,gap k (r++l) _ f,size d]
  simp only [List.length_append,List.length_cons]
  omega

def alwaysMiss (tr s : Stack) (c : Nat) : Prop :=
  ∀ l k r, tr = l ++ k :: r → k ∉ (pass l s).take c

theorem cold {tr : Stack} (d : tr.Nodup) (c : Nat) : alwaysMiss tr [] c := by
  intro l k r eq h
  subst tr
  have no := (split d).1
  have h' := (List.take_sublist c (pass l [])).subset h
  simp [members,no] at h'

theorem repeatCold {tr : Stack} (d : tr.Nodup) {c : Nat} (large : c < tr.length) :
    alwaysMiss tr (pass tr []) c := by
  intro l k r eq h
  subst tr
  have seen := (List.take_sublist c (pass l (pass (l++k::r) []))).subset h
  have z := (visible c seen).mp h
  rw [distance d] at z
  exact (Nat.not_le.mpr large) z

theorem follow (p : Program α) (s : Ranks Unit) (c : Nat) (ok : alwaysMiss (tags p) (s ()) c) :
    walk (fun _ => c) s p = (miss p,fun _ => pass (tags p) (s ())) := by
  induction p generalizing s with
  | done x =>
    have e : (fun _ : Unit => s ()) = s := by funext i; cases i; rfl
    simp [walk,tags,miss,pass,e]
  | ask i k h m _ ih =>
    cases i
    have no : k ∉ (s ()).take c := ok [] k (tags m) rfl
    simp only [walk,ite_eq_right no,miss,tags]
    apply ih
    intro l a r hr
    apply ok (k::l) a r
    simp [tags,hr]

theorem first (p : Program α) (d : (tags p).Nodup) (c : Nat) :
    result p c 0 = miss p ∧ state p c 1 = fun _ => pass (tags p) [] := by
  exact ⟨congrArg Prod.fst (follow p (fun _ => []) c (cold d c)),
    congrArg Prod.snd (follow p (fun _ => []) c (cold d c))⟩

theorem thrash (p : Program α) (d : (tags p).Nodup) {c : Nat} (big : c < (tags p).length)
    (n : Nat) : result p c n = miss p ∧ state p c (n+1) = fun _ => pass (tags p) [] := by
  induction n with
  | zero => exact first p d c
  | succ n ih =>
    have e := follow p (fun _ => pass (tags p) []) c (repeatCold d big)
    rw [fixed] at e
    have f : walk (fun _ => c) (state p c (n+1)) p =
        (miss p,fun _ => pass (tags p) []) := by rw [ih.2,e]
    exact ⟨congrArg Prod.fst f,congrArg Prod.snd f⟩

theorem hot (p : Program α) (d : (tags p).Nodup) {c : Nat} (small : (tags p).length ≤ c)
    (legal : onPath (fun _ => tags p) p) (n : Nat) :
    result p c (n+1) = ideal p ∧ fits (fun _ => tags p) (fun _ => c) (state p c (n+2)) := by
  have init : fits (fun _ => tags p) (fun _ => c) (state p c 1) := by
    rw [(first p d c).2]
    exact fun _ => swept [] (fun k h => h) (by rw [size d];exact small)
  induction n with
  | zero => exact allHit _ _ _ _ init legal
  | succ n ih => exact allHit _ _ _ _ ih.2 legal

/-- Only the all-miss and all-hit branches need any inspection. -/
theorem classify (p : Program α) (d : (tags p).Nodup)
    (legal : onPath (fun _ => tags p) p) (c n : Nat) :
    result p c (n+1) = if (tags p).length ≤ c then ideal p else miss p := by
  split
  · exact (hot p d (by assumption) legal n).1
  · exact (thrash p d (by omega) (n+1)).1

theorem predict (p : Program α) (d : (tags p).Nodup)
    (legal : onPath (fun _ => tags p) p) (a blocks : Nat)
    (lines : (tags p).length = 16*(a+1)*blocks) (n : Nat) :
    result p 1036288 (n+1) =
      if 2048*(a+1)*blocks ≤ 132644864 then ideal p else miss p := by
  rw [classify p d legal,lines]
  simp only [Nat.mul_assoc]
  split <;> split <;> first | rfl | omega

theorem requests (current : Nat) :
    (16*current + 16 ≤ 347 ↔ current < 21) ∧
    (16*current + 16 ≤ 1736 ↔ current < 108) := by omega
#print axioms distance
#print axioms first
#print axioms thrash
#print axioms hot
#print axioms classify
#print axioms predict
#print axioms requests
end VectorCycle

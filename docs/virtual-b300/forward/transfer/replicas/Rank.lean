import Pairs
namespace StackLaw.Copies.Rank
set_option maxHeartbeats 2400000

-- The two passes may use different permutations. At the reference
-- to k after a hot prefix, the more recent tags are exactly the
-- union of the suffix of the cold trace and the hot prefix.
theorem front (t s : Stack) (k : Nat) (h : k ∉ t) :
    (t ++ k::s).idxOf k = t.length := by
  induction t with
  | nil => simp
  | cons j t ih =>
    have a : j ≠ k := by intro e; subst j; simp at h
    have b : k ∉ t := fun f => h (by simp [f])
    simp [List.idxOf_cons,a,ih b]

theorem distance (pre post prior s : Stack) (k : Nat) (a : k ∉ post) (b : k ∉ prior) :
    (pass prior (pass (pre ++ k::post) s)).idxOf k =
       (pass (post ++ prior) []).length := by
  rw [join pre]
  change (pass prior (pass post (touch (pass pre s) k))).idxOf k = _
  rw [←join post prior, decompose (post++prior), advance]
  have h : (post++prior).contains k = false := by simp [a,b]
  rw [h]
  apply front
  intro hit
  have := (members _ _ _).mp hit
  simp [a,b] at this

theorem size (tr : Stack) (ok : tr.Nodup) :
    (pass tr []).length = tr.length := by
  apply Nat.le_antisymm
  · apply (uniquePass _ (by simp)).length_le_of_subset
    intro k h
    exact ((members _ _ k).mp h).resolve_right List.not_mem_nil
  · apply ok.length_le_of_subset
    exact fun k h => (members _ _ k).mpr (Or.inl h)

theorem swap (a b : Stack) :
    (pass (a++b) []).length = (pass (b++a) []).length := by
  have incl (x y : Stack) : pass (x++y) [] ⊆ pass (y++x) [] := by
    intro k h
    simp only [members,List.mem_append] at *
    grind
  exact Nat.le_antisymm
    ((uniquePass _ (by simp)).length_le_of_subset (incl a b))
    ((uniquePass _ (by simp)).length_le_of_subset (incl b a))

theorem account (post prior : Stack) (hp : post.Nodup) (hq : prior.Nodup) :
    (pass (post++prior) []).length = post.length + (outside post prior).length := by
  rw [swap,join,decompose post,List.length_append,size _ hp]
  congr 1
  have eq : pass prior [] = prior.reverse := by
    clear hp
    induction prior with
    | nil => rfl
    | cons x xs ih =>
      obtain ⟨absent,nd⟩ := List.nodup_cons.mp hq
      change pass xs [x] = _
      rw [decompose,ih nd]
      simp [outside,absent]
  simp [outside,eq]

theorem split (pre post prior : Stack) (k : Nat)
    (disj : ∀ j ∈ pre, j ∉ post) (absent : k ∉ prior) :
    (outside post prior).length =
    (outside (pre ++ k::post) prior).length +
    (prior.filter (fun j => pre.contains j)).length := by
  induction prior with
  | nil => rfl
  | cons j prior ih =>
    have neq : j ≠ k := by intro e; subst j; simp at absent
    have e := ih (by intro h; exact absent (by simp [h]))
    unfold outside at *
    simp at e
    by_cases first : j ∈ pre
    · have later := disj j first
      simp [first,later]
      omega
    · by_cases last : j ∈ post <;> simp [first,last,neq] <;> omega

-- Exactly the calculation used by the prefix-sum implementation.
-- p is the one-based time of the cold access; shifted counts new local
-- copies, and lower counts hot references to smaller cold positions.
theorem sweep (pre post prior s : Stack) (k : Nat)
    (nd : (pre ++ k::post).Nodup) (uniq : prior.Nodup) (first : k ∉ prior) :
    let cold := pre ++ k::post
    let p := pre.length + 1
    let shifted := (outside cold prior).length
    let lower := (prior.filter fun j => pre.contains j).length
    (pass prior (pass cold s)).idxOf k + 1 = cold.length - p + 1 + shifted + lower := by
  obtain ⟨_,tail,away⟩ := List.nodup_append.mp nd
  obtain ⟨no,distinct⟩ := List.nodup_cons.mp tail
  have d : ∀ j ∈ pre, j ∉ post :=
    fun j inLeft inRight => away _ inLeft _ (by simp [inRight]) rfl
  simp only [List.length_append,List.length_cons]
  rw [distance pre post prior s k no first,account _ _ distinct uniq,
      split pre post prior k d first]
  omega

#print axioms distance
#print axioms sweep
end StackLaw.Copies.Rank

import ExactRanks
/-! Arbitrary repetitions in the intervening work. No counters or times. -/
namespace LRU
open StackLaw

def headTags (tr : Stack) := pass tr []
def distinct (tr : Stack) := (headTags tr).length

theorem recency (tr s : Stack) :
    pass tr s = headTags tr ++ outside tr s := by
  induction tr generalizing s with
  | nil => simp [headTags, pass, outside]; exact (List.filter_eq_self.mpr (by simp)).symm
  | cons k tr ih =>
    have eq : headTags (k::tr) = pass tr (touch [] k) := rfl
    change pass tr (touch s k) = _
    rw [eq,ih,ih,advance,advance]
    simp [outside,List.append_assoc]

theorem containsTag (tr s : Stack) (q : Nat) :
    q ∈ pass tr s ↔ q ∈ tr ∨ q ∈ s := by
  induction tr generalizing s with
  | nil => simp [pass]
  | cons k tr ih =>
    change q ∈ pass tr (touch s k) ↔ _
    rw [ih]
    by_cases e : q=k
    · simp [touch,e]
    · simp [touch,e]

theorem headMem (tr : Stack) (q : Nat) : q ∈ headTags tr ↔ q ∈ tr := by
  simp [headTags,containsTag]

theorem skipForeign (tr s : Stack) (sep : ∀ x ∈ s, x ∉ tr) : outside tr s = s := by
  apply List.filter_eq_self.mpr
  intro k hk; simp [sep k hk]

theorem distinctAppend (a b : Stack) (sep : ∀ x ∈ a, x ∉ b) :
    distinct (a++b) = distinct a + distinct b := by
  change (pass (a++b) []).length = _
  rw [appendPass,recency,skipForeign b (pass a []) (fun x hx => sep x ((headMem a x).mp hx))]
  rw [List.length_append,Nat.add_comm]
  rfl

theorem distinctUnique (s : Stack) (ok : s.Nodup) : distinct s = s.length := by
  induction s with
  | nil => rfl
  | cons a s ih =>
    obtain ⟨ne,u⟩ := List.nodup_cons.mp ok
    change distinct ([a]++s) = s.length+1
    rw [distinctAppend _ _ (by simpa using ne),ih u,show distinct [a] = 1 by rfl,Nat.add_comm]

theorem inFront {a s : Stack} {c q : Nat} (n : q ∉ a) :
    q ∈ (a ++ (q::s)).take c ↔ a.length < c := by
  rw [List.take_append,List.mem_append]
  have h : q ∉ a.take c := fun x => n (List.mem_of_mem_take x)
  simp only [h,false_or]
  cases hc : c - a.length with
  | zero => simp; omega
  | succ k => simp; omega

/-- A previous access to q resets its age. Subsequent hits for q depend
only on the number of distinct other tags, including writers. -/
theorem hitAt {c q : Nat} {s : Stack} (hs : Valid c s) (first gap : Stack)
    (absent : q ∉ gap) :
    q ∈ finitePass c (first++q::gap) s ↔ distinct gap < c := by
  have e := finiteEquivalent c (first++q::gap) hs.1
  rw [List.take_of_length_le hs.2,appendPass] at e
  change finitePass c (first++q::gap) s = (pass gap (touch (pass first s) q)).take c at e
  have back : gap.contains q = false := by simp [absent]
  rw [e,recency,advance,back]
  simp only [Bool.false_eq_true,ite_false,List.singleton_append]
  exact inFront (fun h => absent ((headMem _ _).mp h))

/-- Before re-reading q in a cyclic pass with distinct target tags, the
intervening work may have any order, any length and any repetitions. -/
theorem cyclic {c q : Nat} {s : Stack} (hs : Valid c s)
    (a b scratch : Stack)
    (uniq : (a ++ q::b).Nodup)
    (sep : ∀ x ∈ a ++ q::b, x ∉ scratch) :
    q ∈ finitePass c ((a ++ q::b) ++ scratch ++ a) s ↔
      (a ++ q::b).length + distinct scratch ≤ c := by
  obtain ⟨ua,ub,ab⟩ := List.nodup_append.mp uniq
  obtain ⟨nq,ub'⟩ := List.nodup_cons.mp ub
  have na : q ∉ a := fun h => ab q h q (by simp) rfl
  have ns : q ∉ scratch := sep q (by simp)
  have sb : ∀ x ∈ b, x ∉ scratch := fun x hx => sep x (by simp [hx])
  have ba : ∀ x ∈ b, x ∉ a := fun x hx ha => ab x ha x (by simp [hx]) rfl
  have sa : ∀ x ∈ scratch, x ∉ a := fun x hx ha => sep x (by simp [ha]) hx
  have sba : ∀ x ∈ b++scratch, x ∉ a := by
    intro x h
    rcases List.mem_append.mp h with hb|hh
    · exact ba _ hb
    · exact sa _ hh
  have e : ((a ++ q::b) ++ scratch ++ a) = a ++ q::(b++scratch++a) := by
    simp [List.append_assoc]
  rw [e,hitAt hs _ _ (by simp [nq,na,ns]),distinctAppend _ _ sba,
      distinctAppend _ _ sb,distinctUnique a ua,distinctUnique b ub']
  simp only [List.length_append,List.length_cons]
  omega

theorem lengthBound (tr s : Stack) : (pass tr s).length ≤ tr.length + s.length := by
  induction tr generalizing s with
  | nil => simp [pass]
  | cons k tr ih =>
    change (pass tr (touch s k)).length ≤ _
    have h := ih (touch s k)
    have e := List.length_filter_le (· != k) s
    simp only [touch,List.length_cons] at h ⊢
    omega

theorem noEvict {s : Stack} {c : Nat} (ok : Valid c s) (tr : Stack)
    (size : tr.length + s.length ≤ c) (q : Nat) :
    q ∈ finitePass c tr s ↔ q ∈ tr ∨ q ∈ s := by
  have e := finiteEquivalent c tr ok.1
  rw [List.take_of_length_le ok.2,List.take_of_length_le (Nat.le_trans (lengthBound tr s) size)] at e
  rw [e,containsTag]

/-- For c ≥ 2, there are states whose difference cannot possibly be observed
until the c-th access. As the top two tags are reversed, a filled suffix
can eventually separate them. -/
theorem sharp (c : Nat) (hc : 2 ≤ c) :
    ∃ s t, Valid c s ∧ Valid c t ∧ SameThrough c (c-1) s t ∧ ¬ SameThrough c c s t := by
  have a : Valid c [0,1] := ⟨by decide,hc⟩
  have b : Valid c [1,0] := ⟨by decide,hc⟩
  refine ⟨[0,1],[1,0],a,b,?_,fun p => ?_⟩
  · intro r q h
    rw [noEvict a _ (by simp; omega),noEvict b _ (by simp; omega)]
    simp [or_comm]
  · have := (exactDepth a b).mp p
    contradiction

#print axioms cyclic
#print axioms sharp
end LRU

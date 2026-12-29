import StackLaw
/-!
Allow the order of requests to depend on the results of previous cache
probes. A fixed local computation, including a scheduler, can be unrolled
to a finite decision tree whose only persistent inputs are hit bits.
When the footprint fits in each set, the full order of the first pass need
not repeat for every subsequent access to hit.
-/
namespace StackLaw

theorem decompose (tr s : Stack) :
    pass tr s = pass tr [] ++ outside tr s := by
  induction tr generalizing s with
  | nil =>
    have clean : outside [] s = s := List.filter_eq_self.mpr (by simp)
    rw [clean]; rfl
  | cons k t ih =>
    change pass t (touch s k) = pass t (touch [] k) ++ outside (k::t) s
    rw [ih (touch s k),ih (touch [] k),advance,advance]
    simp [outside,List.append_assoc]

theorem members (tr s : Stack) (k : Nat) :
    k ∈ pass tr s ↔ k ∈ tr ∨ k ∈ s := by
  induction tr generalizing s with
  | nil => simp [pass]
  | cons a t ih =>
    change k ∈ pass t (touch s a) ↔ _
    rw [ih]
    by_cases eq : k = a <;> simp [touch,eq,or_comm]

def warm (keys s : Stack) (cap : Nat) :=
  ∃ head tail : Stack, s = head ++ tail ∧ head.length ≤ cap ∧
    head.Nodup ∧ ∀ k ∈ keys, k ∈ head

theorem swept {keys tr : Stack} (s : Stack) {c : Nat}
    (cover : ∀ k ∈ keys, k ∈ tr) (fit : (pass tr []).length ≤ c) :
    warm keys (pass tr s) c := by
  refine ⟨_,_,decompose tr s,fit,uniquePass tr (by simp),?_⟩
  exact fun k h => (members _ _ _).mpr (Or.inl (cover _ h))

theorem stays {keys s : Stack} {c k : Nat} (w : warm keys s c) (u : k ∈ keys) :
    k ∈ s.take c ∧ warm keys (touch s k) c := by
  obtain ⟨a,b,rfl,h,nd,g⟩ := w
  have seen := g _ u
  constructor
  · rw [List.take_append,List.take_of_length_le h]
    exact List.mem_append_left _ seen
  refine ⟨touch a k,b.filter (· != k),by simp [touch],?_,unique nd k,?_⟩
  · unfold touch
    rw [List.length_cons,←nd.erase_eq_filter,List.length_erase,ite_eq_left seen]
    have pos := List.length_pos_of_mem seen
    omega
  · intro x hx
    by_cases eq : x = k
    · simp [touch,eq]
    · simp [touch,eq,g _ hx]

variable {ι α : Type}
inductive Tree (ι α : Type) where
  | done (answer : α)
  | ask (i : ι) (tag : Nat) (hit miss : Tree ι α)
open Tree

def onPath (keys : Ranks ι) : Tree ι α → Prop
  | done _ => True
  | ask i k h _ => k ∈ keys i ∧ onPath keys h

def ideal : Tree ι α → α
  | done x => x
  | ask _ _ h _ => ideal h

def request [DecidableEq ι] (s : Ranks ι) (i : ι) (k : Nat) : Ranks ι :=
  fun j => if j = i then touch (s i) k else s j

def walk [DecidableEq ι] (cap : ι → Nat) (s : Ranks ι) : Tree ι α → α × Ranks ι
  | done x => (x,s)
  | ask i k h m =>
    let t := request s i k
    if k ∈ (s i).take (cap i) then walk cap t h else walk cap t m

def fits (keys : Ranks ι) (cap : ι → Nat) (s : Ranks ι) := ∀ i, warm (keys i) (s i) (cap i)

theorem allHit [DecidableEq ι] (keys : Ranks ι) (cap : ι → Nat) (s : Ranks ι)
    (p : Tree ι α) (hot : fits keys cap s) (ok : onPath keys p) :
    (walk cap s p).1 = ideal p ∧ fits keys cap (walk cap s p).2 := by
  induction p generalizing s with
  | done x => exact ⟨rfl,hot⟩
  | ask i k h m ih _ =>
    obtain ⟨allowed,more⟩ := ok
    have mem := stays (hot i) allowed
    simp only [walk,ite_eq_left mem.1,ideal]
    refine ih _ ?_ more
    intro j
    by_cases e : j = i
    · subst j; simpa [request] using mem.2
    · simpa [request,e] using hot j

#print axioms decompose
#print axioms swept
#print axioms allHit
end StackLaw

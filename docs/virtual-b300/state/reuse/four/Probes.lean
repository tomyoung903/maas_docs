import Adaptive

/-! Necessity for a class of target programs. A single chosen read
is enough to distinguish any two different keys. These probes need
not occur on the LayerNorm path. -/
namespace Retained
open StackLaw LRU SectorLife SectorLife.WarmClock

def issue (q k : Nat) : Option Nat := if q = k then none else some k
def reads (q : Nat) (xs : Stack) := xs.map (issue q)

theorem readTags (xs : Stack) (q : Nat) : tags q (reads q xs) = xs := by
  have x : tag q ∘ issue q = id := by
    funext k
    by_cases p : q=k <;> simp [tag,issue,p]
  simp [tags,reads,x]

theorem readValid (xs : Stack) (q c : Nat) :
    let z := run c q empty (reads q xs)
    z.valid = z.order.contains q := by
  induction xs using fromTail with
  | nil => rfl
  | last xs k ih =>
    rw [reads,List.map_append,join]
    let s := run c q empty (reads q xs)
    change (step c q s (issue q k)).valid = (step c q s (issue q k)).order.contains q
    have prior : s.valid = s.order.contains q := ih
    by_cases h : q=k
    · subst k; simp [issue,step]
    · have a : q ∈ finiteTouch c s.order k → q ∈ s.order := by
        exact fromEarlier (tr:=[k]) (by simp [h]) _ _
      by_cases hit : q ∈ finiteTouch c s.order k
      · simp [step,issue,tag,h,prior,hit,a hit]
      · simp [step,issue,tag,h,hit]

theorem primeOrder {pool : Stack} (ok : pool.Nodup) : pass pool.reverse [] = pool := by
  induction pool with
  | nil => rfl
  | cons a xs ih =>
    rw [List.reverse_cons,appendPass,ih (List.nodup_cons.mp ok).2]
    exact freshTouch (List.nodup_cons.mp ok).1

def probe (q : Nat) : Machine Bool Unit where
  line _ := q
  ask _ := some ()
  next _ hit := hit
  events _ _ := []

def askOne (q c : Nat) (pool tr : Stack) :=
  readout (probe q) false 1 c (fun _ => reads q pool.reverse) tr

theorem firstReply {q c : Nat} {pool tr : Stack} (ok : pool.Nodup)
    (hq : q ∈ pool) (sep : Apart pool tr) :
    askOne q c pool tr = true ↔ q ∈ pool.take (c-distinct tr) := by
  let u := run c q empty (reads q pool.reverse)
  have ready : u.valid = u.order.contains q := readValid _ _ _
  have hs : u.valid = true → q ∈ u.order := by rw [ready];simp
  have sub : q ∉ tr := fun h => sep _ h hq
  have prior : ∀ x ∈ pool, x ∉ tr := fun _ h r => sep _ r h
  have avoid : q ∉ (headTags tr).take c := fun h =>
    sub ((headMem _ _).mp (List.mem_of_mem_take h))
  have mem : (run c q u (inject tr)).order =
       (headTags tr ++ pool).take c := by
    have e := finiteEquivalent c (pool.reverse ++ tr) (s:=[]) (by simp)
    rw [List.take_nil,appendPass,primeOrder ok,recency,skipForeign tr pool prior] at e
    rw [pureOrder,liftTags]
    unfold u
    rw [pureOrder,readTags]
    simpa only [finitePass,List.foldl_append,empty] using e
  change (run c q empty (reads q pool.reverse ++ inject tr)).valid = true ↔ _
  rw [join,stillValid sub u hs,mem,Bool.and_eq_true,List.contains_iff_mem,
    List.take_append,List.mem_append]
  constructor
  · exact fun h => h.2.resolve_left avoid
  · intro h
    have r : q ∈ (run c q u (inject tr)).order := by
      rw [mem,List.take_append,List.mem_append]
      exact .inr h
    rw [pureOrder,liftTags] at r
    exact ⟨by rw [ready,List.contains_iff_mem];exact fromEarlier sub _ _ r,.inr h⟩

/-- Exactly the observational quotient of disjoint histories for our
class of hit observers. Access to all single-read test programs is
needed for the reverse implication only. -/
theorem distinguish {pool a b : Stack} (ok : pool.Nodup)
    (ha : Apart pool a) (hb : Apart pool b) (c : Nat) :
    (∀ q ∈ pool, askOne q c pool a = askOne q c pool b) ↔
      key pool.length c (distinct a) = key pool.length c (distinct b) := by
  constructor
  · intro obs
    have iff (q : Nat) (hq : q ∈ pool) :
        q ∈ pool.take (c-distinct a) ↔ q ∈ pool.take (c-distinct b) := by
      rw [← firstReply ok hq ha,← firstReply ok hq hb,obs q hq]
    have order (u v : Nat)
        (sub : ∀ q ∈ pool, q ∈ pool.take u ↔ q ∈ pool.take v) :
        min pool.length u ≤ min pool.length v := by
      have bound := (List.take_sublist u _).nodup ok
      have p := bound.length_le_of_subset (l₂:=pool.take v)
        (fun q h => (sub q (List.mem_of_mem_take h)).mp h)
      rw [List.length_take,List.length_take] at p
      omega
    exact Nat.le_antisymm (order _ _ iff) (order _ _ (fun q h => (iff q h).symm))
  · intro eq q hq
    have confinedProbe : confined (probe q) pool := ⟨fun _ => hq,by simp [probe,tags]⟩
    have prior : ∀ _ : Unit, tags q (reads q pool.reverse) ⊆ pool := by
      intro i;rw [readTags];exact fun _ h => List.mem_reverse.mp h
    have loaded : ∀ _ : Unit, none ∈ reads q pool.reverse :=
      fun _ => List.mem_map.mpr ⟨q,List.mem_reverse.mpr hq,by simp [issue]⟩
    exact sufficesForTime (probe q) confinedProbe false 1 c
      (fun _ => reads q pool.reverse) prior loaded ha hb eq

theorem arbitrary (pool : Stack) (n : Nat) :
    ∃ tr, Apart pool tr ∧ tr.Nodup ∧ tr.length = n := by
  induction n with
  | zero => exact ⟨[],by simp [Apart]⟩
  | succ n ih =>
    obtain ⟨xs,sep,uniq,len⟩ := ih
    obtain ⟨k,hi⟩ := newTag (pool++xs)
    have h : k ∉ pool++xs := fun p => Nat.lt_irrefl _ (hi _ p)
    simp only [List.mem_append,not_or] at h
    refine ⟨k::xs,?_,List.nodup_cons.mpr ⟨h.2,uniq⟩,by simp [len]⟩
    intro x hx
    rcases List.mem_cons.mp hx with rfl|g
    · exact h.1
    · exact sep _ g

theorem possible (pool : Stack) (c k : Nat) :
    (∃ tr, Apart pool tr ∧ key pool.length c (distinct tr) = k) ↔
     k ≤ min pool.length c := by
  constructor
  · rintro ⟨_,_,rfl⟩;unfold key;omega
  · intro h
    obtain ⟨tr,sep,uniq,len⟩ := arbitrary pool (c-k)
    refine ⟨tr,sep,?_⟩
    rw [distinctUnique _ uniq,len];unfold key;omega

#print axioms firstReply
#print axioms distinguish
#print axioms possible
end Retained

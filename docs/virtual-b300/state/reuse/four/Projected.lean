import Retained

/-! Scratch identities cannot affect an observer that issues only target
promotions and sees sector hits. The proof allows repeated accesses to
scratch or target tags, including promotions of a sector's neighbors. -/
namespace Retained
open StackLaw LRU SectorLife

def showTag (pool : Stack) (q : Nat) : Option Nat :=
  if q ∈ pool then some q else none

def hide (pool xs : Stack) := xs.map (showTag pool)

def Apart (pool tr : Stack) := ∀ k ∈ tr, k ∉ pool

def inject (tr : Stack) : Events := tr.map some

theorem liftTags (q : Nat) (tr : Stack) : tags q (inject tr) = tr := by
  simp [tags,inject,Function.comp_def,tag]

theorem projected {pool tr s : Stack} {c : Nat} (ok : Valid c s)
    (inPool : s ⊆ pool) (apart : Apart pool tr) :
    hide pool (finitePass c tr s) =
    List.replicate (min c (distinct tr)) none ++ (s.take (c-distinct tr)).map some := by
  have ha := finiteEquivalent c tr ok.1
  have sep : ∀ x ∈ s, x ∉ tr := fun x h g => apart _ g (inPool h)
  rw [List.take_of_length_le ok.2,recency,skipForeign tr s sep] at ha
  have left : ((headTags tr).take c).map (showTag pool) =
      ((headTags tr).take c).map (fun _ => none) := by
    apply List.map_congr_left
    intro x hx
    simp [showTag,apart _ ((headMem tr x).mp (List.mem_of_mem_take hx))]
  have right : (s.take (c-distinct tr)).map (showTag pool) =
      (s.take (c-distinct tr)).map some := by
    apply List.map_congr_left
    intro x hx
    simp [showTag,inPool (List.mem_of_mem_take hx)]
  rw [ha,hide,List.take_append,List.map_append,left,List.map_const',List.length_take]
  exact congrArg (_ ++ ·) right

theorem redactedMem {pool a b : Stack} {q : Nat} (hq : q ∈ pool)
    (eq : hide pool a = hide pool b) : a.contains q = b.contains q := by
  have aux (s : Stack) : some q ∈ hide pool s ↔ q ∈ s := by
    rw [hide,List.mem_map]
    constructor
    · rintro ⟨k,h,u⟩
      unfold showTag at u
      split at u
      · rwa [← Option.some.inj u]
      · contradiction
    · exact fun h => ⟨q,h,by simp [showTag,hq]⟩
  have x := aux a
  rw [eq,aux] at x
  by_cases g : q ∈ a
  · simp [x.mpr g,g]
  · simp [g,mt x.mp g]

theorem liftTouch {pool : Stack} {q : Nat} (hq : q ∈ pool) (s : Stack) (c : Nat) :
    hide pool (finiteTouch c s q) =
      (some q :: (hide pool s).filter (· != some q)).take c := by
  have samePred : ((fun x : Option Nat => x != some q) ∘ showTag pool) = (· != q) := by
    funext k
    by_cases h : k=q
    · simp [h,showTag,hq]
    · simp only [Function.comp_apply,showTag]
      split <;> simp [bne,h]
  rw [finiteTouch,touch,hide,List.map_take,List.map_cons,hide,List.filter_map,samePred]
  simp [showTag,hq]

theorem fromEarlier {q : Nat} {tr : Stack} (sep : q ∉ tr)
    (s : Stack) (c : Nat) : q ∈ finitePass c tr s → q ∈ s := by
  induction tr generalizing s with
  | nil => exact id
  | cons k ks ih =>
    simp only [List.mem_cons,not_or] at sep
    intro hit
    have prior := ih sep.2 (finiteTouch c s k) hit
    have ll : q ∈ touch s k := List.mem_of_mem_take prior
    exact (List.mem_filter.mp ((List.mem_cons.mp ll).resolve_left sep.1)).1

theorem stillValid {q : Nat} {tr : Stack} (sep : q ∉ tr)
    (s : Sector) (h : s.valid = true → q ∈ s.order) (c : Nat) :
    (run c q s (inject tr)).valid = (s.valid && (run c q s (inject tr)).order.contains q) := by
  induction tr generalizing s with
  | nil =>
    change s.valid = (s.valid && s.order.contains q)
    cases hv : s.valid with
    | false => rfl
    | true => simp [h hv]
  | cons k ts ih =>
    simp only [List.mem_cons,not_or] at sep
    let t := step c q s (some k)
    have hv : t.valid = (s.valid && t.order.contains q) := by simp [t,step]
    have ht : t.valid = true → q ∈ t.order := by
      rw [hv]
      simp only [Bool.and_eq_true,List.contains_iff_mem]
      exact fun p => p.2
    have orig : q ∈ (run c q t (inject ts)).order → q ∈ t.order := by
      rw [pureOrder,liftTags]
      exact fromEarlier sep.2 _ _
    change (run c q t (inject ts)).valid = (s.valid && (run c q t (inject ts)).order.contains q)
    rw [ih sep.2 t ht,hv]
    by_cases p : q ∈ (run c q t (inject ts)).order
    · simp [p,orig p]
    · simp [p]

def Related (pool : Stack) (a b : Sector) :=
  a.valid = b.valid ∧ hide pool a.order = hide pool b.order

theorem takenMin (s : Stack) (n : Nat) : s.take (min s.length n) = s.take n := by
  rw [Nat.min_comm,← List.take_take,List.take_length]

theorem clipped {pool a b : Stack} {q c : Nat} {s : Sector}
    (ok : Valid c s.order) (ready : s.valid = true → q ∈ s.order)
    (sub : s.order ⊆ pool) (hq : q ∈ pool) (ha : Apart pool a) (hb : Apart pool b)
    (eq : min c (distinct a) = min c (distinct b)) :
    Related pool (run c q s (inject a)) (run c q s (inject b)) := by
  have same : hide pool (run c q s (inject a)).order =
              hide pool (run c q s (inject b)).order := by
    have diff : c-distinct a = c-distinct b := by omega
    rw [pureOrder,pureOrder,liftTags,liftTags,projected ok sub ha,
      projected ok sub hb,eq,diff]
  refine ⟨?_,same⟩
  rw [stillValid (fun h => ha _ h hq) s ready c,
      stillValid (fun h => hb _ h hq) s ready c,redactedMem hq same]

theorem continueSame {pool : Stack} {q : Nat} (hq : q ∈ pool) (c : Nat)
    {a b : Sector} (rel : Related pool a b)
    {es : Events} (safe : tags q es ⊆ pool) :
    Related pool (run c q a es) (run c q b es) := by
  induction es generalizing a b with
  | nil => exact rel
  | cons e es ih =>
    have u : tag q e ∈ pool := safe (by simp [tags])
    have v : tags q es ⊆ pool := fun _ h => safe (List.mem_cons_of_mem _ h)
    have ord : hide pool (finiteTouch c a.order (tag q e)) =
        hide pool (finiteTouch c b.order (tag q e)) := by
      rw [liftTouch u,liftTouch u,rel.2]
    apply ih (a:=step c q a e) (b:=step c q b e) _ v
    exact ⟨by simp only [step,rel.1,redactedMem hq ord],ord⟩

theorem emptyStart {q c : Nat} {h : Events} {pool : Stack} (sub : tags q h ⊆ pool) :
    let s := run c q empty h
    (Valid c s.order ∧ (s.valid = true → q ∈ s.order) ∧ s.order ⊆ pool) := by
  refine ⟨carry (cold c) h,?_,?_⟩
  · induction h using fromTail with
    | nil => simp [run,empty]
    | last ys e _ =>
      rw [join]
      change (step c q _ e).valid = true → q ∈ (step c q _ e).order
      simp only [step,Bool.and_eq_true,List.contains_iff_mem]
      exact fun g => g.2
  · rw [pureOrder]
    have eq := finiteEquivalent c (tags q h) (s:=[]) (by simp)
    rw [List.take_nil] at eq
    change finitePass c (tags q h) [] ⊆ pool
    rw [eq]
    intro k hk
    have hh := (containsTag (tags q h) [] k).mp (List.mem_of_mem_take hk)
    exact sub (hh.resolve_right (by simp))

#print axioms clipped
#print axioms continueSame
#print axioms emptyStart
end Retained

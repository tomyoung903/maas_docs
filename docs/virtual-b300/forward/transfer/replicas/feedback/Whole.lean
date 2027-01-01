import Rank
/-!
A packet reads one required home pair per partition. If either pair
misses, a whole-transfer machine gives the same response as on a
complete miss. This assumption is essential. A split transfer need
not charge the same time after one hit.
-/
namespace StackLaw.Copies.Whole
open scoped Classical
set_option maxHeartbeats 2000000
abbrev State := Ranks Bool

structure Packet where
  read : Bool
  before : State
  key : Bool → Nat
  later : State

def action (q : Packet) : State := fun i => q.before i ++ q.key i :: q.later i

def success (c : Nat) (s : State) (q : Packet) : Prop :=
  q.read = true ∧ ∀ i, q.key i ∈ (pass (q.before i) (s i)).take c

variable {α : Type}
inductive Plan (α : Type) where
  | done (answer : α)
  | issue (q : Packet) (hit miss : Plan α)
open Plan

def order : Plan α → State
  | done _ => blank Bool
  | issue q _ m => fun i => action q i ++ order m i

def reads : Plan α → Prop
  | done _ => False
  | issue q _ m => q.read = true ∨ reads m

def coldValue : Plan α → α
  | done x => x
  | issue _ _ m => coldValue m

def cold (c : Nat) (s : State) : Plan α → Prop
  | done _ => True
  | issue q _ m => ¬success c s q ∧ cold c (update (action q) s) m

noncomputable def execute (c : Nat) (s : State) : Plan α → α × State
  | done x => (x,s)
  | issue q h m =>
    if success c s q then execute c (update (action q) s) h
    else execute c (update (action q) s) m

theorem samePath (c : Nat) (s : State) (p : Plan α) (a : cold c s p) :
    execute c s p = (coldValue p,update (order p) s) := by
  induction p generalizing s with
  | done x => rfl
  | issue q h m _ ih =>
    rw [execute,ite_eq_right a.1,ih _ a.2,coldValue]
    congr 1
    funext i
    simp [update,order,join]

theorem one (c : Nat) (s : State) (p : Plan α) (i : Bool)
    (a : misses c (s i) (order p i)) : cold c s p := by
  induction p generalizing s with
  | done x => trivial
  | issue q h m _ ih =>
    refine ⟨fun yes => ?_,ih _ ?_⟩
    · exact a (q.before i) (q.later i ++ order m i) (q.key i)
        (by simp [order,action]) (yes.2 i)
    · intro u v k e
      have bad := a (action q i ++ u) v k (by simp [order,e])
      rwa [join] at bad

theorem survive (c : Nat) (tr keys s : Stack) (ok : warm keys s c)
    (allowed : tr ⊆ keys) : warm keys (pass tr s) c := by
  induction tr generalizing s with
  | nil => exact ok
  | cons k t ih =>
    exact ih _ (stays ok (allowed (by simp : k ∈ k::t))).2
      (fun _ h => allowed (List.mem_cons_of_mem _ h))

theorem melted (c : Nat) (s keys : State) (p : Plan α)
    (fit : ∀ i, warm (keys i) (s i) c)
    (sub : ∀ i, order p i ⊆ keys i)
    (loads : reads p) : ¬cold c s p := by
  induction p generalizing s with
  | done x => exact False.elim loads
  | issue q h m _ ih =>
    intro bad
    rcases loads with now|rest
    · apply bad.1
      refine ⟨now,fun i => ?_⟩
      have w := survive c (q.before i) (keys i) (s i) (fit i)
        (fun k seen => sub i (by simp [order,action,seen]))
      exact (stays w (show q.key i ∈ keys i from sub i (by simp [order,action]))).1
    · apply ih _ _ _ rest bad.2
      · exact fun i => survive _ _ _ _ (fit i)
          (fun k seen => sub i (by simp [order,seen]))
      · exact fun i k seen => sub i (by simp [order,seen])

theorem afterSweep (c : Nat) (s : State) (p : Plan α)
    (unique : ∀ i, (order p i).Nodup) (loads : reads p) :
    cold c (update (order p) s) p ↔ ∃ i, c < (order p i).length := by
  constructor
  · intro bad
    apply Classical.byContradiction
    intro none
    apply melted c _ (order p) p _ (fun i _ h => h) loads bad
    intro i
    have fits : (order p i).length ≤ c :=
      Nat.le_of_not_gt (fun h => none ⟨i,h⟩)
    exact swept _ (fun _ h => h) (by rwa [Rank.size _ (unique i)])
  · rintro ⟨i,over⟩
    exact one _ _ _ i (afterOne _ (unique i) over)

noncomputable def initial (c : Nat) (p : Plan α) : Nat → State
  | 0 => blank Bool
  | n+1 => (execute c (initial c p n) p).2

theorem resetCold (c : Nat) (p : Plan α)
    (unique : ∀ i, (order p i).Nodup) :
    cold c (initial c p 0) p := one _ _ _ false (empty (unique false))

theorem firstRound (c : Nat) (p : Plan α) (unique : ∀ i, (order p i).Nodup) :
    initial c p 1 = update (order p) (blank Bool) := by
  rw [initial,samePath c _ p (resetCold c p unique)]
  rfl

-- A single overflowing partition suffices for a fixed point. The
-- converse concerns universal packet misses, not equality of ticks.
theorem permanent (c : Nat) (p : Plan α)
    (unique : ∀ i, (order p i).Nodup) (loads : reads p) :
    (∀ n, cold c (initial c p n) p) ↔ ∃ i, c < (order p i).length := by
  constructor
  · intro all
    have a := all 1
    rw [firstRound c p unique] at a
    exact (afterSweep c _ p unique loads).mp a
  · intro over n
    induction n with
    | zero => exact resetCold c p unique
    | succ n ih =>
      rw [initial,samePath c _ _ ih]
      exact (afterSweep c _ p unique loads).mpr over

theorem ticks (c : Nat) (p : Plan α)
    (unique : ∀ i, (order p i).Nodup) (loads : reads p)
    (over : ∃ i, c < (order p i).length) (n : Nat) :
    (execute c (initial c p n) p).1 = coldValue p := by
  rw [samePath c _ _ ((permanent c p unique loads).mpr over n)]

#print axioms afterSweep
#print axioms permanent
#print axioms ticks
end StackLaw.Copies.Whole

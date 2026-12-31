import LandingEngine
import RoutePort
/-!
 A one-tick reservation can be moved before other one-tick reservations.
 The exchange below allows any release times, any execution order, any
 fixed set of free ticks, and any common deadline. The issue sequence and
 its subsequent data-dependent choices are outside this local result.
-/
namespace ReturnDelay.UnitSlot
open Routed Routed.Port
abbrev Free := Nat → Prop

def remove (f : Free) (r : Nat) : Free := fun x => f x ∧ x ≠ r

def Can (f : Free) (deadline : Nat) : List Nat → Prop
  | [] => True
  | due :: rest => ∃ t, due ≤ t ∧ t < deadline ∧ f t ∧ Can (remove f t) deadline rest

structure Carry (a b : Free) (d : Nat) (g : Nat → Nat) : Prop where
  valid : ∀ t, a t → t < d → b (g t)
  later : ∀ t, a t → t < d → t ≤ g t
  below : ∀ t, a t → t < d → g t < d
  inj : ∀ t u, a t → a u → t < d → u < d → g t = g u → t = u

theorem transfer {a b : Free} {d : Nat} {g : Nat → Nat} (h : Carry a b d g)
    (jobs : List Nat) (possible : Can a d jobs) : Can b d jobs := by
  induction jobs generalizing a b with
  | nil => exact True.intro
  | cons x xs ih =>
    obtain ⟨t,xt,td,ha,tail⟩ := possible
    refine ⟨g t, Nat.le_trans xt (h.later t ha td), h.below t ha td, h.valid t ha td, ?_⟩
    apply ih _ tail
    constructor
    · intro i hi di
      exact ⟨h.valid i hi.1 di,fun eq => hi.2 (h.inj i t hi.1 ha di td eq)⟩
    · exact fun i hi => h.later i hi.1
    · exact fun i hi => h.below i hi.1
    · exact fun i j hi hj => h.inj i j hi.1 hj.1

def replace (t u x : Nat) := if x = t then u else x

theorem relocate {f : Free} {t u d : Nat}
    (hu : f u) (earlier : t ≤ u) (valid : u < d) :
    Carry (remove f u) (remove f t) d (replace t u) := by
  constructor
  · rintro x ⟨hx,neq⟩ _
    by_cases h : x = t
    · subst x
      exact ⟨by simpa [replace] using hu, by simp [replace,Ne.symm neq]⟩
    · simpa [replace,h,remove] using (show f x ∧ x ≠ t from ⟨hx,h⟩)
  · intro x _ _
    unfold replace
    split <;> omega
  · intro x _ xd
    unfold replace
    split <;> omega
  · rintro x y ⟨_,xu⟩ ⟨_,yu⟩ _ _ eq
    unfold replace at eq
    split at eq <;> split at eq <;> omega

theorem choose_first {f : Free} {d t due : Nat} (tail : List Nat)
    (ok : due ≤ t) (yes : f t) (small : ∀ u, due ≤ u → f u → t ≤ u) :
    Can f d (due :: tail) ↔ t < d ∧ Can (remove f t) d tail := by
  constructor
  · rintro ⟨u,lo,hi,allowed,rest⟩
    have early := small u lo allowed
    exact ⟨Nat.lt_of_le_of_lt early hi,transfer (relocate allowed early hi) tail rest⟩
  · exact fun h => ⟨t,ok,h.1,yes,h.2⟩

/-- A contiguous opening can be used as a fallback even if the
    small pieces have different individual release times. -/
theorem interval (jobs : List Nat) {f : Free} {a d : Nat}
    (dues : ∀ x ∈ jobs, x ≤ a) (finish : a+jobs.length ≤ d)
    (clear : ∀ t, a ≤ t → t < a+jobs.length → f t) : Can f d jobs := by
  induction jobs generalizing a f with
  | nil => exact True.intro
  | cons x xs ih =>
    simp only [List.length_cons] at finish clear
    refine ⟨a,dues x List.mem_cons_self,by omega,clear a (by omega) (by omega),?_⟩
    apply ih (a:=a+1)
    · intro y hy
      exact Nat.le_trans (dues y (List.mem_cons_of_mem _ hy)) (Nat.le_succ _)
    · omega
    · exact fun t lt hi => ⟨clear _ (by omega) (by omega),by omega⟩

theorem landing_one (b : ByteArray) (m : UInt8) (issue due d : Nat)
    (tail : List Nat) :
    let t := earliest b issue due 1 m
    Can (available b 1 m) d (max (issue+1) due :: tail) ↔
      t < d ∧ Can (remove (available b 1 m) t) d tail := by
  obtain ⟨lo,free,small⟩ := opening_spec b (max (issue+1) due) 1 m
  exact choose_first tail lo free small

theorem landing_upper (b : ByteArray) (m : UInt8) (issue last : Nat)
    (jobs : List Nat) (ready : ∀ x ∈ jobs, x ≤ last) :
    let ts := jobs.map (max (issue+1))
    let start := earliest b issue last jobs.length m
    Can (available b 1 m) (start + jobs.length) ts := by
  dsimp
  obtain ⟨lo,free,_⟩ := opening_spec b (max (issue+1) last) jobs.length m
  unfold earliest
  apply interval (a:=opening b (max (issue+1) last) jobs.length m)
  · intro x hx
    obtain ⟨y,hy,rfl⟩ := List.mem_map.mp hx
    have h := ready y hy
    omega
  · simp
  · simp only [List.length_map]
    intro t low hi j bound tj u
    exact free j bound (by omega) (by omega)

end ReturnDelay.UnitSlot
#print axioms ReturnDelay.UnitSlot.transfer
#print axioms ReturnDelay.UnitSlot.choose_first
#print axioms ReturnDelay.UnitSlot.landing_one
#print axioms ReturnDelay.UnitSlot.landing_upper

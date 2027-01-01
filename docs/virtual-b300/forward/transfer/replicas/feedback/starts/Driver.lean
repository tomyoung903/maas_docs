import ThreeLaunches
open StackLaw StackLaw.Copies.Visibility
namespace Pairing
set_option maxHeartbeats 2400000

-- The data allowed to vary are the preceding completed order at
-- each set, and the decision tree to run next. The latter may branch
-- on observed residency. Both fields may vary between trials.
structure Driver (ι : Type) where
  prior : Ranks ι
  next : Tree ι Int

variable {ι : Type} [DecidableEq ι]

omit [DecidableEq ι] in
def allowed (home : Ranks ι) (d : Driver ι) : Prop :=
  (∀ i, home i ⊆ d.prior i) ∧ guarded home d.next

def time (c : ι → Nat) (x : Ranks ι) (d : Driver ι) : Int :=
  (walk c (update d.prior x) d.next).1

def canonical (c : ι → Nat) (d : Driver ι) := time c (fun _ => []) d

theorem determined (c : ι → Nat) (home x : Ranks ι) (d : Driver ι)
    (h : allowed home d) : time c x d = canonical c d :=
  (forget c home d.prior x _ h.1 d.next h.2).1

def permitted (home : Ranks ι) (w : List (Ranks ι × Driver ι)) : Prop :=
  ∀ u ∈ w, allowed home u.2

def times (c : ι → Nat) (w : List (Ranks ι × Driver ι)) : List Int :=
  w.map fun u => time c u.1 u.2

theorem forgetPast (c : ι → Nat) (home : Ranks ι) (w : List (Ranks ι × Driver ι))
    (h : permitted home w) :
    times c w = (w.map Prod.snd).map (canonical c) := by
  unfold times
  rw [List.map_map]
  exact List.map_congr_left fun a ha => determined c home a.1 a.2 (h a ha)

-- A finite frequency statement. It assumes no independence, no fixed
-- order, no common starting state and no particular per-tag capacity.
theorem equalMultiset (c : ι → Nat) (home : Ranks ι) (a b : List (Ranks ι × Driver ι))
    (ha : permitted home a) (hb : permitted home b)
    (eq : (a.map Prod.snd).Perm (b.map Prod.snd)) :
    (times c a).Perm (times c b) := by
  rw [forgetPast c home a ha,forgetPast c home b hb]
  exact eq.map _

structure Band where
  ns : Nat
  percent : Nat

-- Inputs are nonnegative durations in ns. All endpoints in 0.01 ns.
def lo (q : Band) (x : Int) := 100*x - q.percent*x - 100*q.ns
def hi (q : Band) (x : Int) := 100*x + q.percent*x + 100*q.ns
def accepts (q : Band) (x t : Int) := lo q x ≤ t ∧ t ≤ hi q x
def both (q : Band) (x y : Int) :=
  max (lo q x) (lo q y) ≤ min (hi q x) (hi q y)
instance (q : Band) (x y : Int) : Decidable (both q x y) := by
  unfold both; infer_instance

theorem overlap (q : Band) (x y : Int) :
    both q x y ↔ ∃ t, accepts q x t ∧ accepts q y t := by
  unfold both accepts
  constructor
  · intro h;exact ⟨max (lo q x) (lo q y),by omega⟩
  · rintro ⟨t,_,_⟩;omega

theorem necessary (c : ι → Nat) (home s t : Ranks ι) (d : Driver ι)
    (h : allowed home d) (q : Band) (x y : Int)
    (a : accepts q x (time c s d)) (b : accepts q y (time c t d)) : both q x y := by
  rw [determined c home s d h] at a
  rw [determined c home t d h] at b
  exact (overlap q x y).mpr ⟨_,a,b⟩

#print axioms equalMultiset
#print axioms necessary
end Pairing

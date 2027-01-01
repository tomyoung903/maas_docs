import Prospective
import Falsifiers
/-! A prospective order contrast, chosen without any prospective times.
Both paths use the same grid. The objective is the smaller separation
between the two runs in the original model and the reverse separation
guaranteed for every positive triple that passes the BF16 order test. -/
namespace RankStudy.Forward
open SmallGrid
set_option maxRecDepth 56000
set_option maxHeartbeats 4600000

def low : Profile → Nat
  | .even => 0 | .split => 3 | .wide => 1 | .compact => 1
def high : Profile → Nat
  | .even => 0 | .split => 8 | .wide => 8 | .compact => 4

def validShift (s : Profile) :=
  (List.range 148).all (fun i =>
    let n := i+1
    decide (shortClock .even n + low s ≤ shortClock s n ∧
      shortClock s n ≤ shortClock .even n + high s))

theorem rangeGrid (s : Profile) {n : Nat} (hn : ticksOK n) :
    shortClock .even n + low s ≤ shortClock s n ∧
      shortClock s n ≤ shortClock .even n + high s := by
  have q : validShift s = true := by cases s <;> decide +kernel
  cases n with
  | zero => have := hn.1;omega
  | succ k =>
    have h : k ∈ List.range 148 := List.mem_range.mpr hn.2
    have y := List.all_eq_true.mp q k h
    exact of_decide_eq_true y

def score (d : Delays) (i : Nat) := time d (costOf i)
def first (d : Delays) (i : Nat) := score d i + low (source i).shape
def last (d : Delays) (i : Nat) := score d i + high (source i).shape

theorem gridBound (d : Delays) (i : Nat) {n : Nat} (hn : ticksOK n) :
    first d i + shortClock .even n ≤ ticks d i n ∧
    ticks d i n ≤ last d i + shortClock .even n := by
  have := rangeGrid (source i).shape hn
  unfold ticks first last score
  omega

def Reverses (i j n k : Nat) :=
  ticks original i n + k ≤ ticks original j n ∧
  ∀ d, Positive d → Pass panel d → ticks d j n + k ≤ ticks d i n

def comparison (i j : Nat) :=
  decide ((last original j ≤ first original i + 18 ∨
    last corner i ≤ first corner j + 18) ∨ (i=56 ∧ j=71))

set_option maxHeartbeats 170000000 in
theorem inventory : ids.all (fun i => ids.all (comparison i)) = true := by decide +kernel

theorem inIds {i : Nat} (h : Tracked i) : i ∈ ids := by
  rw [← covered.1]
  exact List.mem_filter.mpr ⟨List.mem_range.mpr h.1,decide_eq_true h.2⟩

theorem pair {n : Nat} : ticks original 56 n + 21 = ticks original 71 n := by
  have a : time original fn56 = 620 := by decide +kernel
  have b : time original fn71 = 641 := by decide +kernel
  change time original fn56 + shortClock .even n + 21 =
    time original fn71 + shortClock .even n
  rw [a,b];omega

theorem bounds {n : Nat} {d : Delays} (h : Pass panel d) :
    ticks d 71 n + 25 ≤ ticks d 56 n ∧ ticks d 56 n ≤ ticks d 71 n + 95 := by
  have maxOK : corners.all (fun x => decide (time x fn71 ≤ 595)) = true := by decide +kernel
  obtain ⟨x,hx,u⟩ := upperCorners h
  have m := of_decide_eq_true (List.all_eq_true.mp maxOK x hx)
  have z : time zero fn71 = 525 := by decide +kernel
  have l : time zero fn71 ≤ time d fn71 := clocks _ (Nat.zero_le _) (Nat.zero_le _) (Nat.zero_le _)
  have t : time d fn71 ≤ time x fn71 := clocks _ u.1 u.2.1 u.2.2
  change time d fn71 + shortClock .even n + 25 ≤ time d (flat 620) + shortClock .even n ∧
    time d (flat 620) + shortClock .even n ≤ time d fn71 + shortClock .even n + 95
  rw [flatTime];omega

theorem sharpRange :
    (∃ d, Positive d ∧ Pass panel d ∧ ∀ n, ticks d 71 n + 25 = ticks d 56 n) ∧
    (∃ d, Positive d ∧ Pass panel d ∧ ∀ n, ticks d 71 n + 95 = ticks d 56 n) := by
  have a := positiveCorner (show corner ∈ corners by simp [corners])
  have b : Pass panel ⟨1,1,1⟩ := (accepted _).mp (by decide +kernel)
  constructor
  · refine ⟨corner,a.1,a.2,?_⟩
    intro n
    change 595 + shortClock .even n + 25 = 620 + shortClock .even n
    omega
  · refine ⟨⟨1,1,1⟩,by unfold Positive;decide,b,?_⟩
    intro n
    change 525 + shortClock .even n + 95 = 620 + shortClock .even n
    omega

theorem winner (n : Nat) : Reverses 56 71 n 21 := by
  refine ⟨Nat.le_of_eq pair,?_⟩
  intro d _ h
  have v := (bounds (n := n) h).1
  omega

theorem best {i j n k : Nat} (a : Tracked i) (b : Tracked j)
    (size : ticksOK n) (w : Reverses i j n k) :
    k ≤ 21 ∧ (18 < k → i=56 ∧ j=71) := by
  have l := List.all_eq_true.mp (List.all_eq_true.mp inventory i (inIds a)) j (inIds b)
  have p := positiveCorner (show corner ∈ corners by simp [corners])
  have f := w.1
  have g := w.2 corner p.1 p.2
  rcases of_decide_eq_true l with (u|u)|⟨rfl,rfl⟩
  · have x := (gridBound original i size).1
    have y := (gridBound original j size).2
    omega
  · have x := (gridBound corner i size).2
    have y := (gridBound corner j size).1
    omega
  · have v := pair (n := n)
    exact ⟨by omega,fun _ => ⟨rfl,rfl⟩⟩

#print axioms best
#print axioms winner
#print axioms sharpRange
end RankStudy.Forward

import Std
/-!
A test of a hypothesized *upper* bound on admissions into resident slots.
Markers are sampled strictly inside a CTA's execution. There is no bound
on the lag from admission to the first mark, or the lag from the second
mark to freeing the slot. Either lag can vary with the block.
-/
namespace BlockWindow
set_option maxHeartbeats 900000

structure Stamp where
  first : Nat
  last : Nat
  deriving Inhabited, Repr

/-- Hidden times use signed integer subunits. Take any positive number
    of subunits per ns. Shifting both by one arbitrary origin is harmless. -/
structure Run where
  mark : Stamp
  enter : Int
  leave : Int

def clock (scale m : Nat) : Int := ↑scale * (m : Int)
def left (scale e u : Nat) := clock scale u - clock scale e
def right (scale e v : Nat) := clock scale v + clock scale e
def Sound (scale e : Nat) (r : Run) :=
  r.enter ≤ right scale e r.mark.first ∧ left scale e r.mark.last ≤ r.leave

def firstBy (v : Nat) (m : Stamp) := decide (m.first ≤ v)
def lastBefore (u : Nat) (m : Stamp) := decide (m.last < u)
def live (a : Int) (r : Run) := decide (r.enter < a ∧ a ≤ r.leave)
def newIn (a b : Int) (r : Run) := decide (a ≤ r.enter ∧ r.enter ≤ b)
def num (p : α → Bool) (xs : List α) := (xs.filter p).length

def Peak (c : Nat) (xs : List Run) := ∀ t : Int, num (live t) xs ≤ c

/-- Any closed window may contain a free burst plus a rate times its
    duration. Numerator/denominator is the proposed CTAs per cycle.
    The rate bound is silent about all upstream queues. -/
def Limit (scale mhz top bottom burst : Nat) (xs : List Run) :=
  ∀ a b : Int, a ≤ b →
    (num (newIn a b) xs - burst) * (1000 * bottom) * scale ≤
      (b-a).toNat * (mhz * top)

theorem monotoneClock (s : Nat) {a b : Nat} (e : a ≤ b) : clock s a ≤ clock s b :=
  Int.mul_le_mul_of_nonneg_left (Int.ofNat_le.mpr e) (Int.natCast_nonneg _)

theorem categories {r : Run} {s e u v : Nat} (h : Sound s e r)
    (early : firstBy v r.mark = true) :
    lastBefore u r.mark = true ∨ live (left s e u) r = true ∨
      newIn (left s e u) (right s e v) r = true := by
  unfold firstBy at early
  simp only [decide_eq_true_eq] at early
  have a := monotoneClock s early
  by_cases d : r.mark.last < u
  · exact Or.inl (decide_eq_true d)
  · have b := monotoneClock s (Nat.le_of_not_lt d)
    apply Or.inr
    by_cases t : r.enter < left s e u
    · apply Or.inl
      unfold live
      apply decide_eq_true
      exact ⟨t,by unfold left;unfold Sound left at h;omega⟩
    · apply Or.inr
      unfold newIn
      apply decide_eq_true
      exact ⟨by omega,by unfold right;unfold Sound right at h;omega⟩

theorem cons (p : α → Bool) (a : α) (xs : List α) :
    num p (a::xs) = num p xs + if p a then 1 else 0 := by
  by_cases h : p a <;> simp [num,h]

theorem count {xs : List Run} {s e : Nat} (u v : Nat)
    (valid : ∀ r ∈ xs, Sound s e r) :
    num (firstBy v) (xs.map Run.mark) ≤ num (lastBefore u) (xs.map Run.mark)
      + num (live (left s e u)) xs + num (newIn (left s e u) (right s e v)) xs := by
  induction xs with
  | nil => simp [num]
  | cons r xs ih =>
    have h := categories (u:=u) (v:=v) (valid r (by simp))
    specialize ih (fun q g => valid q (by simp [g]))
    simp only [List.map_cons,cons]
    by_cases hit : firstBy v r.mark = true
    · rcases h hit with h | h | h <;> simp only [hit,h,ite_true] <;> omega
    · rw [ite_eq_right hit]
      omega

def demand (ms : List Stamp) (u v c : Nat) :=
  num (firstBy v) ms - (num (lastBefore u) ms + c)

theorem lower {xs : List Run} {s e c : Nat} (u v : Nat)
    (valid : ∀ r ∈ xs, Sound s e r) (bound : Peak c xs) :
    demand (xs.map Run.mark) u v c ≤ num (newIn (left s e u) (right s e v)) xs := by
  have a := count u v valid
  have b := bound (left s e u)
  unfold demand
  omega

theorem span {s u v : Nat} (e : Nat) (order : u ≤ v) :
    left s e u ≤ right s e v ∧
    (right s e v-left s e u).toNat = (v-u+2*e)*s := by
  have a := monotoneClock s order
  have b : 0 ≤ clock s e := Int.mul_nonneg (Int.natCast_nonneg _) (Int.natCast_nonneg _)
  have z : left s e u ≤ right s e v := by unfold left right;omega
  refine ⟨z,?_⟩
  rw [Nat.mul_comm _ s,Nat.mul_add,Nat.mul_sub, Nat.mul_comm 2 e,← Nat.mul_assoc,
      Nat.mul_two]
  have d := Nat.mul_le_mul_left s order
  unfold left right clock
  simp only [←Int.natCast_mul]
  omega

/-- This is an implication from any hidden history satisfying the three
    physical hypotheses to an inequality solely on observed timestamps. -/
theorem necessary {xs : List Run} {s e c mhz p q burst u v : Nat}
    (resolution : 0 < s) (order : u ≤ v) (valid : ∀ r ∈ xs, Sound s e r)
    (peak : Peak c xs) (rate : Limit s mhz p q burst xs) :
    (demand (xs.map Run.mark) u v c - burst) * (1000*q) ≤
      (v-u+2*e) * (mhz*p) := by
  have d := Nat.sub_le_sub_right (lower u v valid peak) burst
  have t := span (s:=s) e order
  have r := rate _ _ t.1
  rw [t.2,Nat.mul_assoc (v-u+2*e),Nat.mul_comm s,←Nat.mul_assoc (v-u+2*e)] at r
  exact Nat.le_of_mul_le_mul_right
    (Nat.le_trans (Nat.mul_le_mul_right s (Nat.mul_le_mul_right _ d)) r) resolution

#print axioms lower
#print axioms necessary
end BlockWindow

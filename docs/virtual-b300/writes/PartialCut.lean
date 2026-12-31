import Std
/-!
Necessary payload for a proposed store interpretation. Counts and service
ceilings are hypotheses. This does not assert a cache policy on the B300.

A program-order projection assigns a release tick to each output update.
The Bellman inequality along each edge proves an earliest issue bound on
any path, without requiring a particular branch outcome. A traffic cut
counts only the updates known to issue no earlier than its cutoff.
-/
namespace PartialCut
abbrev Edge := Nat → Nat → Nat → Prop

inductive Arrival (edge : Edge) : Nat → Nat → Prop where
  | start (t) : Arrival edge 0 t
  | next {i j before after latency : Nat} (h : Arrival edge i before)
      (step : edge i j latency) (wait : before + latency ≤ after) : Arrival edge j after

theorem release {edge : Edge} (potential : Nat → Nat)
    (first : potential 0 = 0)
    (bound : ∀ i j n, edge i j n → potential j ≤ potential i + n)
    {pc t : Nat} (issue : Arrival edge pc t) : potential pc ≤ t := by
  induction issue with
  | start t => omega
  | next _ step wait ih =>
    have := bound _ _ _ step
    omega

structure Event where
  earliest : Nat
  actual : Nat
  paid : Nat
  deriving Repr

def mass (r : Nat) : List Event → Nat
  | [] => 0
  | e :: es => (if r ≤ e.actual then e.paid else 0) + mass r es

def count (r : Nat) : List Event → Nat
  | [] => 0
  | e :: es => (if r ≤ e.earliest then 1 else 0) + count r es

theorem mandatory (t cost : Nat) (es : List Event)
    (h : ∀ e ∈ es, e.earliest ≤ e.actual ∧ cost ≤ e.paid) :
    count t es * cost ≤ mass t es := by
  induction es with
  | nil => simp [count,mass]
  | cons e es ih =>
    have head := h e (by simp)
    have tail := ih (fun v m => h v (List.mem_cons_of_mem e m))
    rw [count,mass,Nat.add_mul]
    by_cases early : t ≤ e.earliest
    · rw [ite_eq_left early,ite_eq_left (by omega : t ≤ e.actual),Nat.one_mul]
      omega
    · rw [ite_eq_right early,Nat.zero_mul]
      omega

/-- Clock in MHz, rate in decimal MB/s, time in ns. The inequality
    includes all service performed before the stated end of the record.
    Time already consumed before the cutoff does not supply later work. -/
def needed (clk rate tick units bytes : Nat) :=
  tick * rate * 1000 + units * bytes * clk * 1000

def Fits (clk rate tick duration : Nat) (es : List Event) :=
  needed clk rate tick (mass tick es) 1 ≤ duration * clk * rate

theorem cut {es : List Event} {clk rate tick duration cost units : Nat}
    (h : ∀ e ∈ es, e.earliest ≤ e.actual ∧ cost ≤ e.paid)
    (work : units ≤ count tick es) (band : Fits clk rate tick duration es) :
    needed clk rate tick units cost ≤ duration * clk * rate := by
  have ge := Nat.le_trans (Nat.mul_le_mul_right cost work) (mandatory tick cost es h)
  unfold Fits needed at band
  unfold needed
  rw [Nat.mul_one] at band
  exact Nat.le_trans (Nat.add_le_add_left (Nat.mul_le_mul_right 1000
    (Nat.mul_le_mul_right clk ge)) _) band

theorem exclusion {es : List Event} {clk rate tick duration cost units top slack : Nat}
    (h : ∀ e ∈ es, e.earliest ≤ e.actual ∧ cost ≤ e.paid)
    (work : units ≤ count tick es) (recorded : duration ≤ top)
    (insufficient : (top + slack) * clk * rate < needed clk rate tick units cost) :
    ¬ Fits clk rate tick (duration + slack) es := by
  intro band
  have x := cut h work band
  have y := Nat.mul_le_mul_right rate (Nat.mul_le_mul_right clk (Nat.add_le_add_right recorded slack))
  omega

/-- Even if the other modifications are free, at most this many can each
    consume an entire isolated read plus write in the observed interval. -/
theorem paid_pairs {es : List Event} {duration rate n : Nat}
    (band : Fits 1 rate 0 duration es)
    (h : 64*n ≤ mass 0 es) : n ≤ duration * rate / 64000 := by
  unfold Fits needed at band
  simp only [Nat.zero_mul,Nat.zero_add,Nat.mul_one] at band
  apply (Nat.le_div_iff_mul_le (by decide : 0 < 64000)).mpr
  have g := Nat.le_trans (Nat.mul_le_mul_right 1000 h) band
  rw [Nat.mul_comm 64 n,Nat.mul_assoc n 64 1000] at g
  exact g

def minNs (numer den : Nat) := (numer + den - 1) / den
theorem ceil_ok {n d t : Nat} (pos : 0<d) :
    minNs n d ≤ t ↔ n ≤ t*d := by
  rw [minNs, Nat.div_le_iff_le_mul pos]
  omega

#print axioms release
#print axioms mandatory
#print axioms exclusion
#print axioms paid_pairs
#print axioms ceil_ok
end PartialCut

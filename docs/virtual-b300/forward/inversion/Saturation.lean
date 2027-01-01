import SaturationBound

/-! All traffic consists of pre-supplied independent 512-byte loads.
Grant one in slot i mod 3201 at tick floor(i H/den) and send requests
through both queues in i order, including ties. Map slot b to SM b mod 148.
No instruction availability, address stripes, or other work are modeled. -/
namespace Inversion.Loads
set_option maxHeartbeats 1600000

def tick (i : Nat) := (i*H)/den
def pos (i : Nat) := i%3201
def worker (i : Nat) := pos i % 148

theorem calendar {i j : Nat} (h : i < j) :
    tick i ≤ tick j ∧
    (pos i = pos j → tick i + 434 ≤ tick j) ∧
    (worker i = worker j → tick i + 12 ≤ tick j) := by
  have spaced : worker i = worker j → i + 93 ≤ j := by
    intro z
    unfold worker pos at z
    have aux : i%3201/148 ≤ 21 := by omega
    by_cases w : i/3201 = j/3201 <;> omega
  have dist : pos i = pos j → i+3201 ≤ j := by unfold pos;omega
  unfold tick den H
  exact ⟨by omega,fun e => by have := dist e;omega,fun e => by have := spaced e;omega⟩

theorem positions (i : Nat) :
    worker i < 148 ∧
    pos i = 148*(pos i/148) + worker i ∧
    pos i/148 < (if worker i < 93 then 22 else 21) := by
  unfold worker pos
  split <;> omega

def wheel (k : Nat) (h : 3201 ≤ k) : Assignment k where
  atTick := tick
  owner := pos
  legal := fun i => Nat.lt_of_lt_of_le (Nat.mod_lt i (by decide : 0 < 3201)) h
  held := fun _ _ e => (calendar e).2.1

def transfer (t : Nat → Nat) : Nat → Queues
  | 0 => ⟨0,0⟩
  | i+1 => issue (t i*den) (transfer t i) .miss

theorem jammed (i : Nat) :
    (transfer tick i).front ≤ i*H ∧
    (transfer tick i).back ≤ L+i*H ∧
    (i = 0 ∨ (transfer tick i).back = L+i*H) := by
  induction i with
  | zero => simp [transfer]
  | succ i ih =>
    obtain ⟨f,g,h⟩ := ih
    simp only [transfer,issue]
    have left : tick i * den ≤ i*H := Nat.div_mul_le_self _ _
    have below : max (tick i * den) (transfer tick i).front ≤ i*H := by omega
    simp only [show ((Action.miss == Action.hit) = false) from rfl, Bool.false_eq_true, ↓reduceIte]
    have covered : max (transfer tick i).back
        (max (tick i * den) (transfer tick i).front + L) = L+i*H := by
      rcases h with rfl | q
      · simp [transfer,tick,H,den]
      · omega
    rw [covered,Nat.succ_mul]
    have near : L ≤ H := by decide
    omega

theorem exactTime (i : Nat) :
    (transfer tick (i+1)).back = L+(i+1)*H ∧
    (transfer tick (i+1)).back ≤ (tick i+2)*den := by
  have h := (jammed (i+1)).2.2.resolve_left (Nat.succ_ne_zero i)
  rw [h]
  unfold tick L H den
  omega

theorem noFaster (t : Nat → Nat) (i : Nat) :
    t i*den + L + H ≤ (transfer t (i+1)).back ∧
    L+(i+1)*H ≤ (transfer t (i+1)).back := by
  have step (j : Nat) : (transfer t (j+1)).back =
      max (transfer t j).back (max (t j * den) (transfer t j).front + L) + H := rfl
  refine ⟨by rw [step];omega,?_⟩
  induction i with
  | zero => rw [step];omega
  | succ i ih => rw [step (i+1),Nat.succ_mul];omega
#print axioms calendar
#print axioms positions
#print axioms exactTime
#print axioms noFaster
end Inversion.Loads

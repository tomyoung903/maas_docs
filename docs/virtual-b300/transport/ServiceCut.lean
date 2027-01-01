import Std
/-!
The unit is a service credit. At an issue time t, "release" is t times
the aggregate rate. One 32-byte sector costs 32 times the core clock.
We can either spend it at one queue or spend width times this amount
at one of width queues. This section compares the same request sequence
and release times. Queues with a different return schedule might NOT
generate the same sequence when connected to a warp scheduler.
-/
namespace SectorTransport
structure Job where
  release : Nat
  lane : Nat
  cost : Nat
  deriving DecidableEq, Repr

def Window (w b : Nat) : Nat → List Job → Prop
  | a, [] => a ≤ b
  | a, x::xs => x.lane < w ∧ a ≤ x.release ∧ Window w b x.release xs

def charge (w j : Nat) (x : Job) := if x.lane = j then w*x.cost else 0
def work (price : Job → Nat) (xs : List Job) := (xs.map price).sum
def advance (price : Job → Nat) (q : Nat) (x : Job) :=
  if price x = 0 then q else max q x.release + price x
def finish (price : Job → Nat) (xs : List Job) (q : Nat := 0) :=
  xs.foldl (advance price) q
def Cuts (price : Job → Nat) (d : Nat) : List Job → Prop
  | [] => True
  | x::xs => x.release + work price (x::xs) ≤ d ∧ Cuts price d xs
def clears (w d : Nat) (xs : List Job) :=
  ∀ j, j < w → finish (charge w j) xs ≤ d

variable {w b a d : Nat} {xs : List Job}

theorem allowance (p : Job → Nat) (ok : Window w b a xs) (q : Nat) :
    finish p xs q ≤ b ↔ max a q + work p xs ≤ b ∧ Cuts p b xs := by
  induction xs generalizing a q with
  | nil =>
    change a ≤ b at ok
    simp [work,Cuts,finish]; omega
  | cons x xs ih =>
    obtain ⟨_,ha,more⟩ := ok
    change finish p xs (advance p q x) ≤ b ↔ _
    rw [ih more,Cuts]
    have add : work p (x::xs) = p x + work p xs := rfl
    rw [add]
    have l : max x.release (advance p q x) = max x.release q + p x := by
      by_cases c : p x = 0
      · simp [advance,c]
      · simp only [advance,ite_eq_right c]
        rw [Nat.max_comm q x.release, Nat.max_eq_right (by omega)]
    rw [l]
    constructor
    · rintro ⟨v,h⟩
      exact ⟨by omega,by omega,h⟩
    · rintro ⟨v,l,h⟩
      exact ⟨by omega,h⟩

theorem alone (p : Job → Nat) (ok : Window w b 0 xs) :
    finish p xs ≤ b ↔ Cuts p b xs := by
  rw [allowance p ok]
  apply and_iff_right_of_imp
  cases xs with
  | nil => simp [work]
  | cons x xs => rw [Cuts];omega

/-- The bound is necessary and sufficient, down to the last credit. -/
theorem by_cut (ok : Window w b 0 xs) :
    clears w b xs ↔ ∀ j, j < w → Cuts (charge w j) b xs := by
  simp only [clears,alone _ ok]

def total (f : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n+1 => total f n + f n

theorem one_lane (x : Job) (width n : Nat) :
    total (fun i => charge width i x) n =
      if x.lane < n then width*x.cost else 0 := by
  induction n with
  | zero => simp [total]
  | succ n ih =>
    rw [total,ih]
    unfold charge
    by_cases h : x.lane = n
    · simp [h]
    · have v : x.lane < n+1 ↔ x.lane < n := by omega
      simp [h,v]

theorem combine (f g : Nat → Nat) (n : Nat) :
    total (fun i => f i + g i) n = total f n + total g n := by
  induction n with
  | zero => rfl
  | succ n ih => simp only [total,ih]; omega

theorem distribute (ok : Window w b a xs) :
    total (fun i => work (charge w i) xs) w = w * work Job.cost xs := by
  induction xs generalizing a with
  | nil =>
    have z (n : Nat) : total (fun _ => 0) n = 0 := by
      induction n with
      | zero => rfl
      | succ n ih => simp [total,ih]
    simp [work,z]
  | cons x xs ih =>
    obtain ⟨h,_,more⟩ := ok
    change total (fun i => charge w i x + work (charge w i) xs) w =
      w * (x.cost + work Job.cost xs)
    rw [combine (fun i => charge w i x) (fun i => work (charge w i) xs),
        ih more,one_lane,ite_eq_left h,Nat.mul_add]

theorem together (f : Nat → Nat) (n : Nat) (localOk : ∀ i, i < n → a + f i ≤ b) :
    n * a + total f n ≤ n*b := by
  induction n with
  | zero => simp [total]
  | succ n ih =>
    have now := localOk n (by omega)
    have prior := ih (fun i k => localOk i (by omega))
    rw [Nat.succ_mul,Nat.succ_mul,total]
    omega

theorem all_cuts (pos : 0 < w) (ok : Window w b a xs)
    (h : ∀ j, j < w → Cuts (charge w j) b xs) :
    Cuts Job.cost b xs := by
  induction xs generalizing a with
  | nil => exact True.intro
  | cons x xs ih =>
    have rest : Window w b x.release xs := ok.2.2
    rw [Cuts]
    refine ⟨?_,ih rest (fun i hi => (h i hi).2)⟩
    have v := together (a:=x.release) (b:=b)
      (fun i => work (charge w i) (x::xs)) w (fun i hi => (h i hi).1)
    rw [distribute ok,←Nat.mul_add] at v
    exact Nat.le_of_mul_le_mul_left v pos

/-- Pooling cannot make the *last service* later for a fixed stream. -/
theorem pooled (pos : 0 < w) (ok : Window w b 0 xs) (h : clears w b xs) :
    finish Job.cost xs ≤ b := by
  exact (alone _ ok).mpr (all_cuts pos ok ((by_cut ok).mp h))

#print axioms by_cut
#print axioms distribute
#print axioms pooled
end SectorTransport

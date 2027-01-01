import Precision
namespace Stamp
set_option maxHeartbeats 1600000

/-- This is an extra observation hypothesis. An activity of duration
x/d counter ticks begins at any fractional phase in [0,1). The two
timestamps are each rounded down before subtraction. -/
def recorded (d x k : Nat) :=
  ∃ phase, phase < d ∧ k*d ≤ x+phase ∧ x+phase < (k+1)*d

theorem possible {d : Nat} (_p : 0 < d) (x k : Nat) :
    recorded d x k ↔ k*d < x+d ∧ x < (k+1)*d := by
  constructor
  · rintro ⟨w,j,u,v⟩
    omega
  · intro h
    refine ⟨k*d-x,?_⟩
    rw [Nat.add_mul,Nat.one_mul] at h ⊢
    omega

def oneDuration (ks : List Nat) :=
  ∃ d x, 0 < d ∧ ∀ k ∈ ks, recorded d x k

def extremes (ks : List Nat) (a b : Nat) :=
  decide (a ∈ ks ∧ b ∈ ks) && ks.all (fun k => decide (a ≤ k ∧ k ≤ b))

theorem constant {ks : List Nat} {a b : Nat} (h : extremes ks a b = true) :
    oneDuration ks ↔ b ≤ a+1 := by
  simp only [extremes,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at h
  constructor
  · rintro ⟨d,x,p,u⟩
    have v := ((possible p x b).mp (u b h.1.2)).1
    have w := ((possible p x a).mp (u a h.1.1)).2
    apply (Nat.mul_le_mul_right_iff p).mp
    by_cases m : b ≤ a+1
    · exact Nat.mul_le_mul_right d m
    have larger := Nat.mul_le_mul_right d (show a+1+1 ≤ b by omega)
    rw [Nat.add_mul,Nat.one_mul] at larger
    omega
  · intro u
    refine ⟨2,2*a+1,by decide,?_⟩
    intro k s
    have ht := h.2 k s
    rw [possible (by decide : 0<2)]
    omega

theorem spread {d a b x y : Nat} (p : 0 < d) (lo : recorded d x a)
    (hi : recorded d y b) : b*d+x < a*d+y+2*d := by
  have u := ((possible p x a).mp lo).2
  have v := ((possible p y b).mp hi).1
  rw [Nat.add_mul,Nat.one_mul] at u
  omega

def durations : List Point → List Nat
  | x::y::xs => (y.code-x.code) :: durations xs
  | _ => []

def fromTimes : List Point → List Nat
  | x::y::xs => ((y.time-x.time+16)/32) :: fromTimes xs
  | _ => []

theorem computed {xs : List Point} {prev : Point} (h : order prev xs = true) :
    durations xs = fromTimes xs := by
  match xs with
  | [] | [_] => rfl
  | x::y::ys =>
    simp only [order,Bool.and_eq_true,decide_eq_true_eq] at h
    simp only [durations,fromTimes,computed h.2.2,h.2.1.2.2,Nat.add_sub_cancel_left]

#print axioms constant
#print axioms computed
#print axioms spread
end Stamp

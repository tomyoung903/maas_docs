import Std
/-!
This file is a score check only. The model is evaluated before these observations
are loaded. Each trial here records the two propagation endpoints we need,
namely the total duration and the inter-kernel gap, in nanoseconds.
-/
namespace SplitGap
abbrev Trials := List (Nat × Nat)
def delta (x y : Nat) := x-y + (y-x)
def least (xs : Trials) (pred n d : Nat) : Prop :=
  (∀ p ∈ xs, n * p.1 ≤ d * delta (pred+p.2) p.1) ∧
    ∃ p ∈ xs, n * p.1 = d * delta (pred+p.2) p.1

instance (xs : Trials) (p n d : Nat) : Decidable (least xs p n d) := by
  unfold least
  infer_instance

def t144 : Trials := [(9728,192), (9728,160), (9728,160), (9665,160), (9696,160), (9696,160), (9696,192), (9664,160), (9697,192), (9665,160), (9728,160), (9696,160), (9664,192), (9664,193), (9664,192), (9696,192), (9696,160), (9696,160), (9663,160), (9697,192), (9696,192)]
theorem gap144 : least t144 4914 4557 9664 := by decide
#print axioms gap144

def t256 : Trials := [(10304,160), (10368,160), (10304,160), (10336,160), (10304,160), (10240,160), (10304,160), (10272,160), (10272,160), (10272,192), (10272,192), (10305,160), (10304,160), (10240,160), (10336,160), (10336,160), (10273,160), (10273,160), (10336,160), (10272,192), (10304,160)]
theorem gap256 : least t256 6343 3737 10272 := by decide
#print axioms gap256

def t272 : Trials := [(13600,160), (13536,160), (13504,160), (13568,160), (13664,192), (13567,192), (13569,160), (13568,192), (13664,160), (13569,160), (13600,192), (13536,160), (13697,160), (13536,160), (13728,160), (13568,160), (13536,192), (13632,160), (13504,192), (13600,160), (13600,192)]
theorem gap272 : least t272 8813 4499 13504 := by decide
#print axioms gap272

def t528 : Trials := [(30912,160), (30496,160), (30464,192), (30400,160), (30816,192), (30721,160), (29920,160), (30432,160), (29888,160), (30784,160), (30817,160), (30944,160), (30112,160), (30528,192), (30976,160), (31073,192), (30400,160), (30976,160), (30368,192), (30400,192), (30817,160)]
theorem gap528 : least t528 33536 2655 31073 := by decide
#print axioms gap528


theorem endpoints :
    (∀ a ∈ t144, 9663 ≤ a.1) ∧ (∀ b ∈ t528, b.1 ≤ 31073) ∧
    (∃ a ∈ t144, a.1 = 9663) ∧ (∃ b ∈ t528, b.1 = 31073) := by decide

/-- Write two extra delays as x/d and y/d ns in common units.
Adding a larger delay at 528 than at 144 cannot give simultaneous
relative error below 7212 / 40736. The crossed inequalities concern
underprediction on the left and overprediction on the right. -/
theorem monotone (a b : Nat × Nat) (ha : a ∈ t144) (hb : b ∈ t528)
    (d x y : Nat) (_hd : 0 < d) (step : x ≤ y) :
    40736 * (4914*d + x) + 7212 * (a.1*d) ≤ 40736 * (a.1*d) ∨
    40736 * (b.1*d) + 7212 * (b.1*d) ≤ 40736 * (33536*d + y) := by
  have l := Nat.mul_le_mul_right d (endpoints.1 a ha)
  have h := Nat.mul_le_mul_right d (endpoints.2.1 b hb)
  omega

#print axioms endpoints
#print axioms monotone
end SplitGap

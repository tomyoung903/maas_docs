/-!
A diagnostic relaxation in integer nanoseconds, with rational corrections.
Any prediction in [low,high] is allowed separately for each input. The
nonnegative additive offset c/b and the relative tolerance a/b are shared.
This is a test of an explanation, never a prediction rule.
-/
namespace SmallGrid.Offset
set_option maxHeartbeats 1500000

structure Observation where
  low : Nat
  high : Nat
  early : Nat
  late : Nat

def holds (r : Observation) (a b c : Nat) :=
  b*r.early ≤ c + b*r.high + a*r.early ∧
  c + b*r.low ≤ b*r.late + a*r.late

instance (r : Observation) (a b c : Nat) : Decidable (holds r a b c) := by
  unfold holds
  infer_instance

def admits (xs : List Observation) (a b c : Nat) :=
  0 < b ∧ ∀ x ∈ xs, holds x a b c

theorem incompatible {xs : List Observation} {x y : Observation} (i : x ∈ xs)
    (j : y ∈ xs) {a b c : Nat} (h : admits xs a b c) :
    (x.early+y.low-(x.high+y.late))*b ≤ a*(x.early+y.late) := by
  obtain ⟨p,_⟩ := h.2 x i
  obtain ⟨_,q⟩ := h.2 y j
  rw [Nat.mul_comm _ b, Nat.mul_sub,Nat.mul_add,Nat.mul_add,Nat.mul_add]
  omega

structure Claim where
  data : List Observation
  num : Nat
  den : Nat
  offset : Nat
  left : Nat
  right : Nat

def countCheck (r : Observation) :=
  decide (r.low ≤ r.high ∧ 0 < r.early ∧ r.early ≤ r.late)

def supports (s : Claim) :=
  (s.data.all countCheck) && decide (s.data.length = 140 ∧ 0 < s.den ∧ s.num ≤ s.den) &&
  s.data.all (fun x => decide (holds x s.num s.den s.offset))

def conflict (s : Claim) :=
  if s.num = 0 then true else
    match s.data[s.left]?, s.data[s.right]? with
    | some x, some y =>
      decide (s.num = x.early+y.low-(x.high+y.late) ∧ s.den = x.early+y.late)
    | _,_ => false

def verified (s : Claim) := supports s && conflict s

def sharp (s : Claim) :=
  s.data.length = 140 ∧ admits s.data s.num s.den s.offset ∧
  ∀ a b c, admits s.data a b c → s.num * b ≤ a * s.den

theorem certified {s : Claim} (p : verified s = true) : sharp s := by
  simp only [verified,supports,Bool.and_eq_true,List.all_eq_true,decide_eq_true_eq] at p
  obtain ⟨⟨⟨_,count,positive,_⟩,h⟩,pair⟩ := p
  refine ⟨count,⟨positive,h⟩,?_⟩
  intro a b c g
  by_cases z : s.num = 0
  · simp [z]
  unfold conflict at pair
  rw [ite_eq_right z] at pair
  cases l : s.data[s.left]? with
  | none => simp [l] at pair
  | some x =>
    cases r : s.data[s.right]? with
    | none => simp [l,r] at pair
    | some y =>
      simp [l,r] at pair
      rw [pair.1,pair.2]
      exact incompatible (List.mem_of_getElem? l) (List.mem_of_getElem? r) g

#print axioms certified
end SmallGrid.Offset

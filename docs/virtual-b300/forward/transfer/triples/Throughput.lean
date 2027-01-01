import Saturation
/-! Necessary and sufficient window capacity in the packet-supply problem. -/
namespace Inversion.Loads

/-- The two-stage link can finish every prefix at nominal service slope,
with finite lag independent of prefix length. Positions are striped over
148 SMs. Require a four-cycle separation for issues on the same SM.
Require service by the time a position is assigned again. -/
def sustained (k : Nat) :=
  ∃ (a : Assignment k) (lag : Nat),
    (∀ i j, i < j → a.atTick i ≤ a.atTick j) ∧
    (∀ i j, i < j → a.owner i % 148 = a.owner j % 148 →
      a.atTick i + 4 ≤ a.atTick j) ∧
    (∀ i j, i < j → a.owner i = a.owner j →
      (transfer a.atTick (i+1)).back ≤ a.atTick j * den) ∧
    (∀ i, (transfer a.atTick (i+1)).back ≤ lag + (i+1)*H)

theorem threshold (k : Nat) : sustained k ↔ 3201 ≤ k := by
  constructor
  · rintro ⟨a,lag,_,_,_,cost⟩
    refine demand a lag ?_
    intro i
    have := (noFaster a.atTick i).1
    have b := cost i
    rw [Nat.succ_mul] at b
    omega
  · intro h
    refine ⟨wheel k h,L,fun _ _ e => (calendar e).1,?_,?_,fun i => Nat.le_of_eq (exactTime i).1⟩
    · intro i j e sm
      have := (calendar e).2.2 sm
      change tick i + 4 ≤ tick j
      omega
    · intro i j e same
      have := (calendar e).2.1 same
      exact Nat.le_trans (exactTime i).2 (Nat.mul_le_mul_right _ (by
        change tick i + 2 ≤ tick j
        omega))

/-- Give every SM the same sector budget and require whole packets. -/
theorem uniform (sectors : Nat) :
    sustained (148 * (sectors/16)) ↔ 352 ≤ sectors := by
  rw [threshold]
  omega

/-- Start at 21 positions on every SM and add one position to each
of the first u SMs. No other positions are shared. -/
theorem mix (u : Nat) :
    sustained (148*21 + u) ↔ 93 ≤ u := by
  rw [threshold]
  omega

theorem effect :
    ¬ sustained (148*(347/16)) ∧ sustained (148*(352/16)) ∧
    ¬ sustained (148*21+92) ∧ sustained (148*21+93) ∧
    148*347 = 93*352+55*336+140 := by
  rw [uniform, uniform, mix, mix]
  decide

/-- An explicit finite-duration bound for the nominal window. Each read
moves 512 bytes. The nominal clock is 2032/1000 cycles per ns.
Express 7.450492 TB/s in MB/s so all arithmetic is integral. -/
theorem bound (a : Assignment (148*(347/16))) (n T : Nat)
    (h : ∀ i, i < n → a.atTick i+434 ≤ T) :
    n*512*2032 ≤ T*7450492 := by
  have := occupancy a n T h
  omega

#print axioms threshold
#print axioms uniform
#print axioms mix
#print axioms effect
#print axioms bound
end Inversion.Loads

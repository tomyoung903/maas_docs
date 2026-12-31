import PriceLimit
/-!
Allow one arbitrary monotone homogeneous function of all 104 clocks plus
the anchor. Add any fixed nonnegative tolls on the listed events. The
same price for a given signal must apply to all four calls on one card.
There is no obligation to use the same prices on the other card.
-/
namespace PriceLedger
open DurationCover DurationOrder PriceData PriceLimit DurationTable ClockEvidence
set_option maxRecDepth 8192
set_option maxHeartbeats 18000000

def first : I := ⟨r16,by decide +kernel⟩
def next : I := ⟨r17,by decide +kernel⟩
def small : I := ⟨r89,by decide +kernel⟩
def large : I := ⟨r119,by decide +kernel⟩

def order (v : Measure I) :=
  54*v first + v small ≤ 56*v next + v large

def passes (k : Field) : Bool :=
  decide (54*count k first + count k small ≤ 56*count k next + count k large)

/-- All read misses, all sectors forwarded to HBM and all recorded
    HBM stalls, for all 24 rules. -/
def main (k : Field) := k.val%38 == 2 || k.val%38 == 23 || k.val%38 == 35

theorem volume :
    (allFields.filter passes).length = 756 ∧ (allFields.filter main).length = 72 ∧
    (allFields.filter main).all passes = true ∧ passes missCol = true := by
  decide +kernel

theorem readSizes :
    count missCol first = 92165 ∧ count missCol next = 0 ∧
    count missCol small = 0 ∧ count missCol large = 5640237 := by decide +kernel

def coords (i : I) : Vec Col := atCol i.val

theorem clockBounds :
    (∀ k, 27*coords first k ≤ 28*coords next k) ∧
    (∀ k, coords small k ≤ coords large k) := by
  have h : cols.all (fun k => decide (27*coords first k ≤ 28*coords next k) &&
        decide (coords small k ≤ coords large k)) = true := by decide +kernel
  have ok (k : Col) := List.all_eq_true.mp h k (List.mem_finRange k)
  simp only [Bool.and_eq_true,decide_eq_true_eq] at ok
  exact ⟨fun k => (ok k).1,fun k => (ok k).2⟩

/-- The nonnegative cone over the retained counters. Prices and the
    answer share a positive denominator, so the coefficients in the
    numerator are natural numbers. -/
inductive Bill : Measure I → Prop
  | flat (n : Nat) : Bill (fun _ => n)
  | toll (k : Field) (ok : passes k = true) (n : Nat) :
      Bill (fun i => n*count k i)
  | add {v w : Measure I} (a : Bill v) (b : Bill w) : Bill (fun i => v i + w i)

theorem cancelled {v} (b : Bill v) : order v := by
  induction b with
  | flat n => simp only [order];omega
  | toll k ok n =>
    simp only [passes,decide_eq_true_eq] at ok
    have := Nat.mul_le_mul_left n ok
    simp only [order]
    rw [Nat.mul_left_comm 54 n,Nat.mul_left_comm 56 n,← Nat.mul_add,← Nat.mul_add]
    exact this
  | add _ _ a b =>
    simp only [order,Nat.mul_add] at *
    omega

def combine (f : Law Col) (v : Measure I) (i : I) := f.get (coords i)+v i

theorem ordered (f : Law Col) {v} (bill : Bill v) : order (combine f v) := by
  have a := ratio f _ _ _ _ clockBounds.1
  have b := f.mono clockBounds.2
  have c := cancelled bill
  simp only [order,combine,Nat.mul_add] at *
  omega

def lowerBill (t : Target) (pad : Nat) :=
  54*(low t first-pad)+(low t small-pad)
def upperBill (t : Target) (pad : Nat) :=
  56*(high t next+pad)+(high t large+pad)

def meets (t : Target) (pad e d r : Nat) (prediction : Measure I) :=
  let fits := Fits (fun i => low t i-pad) (fun i => high t i+pad) e d r prediction
  fits first ∧ fits next ∧ fits small ∧ fits large

theorem threshold (t : Target) (pad e d r : Nat) (pos : 0 < r)
    (f : Law Col) {v : Measure I} (h : Bill v)
    (ok : meets t pad e d r (combine f v)) :
    allows e d (lowerBill t pad) (upperBill t pad) := by
  apply (gap _ _ _ _).mp
  apply Nat.le_of_mul_le_mul_left _ pos
  obtain ⟨a,b,c,z⟩ := ok
  calc
    _ = 54*(r*((d-e)*(low t first-pad)))+r*((d-e)*(low t small-pad)) := by
      unfold lowerBill
      rw [Nat.mul_add (d-e),Nat.mul_add r]
      congr 1 <;> ac_rfl
    _ ≤ 54*combine f v first+combine f v small :=
      Nat.add_le_add (Nat.mul_le_mul_left _ a.1) c.1
    _ ≤ 56*combine f v next+combine f v large := ordered f h
    _ ≤ 56*(r*((d+e)*(high t next+pad)))+r*((d+e)*(high t large+pad)) :=
      Nat.add_le_add (Nat.mul_le_mul_left _ b.2) z.2
    _ = _ := by
      unfold upperBill
      symm
      rw [Nat.mul_add (d+e),Nat.mul_add r]
      congr 1 <;> ac_rfl

theorem costs :
    lowerBill .a 0 = 1916810 ∧ upperBill .a 0 = 1791616 ∧
    lowerBill .b 0 = 1898369 ∧ upperBill .b 0 = 1776857 ∧
    lowerBill .both 0 = 1917323 ∧ upperBill .both 0 = 1776857 := by decide +kernel

theorem stillFails (t : Target) (test : t = .a ∨ t = .b ∨ t = .both)
    (r : Nat) (pos : 0 < r) (f : Law Col) (v : Measure I) (h : Bill v) :
    ¬ meets t 100 3 100 r (combine f v) := by
  intro fit
  have nd : 103*upperBill t 100 < 97*lowerBill t 100 := by
    rcases test with rfl|rfl|rfl <;> decide +kernel
  exact Nat.not_le_of_lt nd ((gap _ _ _ _).mpr (threshold _ _ _ _ _ pos f h fit))

theorem anyPrice (t : Target) (test : t = .a ∨ t = .b ∨ t = .both)
    (r : Nat) (pos : 0 < r) (f : Law Col) (price : Nat) :
    ¬ meets t 100 3 100 r (combine f (fun i => price*count missCol i)) :=
  stillFails t test r pos f _ (.toll missCol volume.2.2.2 price)

#print axioms volume
#print axioms readSizes
#print axioms clockBounds
#print axioms ordered
#print axioms threshold
#print axioms costs
#print axioms stillFails
#print axioms anyPrice
end PriceLedger

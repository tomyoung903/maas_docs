import Scalar
/-!
  A carry-out models the high word of the extended sum. The low
  result alone is insufficient when the subtrahend is zero.
-/
namespace Flight.Subtract
def step (a b : Nat) := sum3 a (word-1-b) 0 1 0
def wrap (a b : Nat) := sum3 a (low (word-b)) 0 0 0
def flag (a b : Nat) : Nat := if b ≤ a then 1 else 0

theorem correct (a b : Nat) (p : a < word) (q : b < word) :
    step a b = [some (low (word+a-b)),some (flag a b),some 0] := by
  simp only [step,sum3,low,high,word,flag] at *
  split <;> simp <;> omega

theorem differs (a b : Nat) (p : a < word) (q : b < word) :
    wrap a b ≠ step a b ↔ b = 0 := by
  by_cases hb : b = 0
  · subst b
    rw [correct _ _ p q]
    simp [wrap,sum3,flag,low,high,word] at *
    omega
  · have l : low (word-b) = word-b := Nat.mod_eq_of_lt (by omega)
    simp only [wrap,l,step,sum3]
    simp [hb,show a+(word-b) = a+(word-1-b)+1 by omega]

def remaining (a b : Nat) :=
  let lo := low (a+(word-1-b)+1)
  let hi := low (word-1+flag a b)
  bothWords lo hi

theorem exact (a b : Nat) (p : a < word) (q : b ≤ a) :
    remaining a b = a-b := by
  unfold word at p
  simp [remaining,low,bothWords,flag,q,word]
  omega

theorem borrow (a b : Nat) (q : b < word) (r : a < b) :
    remaining a b = word*word+a-b := by
  simp [remaining,low,bothWords,flag,show ¬ b ≤ a by omega,word] at *
  omega

/-- The first block starts at b = 0. If its carry is dropped, the high
    word of the remaining extent becomes all ones. A signed bound then
    rejects every nonnegative row, even when all four are in range. -/
theorem first (extent row : Nat) (p : extent < word) (q : row < 4) (h : 4 ≤ extent) :
    wrap extent 0 = [some extent,some 0,some 0] ∧
    step extent 0 = [some extent,some 1,some 0] ∧
    row < remaining extent 0 ∧
    cmpCore 4 0 (word-1) 0 1 (some 1) = some 0 ∧
    cmpCore 4 0 0 0 1 (some 1) = some 1 := by
  rw [correct extent 0 p (by decide),exact extent 0 p (by omega)]
  have a : cmpCore 4 0 (word-1) 0 1 (some 1) = some 0 := by decide
  have b : cmpCore 4 0 0 0 1 (some 1) = some 1 := by decide
  rw [a,b]
  unfold word at p
  simp [wrap,sum3,low,high,word,flag]
  omega

#print axioms correct
#print axioms differs
#print axioms exact
#print axioms borrow
#print axioms first
end Flight.Subtract

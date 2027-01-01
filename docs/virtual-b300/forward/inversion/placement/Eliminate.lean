import Necessary
/-!
Eliminate an unneeded store deadline using positive combinations
of retained deadlines. All operations are integer operations.
-/
namespace Inversion.Placement.Reduction
open Pulse
set_option maxRecDepth 1500
set_option maxHeartbeats 3000000

/-- One can choose internally the capacity maximizing A - B. Keeping
the two natural totals avoids using truncated subtraction. -/
def stronger (A B : Payoff) (s : Nat) :=
  decide (A s false + B s true ≤ A s true + B s false)

def atBest (A B : Payoff) (m : Nat) :=
  (total (fun s => A s (stronger A B s)) m,
   total (fun s => B s (stronger A B s)) m)

theorem localCompare (A B : Payoff) (s : Nat) (v : Bool) :
    A s v + B s (stronger A B s) ≤ A s (stronger A B s) + B s v := by
  unfold stronger
  by_cases h : A s false + B s true ≤ A s true + B s false
  · rw [decide_eq_true h];cases v <;> omega
  · rw [decide_eq_false h];cases v <;> omega

theorem independent (A B : Payoff) (f : Choice) (m : Nat) :
    total (fun s => A s (f s)) m + (atBest A B m).2 ≤
    (atBest A B m).1 + total (fun s => B s (f s)) m := by
  unfold atBest
  induction m with
  | zero => simp [total]
  | succ m ih =>
    have e := localCompare A B m (f m)
    simp only [total] at *
    omega

structure Deal where
  k : Nat
  links : Test

def chargeDiff (n : Nat) (x : Samples) (t : Nat) (h : Deal) :=
  atBest (row n x false [(t,h.k)]) (row n x false h.links) 148

def amount (W : Stream) (t : Nat) := tail t W

theorem obj (g : Group) (test : Test) : objective g false test = weighted (amount g.outs) test := by
  have h : observed g false = amount g.outs := by funext t; rfl
  unfold objective
  rw [h]

theorem across {x : Samples} {d : Nat} (rel : represents x d) (sz : short x)
    (n : Nat) (f : Choice) (t : Nat) (h : Deal) :
    let W := (completeGrid n d f).outs
    let c := chargeDiff n x t h
    tail t W*h.k + c.2 ≤ c.1 + weighted (amount W) h.links := by
  have proof := independent (row n x false [(t,h.k)]) (row n x false h.links) f 148
  rw [←sumRows rel sz,←sumRows rel sz] at proof
  rw [obj,obj,weighted,weighted,Nat.add_zero] at proof
  exact proof

def present (K : List Nat) (a : Test) :=
  a.all (fun e => decide (e.1 < 3408) && K.contains e.1)

def keepOnly (K : List Nat) (t : Nat) := t ∈ K

theorem unitCap {t r T : Nat} (low : 3408 ≤ T) (ht : t < 3408) :
    withinTime T t r ↔ r ≤ possible T t := by
  unfold withinTime possible
  rw [Nat.le_div_iff_mul_le (by decide : 0 < H)]
  unfold den H L
  omega

theorem fromKept {W : Stream} {K : List Nat} {T : Nat} (all : pass W (keepOnly K) T)
    (low : 3408 ≤ T) {ys : Test} (ok : present K ys = true) :
    weighted (amount W) ys ≤ weighted (possible T) ys := by
  induction ys with
  | nil => simp [weighted]
  | cons e more ih =>
    obtain ⟨t,b⟩ := e
    simp only [present,List.all_cons,Bool.and_eq_true,decide_eq_true_eq,List.contains_iff_mem] at ok
    have h := (unitCap low ok.1.1).mp (all t ok.1.1 ok.1.2)
    rw [weighted,weighted]
    exact Nat.add_le_add (Nat.mul_le_mul_right b h) (ih ok.2)

def eliminates (c : Nat × Nat) (e : Deal) (T last : Nat) :=
  decide (c.1 + weighted (possible T) e.links < (possible T last + 1)*e.k + c.2)

def legalDeal (K : List Nat) (e : Deal) := decide (0 < e.k) && present K e.links

theorem removeRow {x : Samples} {d : Nat} (rel : represents x d) (sz : short x)
    {n : Nat} {f : Choice} {t last T : Nat} {e : Deal} {K : List Nat}
    (given : pass (completeGrid n d f).outs (keepOnly K) T)
    (low : 3408 ≤ T)
    (good : legalDeal K e = true)
    (cert : eliminates (chargeDiff n x t e) e T last = true) :
    tail t (completeGrid n d f).outs ≤ possible T last := by
  simp only [legalDeal,Bool.and_eq_true,decide_eq_true_eq] at good
  have a := fromKept given low good.2
  have b := across rel sz n f t e
  have c := of_decide_eq_true cert
  apply Classical.byContradiction;intro fail
  have h := Nat.mul_le_mul_right e.k (Nat.lt_of_not_ge fail)
  have h' := Nat.add_le_add_right h (chargeDiff n x t e).2
  have e1 := Nat.le_trans h' b
  exact Nat.not_le_of_lt c (Nat.le_trans e1 (Nat.add_le_add_left a _))

def lowCheck (n : Nat) (x : Samples) (K : List Nat) (a : Test) (lo : Nat) :=
  present K a && decide (3408 < lo) &&
  decide (weighted (possible (lo-1)) a < charge n x false a .free (0,0) false)

theorem lowerBudget {x : Samples} {d : Nat} (rel : represents x d) (sz : short x)
    {n lo T : Nat} {f : Choice} {a : Test} {K : List Nat}
    (given : pass (completeGrid n d f).outs (keepOnly K) T)
    (cert : lowCheck n x K a lo = true) : lo ≤ T := by
  simp only [lowCheck,Bool.and_eq_true,decide_eq_true_eq] at cert
  apply Classical.byContradiction;intro fail
  have weak : pass (completeGrid n d f).outs (keepOnly K) (lo-1) := by
    intro t ht m
    exact Nat.le_trans (given t ht m) (Nat.mul_le_mul_right den (show T ≤ lo-1 by omega))
  have capped := fromKept weak (by omega) cert.1.1
  have seen := (control rel sz (show belongs .free f from trivial) n false a (0,0)).1
  rw [obj,show fee .free (0,0) = 0 by rfl,Nat.add_zero] at seen
  exact Nat.not_le_of_lt cert.2 (Nat.le_trans seen capped)

#print axioms removeRow
#print axioms lowerBudget
end Inversion.Placement.Reduction

import OrderTiming
/-!
Exact counterexample on a subset of the 148 SMs. At tick zero each active
SM issues one read of sector 0. The last SM also issues a one-tick ALU
instruction on port 1. After that each of its two warps needs one tick on
the same local memory pipe, then exits. The lane-0 read's warp A may
exit one tick after its local issue. The other warp B has a two-tick gap.
An exit takes one tick. No further global traffic or CTA barriers.
-/
namespace SameSector
open OrderTransfer ReadRank

/-- After one access the most recent sector has price exactly one. -/
theorem consecutive (k c : Nat) (o : Oracle) (w : Well o) :
    hit (render c (promote o k)) k = true ↔ 1 ≤ c := by
  rw [answers (well_promote w k)]
  simp [price,promote,rank,StackLaw.touch]

def reads (n : Nat) := List.replicate n (Access.read 0)

theorem noHit (o : Oracle) (x : Bank) (n : Nat) :
    (packet board o 0 0 x (reads (n+1))).2 = x.tail + (n+1) * board.cost := by
  have miss (a : Oracle) : hit (render 0 a) 0 = false := by simp [hit,render]
  induction n generalizing o x with
  | zero => simp [reads,packet,touch,miss,reserve]
  | succ n ih =>
    have e := ih (promote o 0) (fill board 0 0 x)
    rw [show reads (n+1+1) = .read 0 :: reads (n+1) by simp [reads,List.replicate_succ]]
    simp only [packet,touch,miss,update]
    change max (reserve board 0 x) (packet board (promote o 0) 0 0 (fill board 0 0 x)
        (reads (n+1))).2 = _
    rw [e]
    simp [fill,reserve,Nat.succ_mul]
    omega

theorem allHit (o : Oracle) (w : Well o) (x : Bank) (n c : Nat) (room : 1 ≤ c) :
    (packet board (promote o 0) c 0 x (reads (n+1))).2 = x.stamp 0 := by
  induction n generalizing o with
  | zero => simp [reads,packet,touch,(consecutive 0 c o w).mpr room]
  | succ n ih =>
    rw [show reads (n+1+1) = .read 0 :: reads (n+1) by simp [reads,List.replicate_succ]]
    simp only [packet,touch,(consecutive 0 c o w).mpr room,ite_true,update,
      ih _ (well_promote w 0),Nat.max_self]

/-- All n reads issue at the same tick. 'packet' here folds n separate
    one-sector operations in issue order. Their maximum reply tick is
    also the final read's reply, since either they are successive misses
    or every read waits for the first fill. -/
def reply (n c : Nat) := ceilTick board (packet board initial c 0 empty (reads n)).2
theorem missTime (n : Nat) : reply (n+1) 0 = ceilTick board ((n+1) * board.cost) := by
  simp [reply,noHit,empty]
theorem hitTime (n c : Nat) (room : 1 ≤ c) : reply (n+2) c = 1 := by
  have miss : hit (render c initial) 0 = false := by simp [hit,render,initial,threshold]
  unfold reply
  rw [show reads (n+2) = .read 0 :: reads (n+1) by simp [reads,List.replicate_succ]]
  simp only [packet,touch,miss,update,allHit initial start _ n c room]
  rfl

def cap := 1036288
theorem boundary :
    reply 117 0 = 1 ∧ reply 118 0 = 2 ∧ reply 118 cap = 1 ∧
    117 * board.cost < board.den ∧ board.den < 118 * board.cost := by
  refine ⟨?_,?_,hitTime 116 _ (by decide),?_⟩
  · exact (missTime 116).trans (by decide +kernel)
  · exact (missTime 117).trans (by decide +kernel)
  · decide +kernel

/-- A and B are actual issue ticks of the last SM's local operations.
    The prefix is fixed. Both must wait until tick 1. Only A also waits
    for the read. They may never issue on the same tick. -/
def legal (ready A B : Nat) := 1 ≤ A ∧ ready ≤ A ∧ 1 ≤ B ∧ A ≠ B
def finish (A B : Nat) := max (A + 2) (B + 3)
def oldest (ready : Nat) : Nat × Nat :=
  if ready ≤ 1 then (1,2) else (ready,1)
def lengthAt (n c : Nat) :=
  let u := oldest (reply n c)
  finish u.1 u.2

theorem policyLegal (r : Nat) :
    legal r (oldest r).1 (oldest r).2 := by
  unfold oldest
  split <;> simp [legal] <;> omega

theorem anomaly : lengthAt 118 cap = 5 ∧ lengthAt 118 0 = 4 := by
  simp [lengthAt,boundary.2.1,boundary.2.2.1,oldest,finish]

theorem minimal_load (n : Nat) (few : n < 118) (active : 0 < n) :
    lengthAt n cap = lengthAt n 0 := by
  cases n with
  | zero => omega
  | succ n =>
    have q : reply (n+1) 0 ≤ 1 := by
      rw [missTime]
      have h := Nat.mul_le_mul_right board.cost (show n+1 ≤ 117 by omega)
      exact Nat.le_trans (ceil_mono board h) (by decide +kernel)
    have r : reply (n+1) cap ≤ 1 := by
      cases n with
      | zero => decide +kernel
      | succ m => exact Nat.le_of_eq (hitTime m _ (by decide))
    simp [lengthAt,oldest,r,q]

theorem fastest : legal (reply 118 cap) 2 1 ∧ finish 2 1 = 4 ∧
    (∀ a b, legal (reply 118 cap) a b → 4 ≤ finish a b) ∧
    finish 2 1 < lengthAt 118 cap := by
  rw [anomaly.1,boundary.2.2.1]
  refine ⟨by simp [legal],by decide +kernel,?_,by decide +kernel⟩
  intro a b h
  have hb := h.2.2.1
  unfold finish
  omega

#print axioms boundary
#print axioms anomaly
#print axioms fastest
#print axioms minimal_load
end SameSector

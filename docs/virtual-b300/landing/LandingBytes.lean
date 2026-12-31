import LandingFirst
namespace ReturnDelay.UnitSlot
open Routed Routed.Port

private def padded (b : ByteArray) (i n : Nat) : ByteArray :=
  Id.run (forIn (List.range' i n) b fun _ a => pure (ForInStep.yield (a.push 0)))

private theorem pad_zero (b : ByteArray) (i : Nat) : padded b i 0 = b := by
  simp [padded]

private theorem pad_next (b : ByteArray) (i n : Nat) :
    padded b i (n+1) = padded (b.push 0) (i+1) n := by
  unfold padded
  rw [List.range'_succ, List.forIn_cons]
  rfl

private theorem pad_size (b : ByteArray) (i n : Nat) :
    (padded b i n).size = b.size+n := by
  induction n generalizing b i with
  | zero => simp [pad_zero]
  | succ n ih => rw [pad_next,ih,ByteArray.size_push]; omega

private theorem absent (b : ByteArray) (j : Nat) (h : ¬j<b.size) : b[j]! = 0 := by
  rw [getElem!_neg b j h]
  rfl

private theorem unchanged_bytes (b : ByteArray) (i n j : Nat) :
    (padded b i n)[j]! = b[j]! := by
  induction n generalizing b i with
  | zero => rw [pad_zero]
  | succ n ih =>
    rw [pad_next,ih,ByteArray.getElem!_push]
    split
    · next h => subst j; exact (absent b _ (by omega)).symm
    · rfl

private theorem one (b : ByteArray) (t : Nat) (m : UInt8) :
    let a := padded b b.size (t+1-b.size)
    reserve b t 1 m = a.set! t (a[t]! ||| m) := by
  unfold reserve
  simp only [Std.Legacy.Range.forIn_eq_forIn_range']
  simp [Std.Legacy.Range.size,List.range'_succ,padded]

theorem written (b : ByteArray) (t j : Nat) (m : UInt8) :
    (reserve b t 1 m)[j]! = if t=j then b[t]! ||| m else b[j]! := by
  rw [one,ByteArray.getElem!_set!]
  · rw [unchanged_bytes,unchanged_bytes]
  · rw [pad_size]; omega

theorem access (b : ByteArray) (m : UInt8) (x : Nat) :
    available b 1 m x ↔ b[x]! &&& m = 0 := by
  constructor
  · intro yes
    by_cases h : x < b.size
    · exact yes x h (Nat.le_refl _) (by omega)
    · rw [absent b x h]; simp
  · intro eq j _ lo hi
    have h : x=j := by omega
    subst j
    exact eq

theorem occupied (x m : UInt8) : (x ||| m) &&& m = m := by
  apply UInt8.toNat_inj.mp
  rw [UInt8.toNat_and,UInt8.toNat_or]
  apply Nat.eq_of_testBit_eq
  intro j
  rw [Nat.testBit_and,Nat.testBit_or]
  cases x.toNat.testBit j <;> cases m.toNat.testBit j <;> decide

theorem after (b : ByteArray) (m : UInt8) (h : m ≠ 0) (t : Nat) :
    available (reserve b t 1 m) 1 m = remove (available b 1 m) t := by
  funext x
  apply propext
  simp only [remove,access,written]
  by_cases eq : t=x
  · subst x
    simp [occupied,h]
  · simp [eq,Ne.symm eq]
/-- End tick of the last reservation, using the same two primitives as
    the split policy. Each due time is a whole tick, already rounded. -/
def untilFree (b : ByteArray) (m : UInt8) (issue : Nat) : List Nat → Nat
  | [] => 0
  | x :: xs =>
    let t := earliest b issue x 1 m
    max (t+1) (untilFree (reserve b t 1 m) m issue xs)

theorem unit_optimal (b : ByteArray) (m : UInt8) (nz : m ≠ 0)
    (issue d : Nat) (jobs : List Nat) :
    untilFree b m issue jobs ≤ d ↔
      Can (available b 1 m) d (jobs.map (max (issue+1))) := by
  induction jobs generalizing b with
  | nil => simp [untilFree,Can]
  | cons x xs ih =>
    have h := landing_one b m issue x d (xs.map (max (issue+1)))
    dsimp only at h
    simp only [untilFree,List.map_cons,h,Nat.max_le,ih,after _ m nz,Nat.succ_le_iff]

theorem split_no_later (b : ByteArray) (m : UInt8) (nz : m ≠ 0)
    (issue last : Nat) (jobs : List Nat) (ready : ∀ x ∈ jobs, x ≤ last) :
    untilFree b m issue jobs ≤ earliest b issue last jobs.length m + jobs.length :=
  (unit_optimal b m nz issue _ jobs).2 (landing_upper b m issue last jobs ready)

/-- Extend the local inequality through an independent LSU completion time. -/
theorem completes (b : ByteArray) (m : UInt8) (nz : m ≠ 0)
    (issue last close : Nat) (jobs : List Nat) (ready : ∀ x ∈ jobs, x ≤ last) :
    max close (untilFree b m issue jobs) ≤
      max close (earliest b issue last jobs.length m + jobs.length) :=
  Nat.max_le.mpr ⟨Nat.le_max_left _ _,
    Nat.le_trans (split_no_later b m nz issue last jobs ready) (Nat.le_max_right _ _)⟩

end ReturnDelay.UnitSlot
#print axioms ReturnDelay.UnitSlot.unit_optimal
#print axioms ReturnDelay.UnitSlot.split_no_later
#print axioms ReturnDelay.UnitSlot.completes
#print axioms ReturnDelay.UnitSlot.written
#print axioms ReturnDelay.UnitSlot.after

import ReturnPath
import Conserve
/-!
Conservation and response floors for arbitrary finite traces. These facts
use the actual transition. No per-operator estimate, fairness postulate,
or assumption about the tie-breaker is needed for these bounds.
-/
namespace Fabric.ReturnPath

abbrev runFrom (p : Setup) (lag : Nat) (s : State) (xs : List Choice) : State :=
  xs.foldl (fun v e => progress p v e lag) s

def opAt (p : Setup) (s : State) (e : Choice) :=
  let w := s.groups[e.sm]!.warps[e.warp]!
  p.paths[w.path]![w.pc]!

set_option maxHeartbeats 1600000
set_option maxRecDepth 8000

theorem account (p : Setup) (s : State) (e : Choice) (lag : Nat) :
    let t := progress p s e lag
    t.externalBytes = (commit p s e).externalBytes ∧ t.link = (commit p s e).link ∧
    (commit p s e).drain ≤ t.drain := by
  simp only [progress, Id.run, pure]
  split
  · exact ⟨rfl,rfl,Nat.le_refl _⟩
  · split <;> exact ⟨rfl,rfl,Nat.le_max_left _ _⟩

theorem holds (p : Setup) (s : State) (e : Choice) (lag : Nat)
    (read : returns (opAt p s e) = true) :
    e.tick + (opAt p s e).work + lag ≤ (progress p s e lag).drain := by
  have eq : localEnd p s e = e.tick+(opAt p s e).work := rfl
  by_cases zeroL : lag = 0
  · rw [zeroL,Nat.add_zero,zero,drain_update,eq]
    split <;> omega
  · have neq := beq_eq_false_iff_ne.mpr zeroL
    simp only [opAt] at read ⊢
    simp only [progress, Id.run, pure, neq, read, Bool.not_true, Bool.or_self,
      Bool.false_eq_true, ite_false, apply_ite (f := State.drain), ite_self]
    split <;> omega

theorem advances (p : Setup) (s : State) (e : Choice) (lag : Nat) :
    s.drain ≤ (progress p s e lag).drain := by
  have h := (account p s e lag).2.2
  rw [drain_update] at h
  omega

theorem drain_grows (p : Setup) (s : State) (lag : Nat) (xs : List Choice) :
    s.drain ≤ (runFrom p lag s xs).drain := by
  induction xs generalizing s with
  | nil => exact Nat.le_refl _
  | cons e tail ih => exact Nat.le_trans (advances p s e lag) (ih _)

/-- Any read with positive local work (e.g. at least one sector)
    supplies a cutoff, independently of all later issue decisions. -/
theorem long_tail (p : Setup) (s : State) (e : Choice) (lag : Nat) (xs : List Choice)
    (read : returns (opAt p s e) = true) (work : 0 < (opAt p s e).work) :
    lag + 1 ≤ (runFrom p lag s (e::xs)).drain := by
  apply Nat.le_trans _ (drain_grows p (progress p s e lag) lag xs)
  have h := holds p s e lag read
  omega

theorem conserved (p : Setup) (s : State) (lag : Nat) (xs : List Choice)
    (on : p.streaming = true) (rate : 0 < p.chip.rate) (ok : served p.chip s) :
    served p.chip (runFrom p lag s xs) := by
  induction xs generalizing s with
  | nil => exact ok
  | cons e tail ih =>
    apply ih (progress p s e lag)
    obtain ⟨bytes,link,drain⟩ := account p s e lag
    have h := conserves p s e on rate ok
    unfold served
    rw [bytes,link]
    exact ⟨h.1,Nat.le_trans h.2 (Nat.mul_le_mul_right _ drain)⟩

/-- The link owes at least the bytes added by later grants. -/
theorem added (p : Setup) (s : State) (lag : Nat) (xs : List Choice)
    (on : p.streaming = true) :
    let z := runFrom p lag s xs
    s.externalBytes ≤ z.externalBytes ∧
    s.link + z.externalBytes * p.chip.khz ≤ z.link + s.externalBytes * p.chip.khz := by
  induction xs generalizing s with
  | nil => exact ⟨Nat.le_refl _,Nat.le_refl _⟩
  | cons e tail ih =>
    have prev := ih (progress p s e lag)
    obtain ⟨bytes,link,_⟩ := account p s e lag
    rw [byte_update] at bytes
    rw [link_update,on] at link
    have one :
        s.link + demand p s e * p.chip.khz ≤ (progress p s e lag).link := by
      rw [link]
      by_cases h : 0 < demand p s e
      · simp only [decide_eq_true h,Bool.and_self,ite_true,reserve]
        omega
      · simp [Nat.eq_zero_of_not_pos h]
    let z := runFrom p lag (progress p s e lag) tail
    change s.externalBytes ≤ z.externalBytes ∧
      s.link + z.externalBytes*p.chip.khz ≤ z.link + s.externalBytes*p.chip.khz
    have le := prev.1
    have debt := prev.2
    rw [bytes] at le debt
    rw [Nat.add_mul] at debt
    change s.externalBytes + demand p s e ≤ z.externalBytes at le
    change (progress p s e lag).link + z.externalBytes*p.chip.khz ≤
      z.link + (s.externalBytes*p.chip.khz + demand p s e*p.chip.khz) at debt
    omega

/-- Earliest possible completion of a positive suffix of a known size,
    from the instant any later store could first alter link service. -/
theorem suffix_floor (p : Setup) (s : State) (lag : Nat) (xs : List Choice)
    (on : p.streaming = true) (rate : 0 < p.chip.rate) (ok : served p.chip s)
    (tick : Nat) (later : ∀ e ∈ xs, tick ≤ e.tick)
    (size : Nat) (positive : size > 0)
    (amount : s.externalBytes + size ≤ (runFrom p lag s xs).externalBytes) :
    ceilD (reserve p.chip s.link tick size) p.chip.rate ≤ (runFrom p lag s xs).drain := by
  apply (enough rate _ _).mpr
  apply Nat.le_trans _ (conserved p s lag xs on rate ok).2
  clear ok
  induction xs generalizing s with
  | nil => simp [runFrom] at amount; omega
  | cons e tail ih =>
    have time := later e (by simp)
    let u := progress p s e lag
    let z := runFrom p lag u tail
    change s.externalBytes + size ≤ z.externalBytes at amount
    change reserve p.chip s.link tick size ≤ z.link
    obtain ⟨bytes,link,_⟩ := account p s e lag
    rw [byte_update] at bytes
    rw [link_update,on] at link
    change u.externalBytes = s.externalBytes + demand p s e at bytes
    by_cases h : 0 < demand p s e
    · have le := (added p u lag tail on).2
      change u.link + z.externalBytes*p.chip.khz ≤ z.link + u.externalBytes*p.chip.khz at le
      have amt := Nat.mul_le_mul_right p.chip.khz amount
      have t := Nat.mul_le_mul_right p.chip.rate time
      simp only [decide_eq_true h,Bool.and_self,ite_true,reserve] at link
      rw [bytes,Nat.add_mul] at le
      rw [Nat.add_mul] at amt
      change u.link = _ at link
      unfold reserve
      omega
    · have eq := Nat.eq_zero_of_not_pos h
      simp only [eq,Nat.add_zero] at bytes
      simp [eq] at link
      change u.link = _ at link
      rw [← link]
      apply ih u (fun a ha => later a (List.mem_cons_of_mem _ ha))
      rw [bytes]
      exact amount

#print axioms long_tail
#print axioms suffix_floor
end Fabric.ReturnPath

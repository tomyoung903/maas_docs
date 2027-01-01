import InversionControls

/-! The service queue can affect either the first consumer or the time at which
a later load may take the same position. Require settlement by both. -/
open Pulse InversionInput IndependentTime
namespace Inversion
set_option maxRecDepth 65536
set_option maxHeartbeats 12000000

theorem safeLater {a b c : Nat} (s : Queues) (xs : Line)
    (h : b ≤ c) (q : safe a b s xs) : safe a c s xs := by
  induction xs generalizing s with
  | nil => trivial
  | cons x xs ih =>
    exact ⟨fun e => Nat.le_trans (q.1 e) h,
           fun e => Nat.le_trans (q.2.1 e) h,ih _ q.2.2⟩

theorem deadlinesLater {d e : Nat} (p : Agenda) (s : Queues) (t k : Nat)
    (h : d ≤ e) (q : deadlines p d s t k) : deadlines p e s t k := by
  induction k generalizing t s with
  | zero => trivial
  | succ k ih =>
    exact ⟨safeLater s (p t) (Nat.mul_le_mul_right _ (Nat.add_le_add_left h t)) q.1,
           ih _ _ q.2⟩

theorem relax {R W : Stream} {allow : Bool} {d e t edge total : Nat}
    (h : d ≤ e) (q : result R W allow d t edge total) :
    result R W allow e t edge total := by
  refine ⟨q.1,q.2.1,q.2.2.1,?_⟩
  intro p hp
  obtain ⟨v,w⟩ := q.2.2.2 p hp
  exact ⟨deadlinesLater _ _ _ _ h v,w⟩

def both (n k d c : Nat) (allowed : Bool) (span total : Nat) :=
  fullRun n (clock k d c 16) (clock k d c 15) allowed (min d c) span total

theorem sufficient {n k d c : Nat} {allow : Bool} {t z : Nat}
    (h : d ≤ c) (x : grid n k d c allow t z) : both n k d c allow t z := by
  unfold both
  rw [Nat.min_eq_left h]
  exact x

theorem shortSlot (n : Nat) (h : fits n) :
    both n 21 434 294 false 3600 (if n=2367 then 3781 else 3784) := by
  rcases h with e|e <;> subst n <;> unfold both
  · rw [PulseC21D434R294B16.checked,PulseC21D434R294B15.checked]
    exact ⟨Or.inl rfl,rfl,rfl,relax (by decide : 1 ≤ min 434 294)
      BoundsC21D434R294B2367.exactBand⟩
  · rw [PulseC21D434R294B16.checked,PulseC21D434R294B15.checked]
    exact ⟨Or.inr rfl,rfl,rfl,relax (by decide : 1 ≤ min 434 294)
      BoundsC21D434R294B2368.exactBand⟩

/-- Among all legal event orders within each clock tick, changing only
admission saves at least 272 ticks. Changing only result availability
costs at least 41 ticks. The sign flips with 64 available positions. -/
theorem twoDeadlines (n : Nat) (h : fits n) :
    ∃ a b c d u v,
      both n 21 294 294 false 3290 a ∧ both n 21 294 434 true 3600 b ∧
      both n 21 434 294 false 3600 c ∧ both n 21 434 434 true 3290 d ∧
      both n 64 294 294 false 3600 u ∧ both n 64 434 434 false 3600 v ∧
      c ≥ a+41 ∧ b+272 ≤ a ∧ d=b+115 ∧ d+157 ≤ a ∧ a ≤ d+158 ∧ v=u+71 := by
  rcases h with e|e <;> subst n
  · exact ⟨_,_,3781,_,_,_,sufficient (by decide) shortHot,
       sufficient (by decide) latePosition2367,shortSlot 2367 (Or.inl rfl),
       sufficient (by decide) shortSlow,sufficient (by decide) freeHot2367,
       sufficient (by decide) freeSlow2367,by decide,by decide,by decide,
       by decide,by decide,by decide⟩
  · exact ⟨_,_,3784,_,_,_,sufficient (by decide) fullHot,
       sufficient (by decide) latePosition2368,shortSlot 2368 (Or.inr rfl),
       sufficient (by decide) fullSlow,sufficient (by decide) freeHot2368,
       sufficient (by decide) freeSlow2368,by decide,by decide,by decide,
       by decide,by decide,by decide⟩

#print axioms relax
#print axioms shortSlot
#print axioms twoDeadlines
end Inversion

import InversionLocal
import InversionGrid
import FixedOrder
import ColumnsB2367D294
import ColumnsB2367D434
import ColumnsB2368D294
import ColumnsB2368D434
/-! Here the pulse columns come from dispatch and all grants of the 151-step
program. The service bounds hold in every tie order and every allowed route. -/
open InversionInput
namespace Inversion
set_option maxRecDepth 65536
set_option maxHeartbeats 12000000
theorem shortHot : grid 2367 21 294 294 false 3290 3740 := by
  apply (baseline ..).mpr
  unfold sameTime
  rw [LocalD294B16.checked,LocalD294B15.checked]
  exact ⟨Or.inl rfl,rfl,rfl,ColumnsB2367D294.expected⟩

theorem shortSlow : grid 2367 21 434 434 true 3290 3582 := by
  apply (baseline ..).mpr
  unfold sameTime
  rw [LocalD434B16.checked,LocalD434B15.checked]
  exact ⟨Or.inl rfl,rfl,rfl,ColumnsB2367D434.expected⟩

theorem fullHot : grid 2368 21 294 294 false 3290 3742 := by
  apply (baseline ..).mpr
  unfold sameTime
  rw [LocalD294B16.checked,LocalD294B15.checked]
  exact ⟨Or.inr rfl,rfl,rfl,ColumnsB2368D294.expected⟩

theorem fullSlow : grid 2368 21 434 434 true 3290 3585 := by
  apply (baseline ..).mpr
  unfold sameTime
  rw [LocalD434B16.checked,LocalD434B15.checked]
  exact ⟨Or.inr rfl,rfl,rfl,ColumnsB2368D434.expected⟩

/-- Keep all reads on the L2-only route, changing just the time that a load
withholds a slot and a result. The smaller floor makes the model slower.
The same two slow-floor grid times persist if arbitrary reads also visit HBM. -/
theorem reversal (n : Nat) (h : fits n) :
    ∃ x y, grid n 21 294 294 false 3290 x ∧ grid n 21 434 434 false 3290 y ∧
      grid n 21 434 434 true 3290 y ∧ y+157 ≤ x ∧ x ≤ y+158 := by
  rcases h with z|z <;> subst n
  · exact ⟨_,_,shortHot,restrict shortSlow,shortSlow,by decide,by decide⟩
  · exact ⟨_,_,fullHot,restrict fullSlow,fullSlow,by decide,by decide⟩

/-- A single eager order of max constraints cannot reproduce these outputs. -/
theorem changedOrder (n : Nat) (h : fits n)
    (x y : Nat) (hx : grid n 21 294 294 false 3290 x)
    (hy : grid n 21 434 434 true 3290 y)
    (s : FixedOrder.State) (js : List FixedOrder.Job) (key : Nat)
    (a : (FixedOrder.greedy FixedOrder.hot s js).book key = x)
    (b : (FixedOrder.greedy FixedOrder.cold s js).book key = y) : False := by
  obtain ⟨u,v,hu,_,hv,lt,_⟩ := reversal n h
  have z := (FixedOrder.noReversal s js).1 key
  have left := unique hx hu
  have right := unique hy hv
  omega

#print axioms shortHot
#print axioms shortSlow
#print axioms fullHot
#print axioms fullSlow
#print axioms reversal
#print axioms changedOrder
end Inversion

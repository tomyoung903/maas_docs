import ObservationOrder
/-!
Two warps use distinct asynchronous barriers A and B. Warp u observes
the preceding generation of A, then contributes to B. Warp v consumes
the same generation of B, then contributes to the new generation of A.
No rule orders consecutive generations of A in this argument. The
two program orders and the return signal on B suffice.
-/
namespace ReuseChain
open ObservationOrder
structure Link where
  a : Nat
  b : Nat
  u : Nat
  v : Nat
  checkA : Nat
  postB : Nat
  checkB : Nat
  postA : Nat
  deriving Repr, DecidableEq
def good (l : Link) := l.a ≠ l.b ∧ l.u ≠ l.v ∧ l.checkA < l.postB ∧ l.checkB < l.postA
instance (l : Link) : Decidable (good l) := by unfold good; infer_instance

abbrev Point := Nat × Nat
def program (edge : Point → Point → Prop) :=
  ∀ w i j, i < j → Before edge (w,j) (w,i)
def channel (edge : Point → Point → Prop) (l : Link) :=
  Before edge (l.v,l.checkB) (l.u,l.postB)
def observed (l : Link) (seen : Point → Prop) := seen (l.u,l.checkA)
variable {edge : Point → Point → Prop} {l : Link}
theorem relay (p : program edge) (r : channel edge l) (ok : good l) :
    Before edge (l.v,l.postA) (l.u,l.checkA) := by
  exact .trans (p _ _ _ ok.2.2.2) (.trans r (p _ _ _ ok.2.2.1))

theorem sufficient (p : program edge) (r : channel edge l) (ok : good l)
    {seen : Point → Prop} (test : observed l seen) :
    Always edge seen (l.v,l.postA) := by
  intro time legal
  exact ⟨_,test,strict legal (relay p r ok)⟩

-- Check multiplicities and witness positions without imposing an
-- ordering on the cluster scheduler. The extractor checks identities
-- and generations of both channels at all four named sites.
abbrev Batch := List (Nat × Link)
def accepts (xs : Batch) := xs.all fun e => 0 < e.1 && decide (good e.2)
def total (xs : Batch) := (xs.map Prod.fst).sum
def Accept (xs : Batch) (n : Nat) := accepts xs = true ∧ total xs = n
instance (xs : Batch) (n : Nat) : Decidable (Accept xs n) := by unfold Accept;infer_instance
theorem join {x y : Batch} {n m} (a : Accept x n) (b : Accept y m) :
    Accept (x++y) (n+m) := by
  obtain ⟨u,v⟩ := a
  obtain ⟨p,q⟩ := b
  unfold accepts at *
  refine ⟨by simp [accepts,u,p],?_⟩
  simp [total] at v q ⊢
  rw [v,q]

theorem verified {xs : Batch} {n c} (pass : Accept xs n) (mem : (c,l) ∈ xs)
    (p : program edge) (r : channel edge l)
    {seen : Point → Prop} (test : observed l seen) :
    Always edge seen (l.v,l.postA) := by
  have ok := List.all_eq_true.mp pass.1 _ mem
  simp only [Bool.and_eq_true,decide_eq_true_eq] at ok
  exact sufficient p r ok.2 test
#print axioms verified
end ReuseChain

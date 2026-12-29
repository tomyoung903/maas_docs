import SoftStep
/-!
Safety of the virtual single-phase exchange. This file proves a property
of the executable gate and a bijection between source lanes and destination
words. It assumes each accepted receipt represents one completed 64-byte
portion. No theorem assumes or derives a physical network latency.
-/
namespace Exchange
set_option maxHeartbeats 1000000

theorem have_all (k : Nat) (xs : Votes) :
    includes k xs = true ↔ ∀ r, r < k → ∃ pair ∈ xs, pair.1 = r := by
  simp [includes, List.all_eq_true,List.any_eq_true]

theorem all_due (xs : Votes) (t : Nat) :
    latest xs ≤ t ↔ ∀ pair ∈ xs, pair.2 ≤ t := by
  induction xs with
  | nil => simp [latest]
  | cons x xs ih =>
                    have h : max x.2 (latest xs) ≤ t ↔ x.2 ≤ t ∧ latest xs ≤ t := by omega
                    simp [latest,h,ih]

/-- No local arrival and no source's 64-byte receipt can be skipped,
    even when all other completion times are known. -/
theorem issued_iff (k a t : Nat) (xs : Votes) :
    0 < gate k a xs ∧ gate k a xs ≤ t ↔
    0 < a ∧ a ≤ t ∧ (∀ r, r < k → ∃ pair ∈ xs, pair.1 = r) ∧
    (∀ pair ∈ xs, pair.2 ≤ t) := by
  rw [← have_all,← all_due]
  unfold gate
  split
  · next h =>
      simp only [Bool.and_eq_true, bne_iff_ne] at h
      exact ⟨fun p => ⟨by omega,by omega,h.2,by omega⟩,fun p => ⟨by omega,by omega⟩⟩
  · next h =>
      simp only [Bool.and_eq_true, bne_iff_ne] at h
      constructor
      · intro p;omega
      · intro p
        exact False.elim (h ⟨by omega,p.2.2.1⟩)

theorem first_and_finite (k a : Nat) (xs : Votes) (a0 : 0 < a)
    (full : ∀ r, r < k → ∃ pair ∈ xs, pair.1 = r) :
    0 < gate k a xs ∧ gate k a xs = max a (latest xs) := by
  have h := (have_all k xs).mpr full
  have h' : a ≠ 0 := by omega
  simp [gate,h,h']
  omega

theorem no_duplicate (k r t : Nat) (xs : Votes)
    (existsOne : ∃ p ∈ xs, p.1 = r) :
    post k r t xs = .error "invalid or duplicate sender" := by
  have h : xs.any (fun p => p.1 == r) = true := by
    simpa [List.any_eq_true] using existsOne
  unfold post
  split
  · rfl
  · next g => simp [h] at g

theorem accepted_once (k r t : Nat) (xs ys : Votes)
    (h : post k r t xs = .ok ys) (unique : (xs.map Prod.fst).Nodup) :
    r < k ∧ 0 < t ∧ ys = (r,t)::xs ∧ (ys.map Prod.fst).Nodup := by
  unfold post at h
  split at h
  · change Except.error _ = Except.ok ys at h
    contradiction
  · next g =>
      simp only [Bool.or_eq_true,decide_eq_true_eq,beq_iff_eq,List.any_eq_true,not_or] at g
      change Except.ok ((r,t)::xs) = Except.ok ys at h
      cases h
      refine ⟨by omega,by omega,rfl,?_⟩
      simpa only [List.map_cons,List.nodup_cons,List.mem_map] using And.intro g.2 unique

/-- The index of the target barrier and of one aligned word within the
    target's reduction array. A warp sends twice for a four-block row. -/
def encode (source turn lane : Nat) :=
  (2*turn+lane/16,16*source+lane%16)

def decode (dest word : Nat) :=
  (word/16,dest/2,16*(dest%2)+word%16)

theorem send_once (pairs r j l : Nat) (hr : r < 2*pairs) (hj : j < pairs) (hl : l < 32) :
    (encode r j l).1 < 2*pairs ∧ (encode r j l).2 < 16*(2*pairs) ∧
    decode (encode r j l).1 (encode r j l).2 = (r,j,l) := by
  simp [encode,decode]
  omega

theorem receive_all (pairs d w : Nat) (hd : d < 2*pairs) (hw : w < 16*(2*pairs)) :
    (decode d w).1 < 2*pairs ∧ (decode d w).2.1 < pairs ∧ (decode d w).2.2 < 32 ∧
    encode (decode d w).1 (decode d w).2.1 (decode d w).2.2 = (d,w) := by
  simp [decode,encode]
  omega

theorem bank_half (src q : Nat) (h : q < 16) :
    (16*src+q)%32 = 16*(src%2)+q := by omega

theorem arrival_bytes (k : Nat) : (16*k)*4 = k*64 := by omega

#check gate
#print axioms issued_iff
#print axioms first_and_finite
#print axioms accepted_once
#print axioms no_duplicate
#print axioms send_once
#print axioms receive_all
#print axioms bank_half
end Exchange

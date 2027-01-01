import Std

/-! A scheduler may hide local computation between shared-link requests.
Keys encode the complete grant priority. A private transition changes
only its own core. It cannot expose an earlier request on that core.
The bus state may contain counters, completion times and credit.
-/
namespace PrivateReplay

structure Rule (S B : Type) where
  finished : S → Bool
  next : S → Option S
  key : S → Nat
  serve : S → B → S × B
  remaining : S → Nat
  fewer : ∀ a b, next a = some b → remaining b < remaining a
  later : ∀ a b, next a = some b → key a ≤ key b
  final : ∀ a, finished a = true → next a = none

variable {S B : Type} (m : Rule S B)

def reduce (x : S) : S :=
  match _h : m.next x with
  | none => x
  | some y => reduce y
termination_by m.remaining x
decreasing_by exact m.fewer x y _h

theorem fixed (a : S) (h : m.next a = none) : reduce m a = a := by
  rw [reduce]; split <;> simp_all

theorem skip (a b : S) (h : m.next a = some b) :
    reduce m a = reduce m b := by
  rw [reduce]; split <;> simp_all

theorem quiet (a : S) : m.next (reduce m a) = none := by
  cases h : m.next a with
  | none => rwa [fixed m a h]
  | some b => rw [skip m a b h]; exact quiet b
termination_by m.remaining a
decreasing_by exact m.fewer a b h

theorem lower (a : S) : m.key a ≤ m.key (reduce m a) := by
  cases h : m.next a with
  | none => rw [fixed m a h]; exact Nat.le_refl _
  | some b => rw [skip m a b h]; exact Nat.le_trans (m.later a b h) (lower b)
termination_by m.remaining a
decreasing_by exact m.fewer a b h

def patch (v : Nat → S) (i : Nat) (x : S) : Nat → S :=
  fun j => if j = i then x else v j

def ready (v : Nat → S) : Nat → S := fun j => reduce m (v j)

def first (v : Nat → S) (i : Nat) : Prop :=
  m.finished (v i) = false ∧
    ∀ j, m.finished (v j) = false → (m.key (v i) < m.key (v j) ∨ (m.key (v i) = m.key (v j) ∧ i ≤ j))

theorem preserve (v : Nat → S) (i : Nat)
    (win : first m v i) (h : m.next (v i) = none) : first m (ready m v) i := by
  have e : ready m v i = v i := fixed m _ h
  constructor
  · rw [e]; exact win.1
  · intro j active
    have live : m.finished (v j) = false := by
      cases g : m.finished (v j) with
      | false => rfl
      | true =>
        unfold ready at active
        rw [fixed m _ (m.final _ g),g] at active
        contradiction
    rw [e]
    have prev := win.2 j live
    have after := lower m (v j)
    unfold ready
    omega

theorem hide (v : Nat → S) (i : Nat) (y : S) (h : m.next (v i) = some y) :
    ready m (patch v i y) = ready m v := by
  funext j
  by_cases z : j = i
  · subst j; simp [ready,patch,skip m _ _ h]
  · simp [ready,patch,z]

theorem replace (v : Nat → S) (i : Nat) (x : S) :
    ready m (patch v i x) = patch (ready m v) i (reduce m x) := by
  funext j
  by_cases h : j = i <;> simp [h,ready,patch]

/-- A complete ordinary trace observes just the identities of link grants.
Idle indices outside a finite launch are represented by terminal states. -/
inductive Full : (Nat → S) → B → List Nat → (Nat → S) → B → Prop where
  | halt {v b} : (∀ j, m.finished (v j) = true) → Full v b [] v b
  | localStep {v b i x trace w c} : first m v i → m.next (v i) = some x →
      Full (patch v i x) b trace w c → Full v b trace w c
  | service {v b i x d trace w c} : first m v i → m.next (v i) = none →
      m.serve (v i) b = (x,d) → Full (patch v i x) d trace w c →
      Full v b (i::trace) w c

inductive Link : (Nat → S) → B → List Nat → (Nat → S) → B → Prop where
  | halt {v b} : (∀ j, m.finished (v j) = true) → Link v b [] v b
  | service {v b i x d trace w c} : first m v i → m.next (v i) = none →
      m.serve (v i) b = (x,d) → Link (patch v i (reduce m x)) d trace w c →
      Link v b (i::trace) w c

theorem compress {v b trace w c} (run : Full m v b trace w c) :
    Link m (ready m v) b trace w c := by
  induction run with
  | @halt v b done =>
    have e : ready m v = v := by
      funext j
      exact fixed m _ (m.final _ (done j))
    rw [e]; exact .halt done
  | localStep _ step _ tail =>
    rwa [hide m _ _ _ step] at tail
  | service win stop answer _ tail =>
    rw [replace] at tail
    refine .service (preserve m _ _ win stop) ?_ ?_ tail
    · exact quiet m _
    · unfold ready; rwa [fixed m _ stop]

theorem uniqueFirst {v : Nat → S} {i j : Nat}
    (a : first m v i) (b : first m v j) : i = j := by
  have l := a.2 j b.1
  have r := b.2 i a.1
  omega

/-- No two completed compressed schedules can disagree on the request order,
    final cores or final bus. No termination claim is needed for this lemma. -/
theorem unique {v b trace w c} (a : Link m v b trace w c)
    {ts z d} (other : Link m v b ts z d) :
    trace = ts ∧ w = z ∧ c = d := by
  induction a generalizing ts z d with
  | halt stop =>
    cases other with
    | halt => exact ⟨rfl,rfl,rfl⟩
    | service win _ _ _ =>
      have h := win.1
      rw [stop] at h
      contradiction
  | service win _ answer _ ih =>
    cases other with
    | halt stop =>
      have h := win.1
      rw [stop] at h
      contradiction
    | service second _ answer' tail =>
      have h := uniqueFirst m win second
      cases h
      rw [answer] at answer'
      cases answer'
      obtain ⟨ht,hw,hc⟩ := ih tail
      exact ⟨by rw [ht],hw,hc⟩

theorem agree {v b trace w c ts z d}
    (a : Full m v b trace w c) (x : Link m (ready m v) b ts z d) :
    trace = ts ∧ w = z ∧ c = d :=
  unique m (compress m a) x

/-- A warp candidate is ordered first by its tick then by the time of
    the previous issue plus one. The index tie breakers are separate. -/
def priority (tick age : Nat) : Nat := 1000000001 * tick + age

theorem priority_order (t a u b : Nat) (ha : a ≤ 1000000000) (hb : b ≤ 1000000000) :
    priority t a ≤ priority u b ↔ (t < u ∨ (t = u ∧ a ≤ b)) := by
  unfold priority
  omega

/-- Sufficient conditions for the monotonicity premise. A successor is either
    delayed by at least one tick (issue gap, barrier release) or comes from
    an existing candidate that was already no better than the winner.
    Later resource availability cannot make an existing candidate earlier. -/
theorem monotone_candidate (t a u b : Nat)
    (ha : a ≤ 1000000000) (hb : b ≤ 1000000000)
    (origin : t + 1 ≤ u ∨ ∃ s, s ≤ u ∧ (t < s ∨ (t = s ∧ a ≤ b))) :
    priority t a ≤ priority u b := by
  rw [priority_order _ _ _ _ ha hb]
  rcases origin with h | ⟨s,hs,prior⟩ <;> omega

/-- The reduced credit denominator is exact for the nominal clocks. -/
theorem divide_credit (q t bytes : Nat) :
    max (16000*q) (t*7672320000) + bytes*2032000 =
      16000*(max q (t*479520) + bytes*127) := by
  omega

theorem finish_credit (q : Nat) :
    (16000*q + 7672320000 - 1)/7672320000 = (q + 479520 - 1)/479520 := by
  omega

#print axioms priority_order
#print axioms monotone_candidate
#print axioms divide_credit
#print axioms finish_credit
#print axioms unique
#print axioms agree
#print axioms quiet
#print axioms lower
#print axioms preserve
#print axioms compress
end PrivateReplay

import Waves
/-! Derive time windows from local timestamp inequalities and capacity.
No topological order, optimal-path assumption or fixed dispatch order.
An edge delay, head and residual tail use the resource's time units. -/
namespace WarmBounds.Route

abbrev Network := Nat → Nat → Nat → Prop

inductive Walk (E : Network) : Nat → Nat → Nat → Prop where
  | vac (u) : Walk E u u 0
  | step {u v z a b : Nat} (front : Walk E u v a) (edge : E v z b) : Walk E u z (a+b)
  | relax {u v a b : Nat} (front : Walk E u v a) (le : b ≤ a) : Walk E u v b

def Respects (E : Network) (clock : Nat → Nat) :=
  ∀ u v d, E u v d → clock u + d ≤ clock v

theorem delay {E : Network} {clock : Nat → Nat} {u v d : Nat}
    (p : Walk E u v d) (ok : Respects E clock) : clock u + d ≤ clock v := by
  induction p with
  | vac => omega
  | step _ e ih => have := ok _ _ _ e; omega
  | relax _ _ ih => omega

structure Reservation where
  job : Job
  start : Nat

/-- Either an issue port or execution unit is charged at the issue time
itself, or a store occupies an interval between issue and completion. -/
inductive Linked (E : Network) (clock : Nat → Nat) (sink : Nat) (r : Reservation) : Prop where
  | issue (source issue : Nat)
      (head : Walk E source issue r.job.release)
      (tail : Walk E issue sink (r.job.span + r.job.rest))
      (placed : r.start = clock issue)
  | store (source issue finish : Nat)
      (head : Walk E source issue r.job.release)
      (tail : Walk E finish sink r.job.rest)
      (afterIssue : clock issue ≤ r.start)
      (beforeFinish : r.start + r.job.span ≤ clock finish)

theorem link {E : Network} {clock : Nat → Nat} {sink : Nat} {r : Reservation}
    (ok : Respects E clock) (p : Linked E clock sink r) :
    r.job.release ≤ r.start ∧ r.start + r.job.span + r.job.rest ≤ clock sink := by
  cases p with
  | issue _ _ h q _ =>
    have := delay h ok
    have := delay q ok
    omega
  | store _ _ _ h q _ _ =>
    have := delay h ok
    have := delay q ok
    omega

def before (r s : Reservation) := r.start + r.job.span ≤ s.start

theorem resource {E : Network} {clock : Nat → Nat} {sink : Nat}
    (ok : Respects E clock) {rs : List Reservation}
    (fits : ∀ r ∈ rs, Linked E clock sink r)
    (capacity : rs.Pairwise before) {t : Nat} (ready : ∀ r ∈ rs, t ≤ r.start) :
    Runs (clock sink) t (rs.map Reservation.job) := by
  induction rs generalizing t with
  | nil => exact Runs.nil t
  | cons r rs ih =>
    obtain ⟨first,rest⟩ := List.pairwise_cons.mp capacity
    obtain ⟨a,b⟩ := link ok (fits r (by simp))
    exact Runs.cons (ready r (by simp)) a b
      (ih (fun s h => fits s (List.mem_cons_of_mem _ h)) rest first)

/-- The resource list can be permuted. It may also omit other work.
The jobs counted by the witness must correspond to actual reservations. -/
theorem certificate {E : Network} {clock : Nat → Nat} {sink t : Nat}
    {c : Cut} {rs : List Reservation} {js : List Job}
    (ok : Respects E clock) (stop : clock sink = t*c.d)
    (fits : ∀ r ∈ rs, Linked E clock sink r) (capacity : rs.Pairwise before)
    (tickets : js.Perm (rs.map Reservation.job))
    (units : 0 < c.d) (someWork : 0 < c.w)
    (volume : work (c.h*c.d) (c.q*c.d) js = c.w) : c.matches t := by
  have h := resource ok fits capacity (t := 0) (fun r _ => Nat.zero_le r.start)
  rw [stop] at h
  exact ⟨units,someWork,js,⟨_,tickets,h⟩,volume⟩

#print axioms delay
#print axioms link
#print axioms resource
#print axioms certificate
end WarmBounds.Route

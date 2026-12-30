import Std

/-!
A duration is invisible to the issued schedule precisely while it fits into
the gaps before the next use of the same resource and the final drain.
The duration may affect eligibility and drain only. All other dependencies
are allowed to be arbitrary functions of the issued history, including the
effects of barriers, returning memory requests and changes of control flow.
A dependency that observes the changed completion time separately is outside
the theorem. The issuer uses the earliest eligible offer with a stable tie order.
-/
namespace IssueSlack

structure Offer where
  actor : Nat
  pc : Nat
  key : Option Nat
  priority : Nat
  deriving DecidableEq, Repr

structure Grant where
  who : Offer
  tick : Nat
  deriving DecidableEq, Repr

/-- The history is most recent first. A unique tie key may encode several
    levels of arbitration, provided it only reads the projected history. -/
abbrev History := List Grant
structure System where
  candidate : History → Grant → Prop
  done : History → Prop
  retired : History → Nat → Prop

def related (a b : Offer) : Prop := a.key ≠ none ∧ a.key = b.key
def clear (d : Nat) (h : History) (g : Grant) :=
  ∀ a ∈ h, related a.who g.who → a.tick+d ≤ g.tick
def drained (d : Nat) (h : History) (t : Nat) :=
  ∀ a ∈ h, a.who.key ≠ none → a.tick+d ≤ t
def before (a b : Grant) :=
  a.tick < b.tick ∨ a.tick = b.tick ∧ a.who.priority < b.who.priority

def wins (S : System) (d : Nat) (h : History) (g : Grant) :=
  S.candidate h g ∧ clear d h g ∧
  ∀ a, S.candidate h a → clear d h a → ¬ before a g

def finished (S : System) (d : Nat) (h : History) (t : Nat) :=
  S.done h ∧ S.retired h t ∧ drained d h t ∧
  ∀ t', S.retired h t' → drained d h t' → t ≤ t'

/-- Execute a chronological suffix of any finite length. Completion includes
    the earliest possible terminal tick after draining all work. -/
def run (S : System) (d : Nat) (h : History) : List Grant → Nat → Prop
  | [], t => finished S d h t
  | g::gs, t => wins S d h g ∧ run S d (g::h) gs t

/-- A certificate using only the selected offers. It never compares the
    losing warps and does not call the residual machine. -/
def fits (d : Nat) (h : History) : List Grant → Nat → Prop
  | [], t => drained d h t
  | g::gs, t => clear d h g ∧ fits d (g::h) gs t

theorem earlier {d e : Nat} (hde : d ≤ e) {h : History} {g : Grant}
    (he : clear e h g) : clear d h g := by
  intro a ha hr
  exact Nat.le_trans (Nat.add_le_add_left hde _) (he a ha hr)

theorem quicker {d e : Nat} (hde : d ≤ e) {h : History} {t : Nat}
    (he : drained e h t) : drained d h t := by
  intro a ha hr
  exact Nat.le_trans (Nat.add_le_add_left hde _) (he a ha hr)

/-- A previously losing offer cannot become better when service grows.
    This direction is essential for data-dependent choice of the next warp. -/
theorem same_winner {S : System} {d e : Nat} (hde : d ≤ e)
    {h : History} {g : Grant} (w : wins S d h g) :
    wins S e h g ↔ clear e h g := by
  constructor
  · exact fun p => p.2.1
  · exact fun p => ⟨w.1,p,fun a z r => w.2.2 a z (earlier hde r)⟩

theorem same_finish {S : System} {d e : Nat} (hde : d ≤ e)
    {h : History} {t : Nat} (f : finished S d h t) :
    finished S e h t ↔ drained e h t := by
  constructor
  · exact fun p => p.2.2.1
  · exact fun p => ⟨f.1,f.2.1,p,fun u z r => f.2.2.2 u z (quicker hde r)⟩

/-- The full ordered issue trace and the exact completion tick survive a
    duration increase if and only if there is no new resource conflict. -/
theorem exact_window {S : System} {d e : Nat} (hde : d ≤ e)
    {h : History} {gs : List Grant} {t : Nat} (r : run S d h gs t) :
    run S e h gs t ↔ fits e h gs t := by
  induction gs generalizing h with
  | nil => exact same_finish hde r
  | cons g gs ih =>
    simp only [run, fits] at r ⊢
    exact and_congr (same_winner hde r.1) (ih r.2)

/-- Any two demand values satisfying the certificate give identical inputs
    to an observer of actors, instructions, issue ticks and finish time. -/
theorem observation {S : System} {d e : Nat} (hde : d ≤ e)
    {h : History} {gs : List Grant} {t : Nat} (r : run S d h gs t)
    (f : fits e h gs t) {α : Type} (see : List Grant → Nat → α) :
    ∃ ws u, run S e h ws u ∧ see ws u = see gs t :=
  ⟨gs,t,(exact_window hde r).mpr f,rfl⟩

/-- One register per relevant resource. Idle resources have release time zero. -/
abbrev Timetable := Nat → Nat

def entry (e : Timetable) (g : Grant) :=
  match g.who.key with
  | none => True
  | some p => e p ≤ g.tick

def advance (d : Nat) (e : Timetable) (g : Grant) : Timetable :=
  fun p => if g.who.key = some p then g.tick+d else e p

def audit (d : Nat) (e : Timetable) : List Grant → Nat → Prop
  | [], t => ∀ p, e p ≤ t
  | g::gs, t => entry e g ∧ audit d (advance d e g) gs t

/-- This definition also works at zero time, where a sentinel value for an
    absent previous issue could accidentally discard an actual issue. -/
def represents (d : Nat) (e : Timetable) (h : History) :=
  ∀ p t, e p ≤ t ↔ ∀ g ∈ h, g.who.key = some p → g.tick+d ≤ t

theorem initial (d : Nat) : represents d (fun _ => 0) [] := by
  simp [represents]

theorem next_clear {d : Nat} {e : Timetable} {h : History} {g : Grant}
    (q : represents d e h) : entry e g ↔ clear d h g := by
  unfold entry clear related
  cases k : g.who.key with
  | none => simp
  | some p =>
    change e p ≤ g.tick ↔ _
    rw [q p g.tick]
    constructor
    · intro a b hb r
      exact a b hb r.2
    · intro a b hb r
      exact a b hb ⟨by simp [r],r⟩

theorem advance_ok {d : Nat} {e : Timetable} {h : History} {g : Grant}
    (q : represents d e h) (a : entry e g) :
    represents d (advance d e g) (g::h) := by
  intro p t
  unfold advance
  by_cases w : g.who.key = some p
  · have b : e p ≤ g.tick := by simpa [entry,w] using a
    simp only [w, ite_true, List.forall_mem_cons, true_implies]
    exact ⟨fun v => ⟨v,(q p t).mp (by omega)⟩,fun v => v.1⟩
  · simp [w,q p t]

theorem drain_ok {d : Nat} {e : Timetable} {h : History} {t : Nat}
    (q : represents d e h) : (∀ p, e p ≤ t) ↔ drained d h t := by
  constructor
  · intro a b hb kb
    cases w : b.who.key with
    | none => exact False.elim (kb w)
    | some p => exact (q p t).mp (a p) b hb w
  · intro a p
    apply (q p t).mpr
    intro g hg w
    exact a g hg (by simp [w])

theorem scan_correct {d : Nat} {e : Timetable} {h : History}
    {gs : List Grant} {t : Nat} (q : represents d e h) :
    audit d e gs t ↔ fits d h gs t := by
  induction gs generalizing h e with
  | nil => exact drain_ok q
  | cons g gs ih =>
    simp only [audit, fits]
    constructor
    · rintro ⟨a,b⟩
      exact ⟨(next_clear q).mp a,(ih (advance_ok q a)).mp b⟩
    · rintro ⟨a,b⟩
      have z := (next_clear q).mpr a
      exact ⟨z,(ih (advance_ok q z)).mpr b⟩

/-- The test needs only the preceding issue per resource. It is sound and
    complete for replay of an existing trace under a longer duration. -/
theorem replay {S : System} {d b : Nat} (ord : d ≤ b)
    {gs : List Grant} {t : Nat} (r : run S d [] gs t) :
    run S b [] gs t ↔ audit b (fun _ => 0) gs t := by
  rw [exact_window ord r,scan_correct (initial b)]

/-- A stable tie order also ensures that no other terminating schedule can
    change what the observer sees. -/
structure Deterministic (S : System) : Prop where
  unique : ∀ h a b, S.candidate h a → S.candidate h b →
    a.tick = b.tick → a.who.priority = b.who.priority → a=b
  terminal : ∀ h a, S.done h → ¬ S.candidate h a

theorem choice_unique {S : System} (q : Deterministic S)
    {d : Nat} {h : History} {a b : Grant} (x : wins S d h a) (y : wins S d h b) :
    a = b := by
  have e := x.2.2 b y.1 y.2.1
  have f := y.2.2 a x.1 x.2.1
  unfold before at e f
  apply q.unique h a b x.1 y.1 <;> omega

theorem unique {S : System} (q : Deterministic S) {d : Nat} {h : History}
    {gs ys : List Grant} {t u : Nat} (r : run S d h gs t) (s : run S d h ys u) :
    gs = ys ∧ t = u := by
  induction gs generalizing h ys with
  | nil =>
    cases ys with
    | nil =>
      simp only [run] at r s
      exact ⟨rfl,Nat.le_antisymm (r.2.2.2 u s.2.1 s.2.2.1) (s.2.2.2 t r.2.1 r.2.2.1)⟩
    | cons b bs =>
      simp only [run] at r s
      exact False.elim (q.terminal h b r.1 s.1.1)
  | cons a as ih =>
    cases ys with
    | nil =>
      simp only [run] at r s
      exact False.elim (q.terminal h a s.1 r.1.1)
    | cons b bs =>
      simp only [run] at r s
      obtain rfl := choice_unique q r.1 s.1
      obtain ⟨rfl,rfl⟩ := ih r.2 s.2
      exact ⟨rfl,rfl⟩

theorem visible_iff {S : System} (q : Deterministic S) {d b : Nat} (ord : d ≤ b)
    {gs ys : List Grant} {t u : Nat} (r : run S d [] gs t) (s : run S b [] ys u) :
    gs=ys ∧ t=u ↔ audit b (fun _ => 0) gs t := by
  constructor
  · rintro ⟨rfl,rfl⟩
    exact (replay ord r).mp s
  · intro a
    exact unique q ((replay ord r).mpr a) s

#print axioms scan_correct
#print axioms replay
#print axioms visible_iff

#print axioms exact_window
#print axioms observation
end IssueSlack

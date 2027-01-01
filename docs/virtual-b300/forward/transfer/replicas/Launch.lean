import PrivateReplay
import IssueCache

/-!
A proof about the abstract launch, not a liveness promise from a device.
The local rules return finite candidates. A private instruction cannot
finish a core, because even the last warp needs a shared retirement.
When a CTA retires and the pool is nonempty, a fresh CTA takes its place.
No fairness hypothesis is needed. Local progress is accounted in units
of one grant or one retirement. A queued block prepays four complete
warp paths and a retirement, including any unissued memory operations.
-/
namespace Launch
open PrivateReplay
set_option maxHeartbeats 1200000
variable {S B : Type} (m : Rule S B)

def tally (f : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n+1 => tally f n + f n

theorem tally_index (f : Nat → Nat) (i n : Nat) (h : i < n) :
    f i ≤ tally f n := by
  induction n with
  | zero => omega
  | succ n ih =>
    rw [tally]
    by_cases hi : i = n
    · subst i; omega
    · have := ih (by omega); omega

theorem tally_other (f g : Nat → Nat) (n : Nat) (h : ∀ i < n, f i = g i) :
    tally f n = tally g n := by
  induction n with
  | zero => rfl
  | succ n ih => rw [tally,tally,ih (fun i hi => h i (by omega)),h n (by omega)]

theorem tally_patch (cost : S → Nat) (v : Nat → S) (i n : Nat) (x : S) (hi : i < n) :
    tally (cost ∘ patch v i x) n + cost (v i) = tally (cost ∘ v) n + cost x := by
  induction n with
  | zero => omega
  | succ n ih =>
    rw [tally,tally]
    by_cases hj : i = n
    · subst i
      rw [tally_other (cost ∘ patch v n x) (cost ∘ v) n
        (fun j h => by simp [patch,Nat.ne_of_lt h])]
      simp [patch]
      omega
    · have h := ih (by omega)
      have eq : (cost ∘ patch v i x) n = cost (v n) := by simp [patch,Ne.symm hj]
      rw [eq,Function.comp_apply]
      omega

def inside (v : Nat → S) (n : Nat) := ∀ i, n ≤ i → m.finished (v i) = true
def top (v : Nat → S) (n i : Nat) :=
  i < n ∧ m.finished (v i) = false ∧
  ∀ j < n, m.finished (v j) = false →
    m.key (v i) < m.key (v j) ∨ (m.key (v i) = m.key (v j) ∧ i ≤ j)

theorem election (v : Nat → S) (n : Nat) :
    (∀ i < n, m.finished (v i) = true) ∨ ∃ i, top m v n i := by
  induction n with
  | zero => exact Or.inl (fun i h => by omega)
  | succ n ih =>
    rcases ih with h|⟨i,hi,active,minimal⟩
    · cases hn : m.finished (v n) with
      | true =>
        exact Or.inl (fun j hj => by
          by_cases e : j = n
          · subst j; exact hn
          · exact h j (by omega))
      | false =>
        refine Or.inr ⟨n,by omega,hn,?_⟩
        intro j hj a
        by_cases e : j = n
        · subst j; exact Or.inr ⟨rfl,Nat.le_refl _⟩
        rw [h j (by omega)] at a
        contradiction
    · right
      by_cases hk : m.finished (v n) = false ∧ m.key (v n) < m.key (v i)
      · refine ⟨n,by omega,hk.1,?_⟩
        intro j hj a
        by_cases e : j = n
        · subst j; exact Or.inr ⟨rfl,Nat.le_refl _⟩
        have := minimal j (by omega) a
        omega
      · refine ⟨i,by omega,active,?_⟩
        intro j hj a
        by_cases e : j = n
        · subst j
          have : ¬ m.key (v n) < m.key (v i) := fun h => hk ⟨a,h⟩
          omega
        exact minimal j (by omega) a

theorem winner {v : Nat → S} {n i : Nat} (h : inside m v n) (p : top m v n i) :
    first m v i := by
  refine ⟨p.2.1,fun j hj => p.2.2 j ?_ hj⟩
  apply Nat.lt_of_not_ge
  intro hz
  rw [h j (by omega)] at hj
  contradiction

def block (words : Nat) := 4*words+1

structure Ledger (words : Nat) where
  pending : B → Nat
  idle : ∀ x, m.finished x = true ↔ m.remaining x = 0
  localGrant : ∀ x y, m.next x = some y →
    m.remaining x = m.remaining y + 1 ∧ m.finished y = false
  sharedGrant : ∀ x b y c, m.finished x = false → m.next x = none →
    m.serve x b = (y,c) →
    (pending c = pending b ∧ m.remaining x = m.remaining y+1 ∧
      (m.finished y = false ∨ pending c = 0)) ∨
    (pending b = pending c+1 ∧ m.remaining y + 1 = m.remaining x + block words)

variable {words : Nat} (d : Ledger m words)

def left (n : Nat) (v : Nat → S) (b : B) :=
  tally (m.remaining ∘ v) n + d.pending b * block words

def live (v : Nat → S) (b : B) :=
  (∀ i, m.finished (v i) = true) → d.pending b = 0

theorem follow {v : Nat → S} {n i : Nat} (h : inside m v n) (hi : i < n) (y : S) :
    inside m (patch v i y) n := by
  intro j hj
  simp [patch,show j ≠ i by omega,h j hj]

theorem local_one {v : Nat → S} {b : B} {n i : Nat} {x : S} (hi : i < n)
    (step : m.next (v i) = some x) :
    left m d n v b = left m d n (patch v i x) b + 1 ∧ live m d (patch v i x) b := by
  obtain ⟨count,active⟩ := d.localGrant _ _ step
  constructor
  · have := tally_patch m.remaining v i n x hi
    unfold left
    omega
  · intro done
    have := done i
    simp [patch,active] at this

theorem shared_one {v : Nat → S} {b c : B} {n i : Nat} {x : S} (hi : i < n)
    (active : m.finished (v i) = false) (stop : m.next (v i) = none)
    (step : m.serve (v i) b = (x,c)) :
    left m d n v b = left m d n (patch v i x) c + 1 ∧ live m d (patch v i x) c := by
  have ht := tally_patch m.remaining v i n x hi
  rcases d.sharedGrant _ _ _ _ active stop step with ⟨eq,h,k⟩|⟨eq,h⟩
  · constructor
    · unfold left; rw [eq]; omega
    · intro done
      have z := done i
      simp only [patch,ite_true] at z
      simp [z] at k
      exact k
  · constructor
    · unfold left; rw [eq,Nat.succ_mul]; omega
    · intro done
      have a := (d.idle x).mp (by simpa [patch] using done i)
      have u : m.remaining (v i) ≠ 0 := by simp [← d.idle,active]
      unfold block at h
      omega


-- The list records the identity of every shared grant (including
-- retirement). k counts all grants, including independent private work.
inductive Counted : Nat → (Nat → S) → B → List Nat → (Nat → S) → B → Prop where
  | halt {v b} : (∀ i, m.finished (v i) = true) → Counted 0 v b [] v b
  | one {v b i x k trace z a} : first m v i → m.next (v i) = some x →
      Counted k (patch v i x) b trace z a → Counted (k+1) v b trace z a
  | serve {v b i x c k trace z a} : first m v i → m.next (v i) = none →
      m.serve (v i) b = (x,c) → Counted k (patch v i x) c trace z a →
      Counted (k+1) v b (i::trace) z a

theorem erase {v b k tr z a} (p : Counted m k v b tr z a) : Full m v b tr z a := by
  induction p with
  | halt endState => exact .halt endState
  | one win step _ ih => exact .localStep win step ih
  | serve win stop step _ ih => exact .service win stop step ih

theorem doneZero {n v b} (fin : ∀ i, m.finished (v i) = true)
    (readyPool : live m d v b) : left m d n v b = 0 := by
  unfold left
  rw [readyPool fin,Nat.zero_mul,Nat.add_zero]
  induction n with
  | zero => rfl
  | succ n ih =>
    rw [tally,ih,Function.comp_apply,(d.idle _).mp (fin n)]

theorem complete {n v b k} (hi : inside m v n) (pool : live m d v b)
    (size : left m d n v b = k) :
    ∃ tr z a, Counted m k v b tr z a ∧ d.pending a = 0 := by
  induction k generalizing v b with
  | zero =>
    have terminal : ∀ i, m.finished (v i) = true := by
      intro i
      by_cases h : i < n
      · have small := tally_index (m.remaining ∘ v) i n h
        rw [Function.comp_apply] at small
        unfold left at size
        exact (d.idle _).mpr (by omega)
      · exact hi _ (by omega)
    exact ⟨[],v,b,.halt terminal,pool terminal⟩
  | succ k ih =>
    rcases election m v n with h|⟨i,selected⟩
    · have fin : ∀ j, m.finished (v j) = true := by
        intro j
        by_cases a : j < n
        · exact h j a
        · exact hi j (by omega)
      have := doneZero m d (n:=n) fin pool
      omega
    have win := winner m hi selected
    cases step : m.next (v i) with
    | some x =>
      obtain ⟨eq,valid⟩ := local_one m d (b:=b) selected.1 step
      obtain ⟨tr,z,a,run,clear⟩ := ih (follow m hi selected.1 x) valid (by omega)
      exact ⟨tr,z,a,.one win step run,clear⟩
    | none =>
      obtain ⟨x,c,ev⟩ : ∃ x c, m.serve (v i) b = (x,c) := ⟨_,_,rfl⟩
      obtain ⟨eq,valid⟩ := shared_one m d selected.1 win.1 step ev
      obtain ⟨tr,z,a,run,clear⟩ := ih (follow m hi selected.1 x) valid (by omega)
      exact ⟨i::tr,z,a,.serve win step ev run,clear⟩

theorem exactSteps {v b k tr z a} (n : Nat)
    (hi : inside m v n) (pool : live m d v b)
    (p : Counted m k v b tr z a) : left m d n v b = k := by
  induction p with
  | halt fin => exact doneZero m d fin pool
  | @one v b i x k tr z a win step _ ih =>
    have ix : i < n := by
      apply Nat.lt_of_not_ge
      intro h
      have e := win.1
      rw [hi i h] at e; contradiction
    obtain ⟨eq,valid⟩ := local_one m d (b:=b) ix step
    rw [eq,ih (follow m hi ix x) valid]
  | @serve v b i x c k tr z a win stop ev _ ih =>
    have ix : i < n := by
      apply Nat.lt_of_not_ge
      intro h
      have e := win.1
      rw [hi i h] at e; contradiction
    obtain ⟨eq,valid⟩ := shared_one m d ix win.1 stop ev
    rw [eq,ih (follow m hi ix x) valid]

theorem execute {n v b blocks active}
    (hi : inside m v n) (pool : live m d v b)
    (resident : tally (m.remaining ∘ v) n = active * block words)
    (grid : active + d.pending b = blocks) :
    ∃ tr z a, Counted m (blocks * (4*words + 1)) v b tr z a ∧
      Link m (ready m v) b tr z a ∧ d.pending a = 0 ∧
      ∀ tr' z' a', Link m (ready m v) b tr' z' a' → tr = tr' ∧ z = z' ∧ a = a' := by
  have budget : left m d n v b = blocks * (4*words+1) := by
    rw [left,resident,← Nat.add_mul,grid,block]
  obtain ⟨tr,z,a,run,clear⟩ := complete m d hi pool budget
  have reduced := compress m (erase m run)
  exact ⟨tr,z,a,run,reduced,clear,fun _ _ _ p => unique m reduced p⟩

#print axioms election
#print axioms complete
#print axioms exactSteps
#print axioms execute

-- Preserve priority under a private update. Strip the 6 slot bits after
-- the local election. At a global tie the lower SM number wins.
open IssueCache

def rankAt (t : Nat) (w : Lane) := 67108864*t + (w.age+1)

theorem strip (t : Nat) (w : Lane) (sm : Nat) (slot : w.slot < 64) :
    global (laneKey t w) sm = rankAt t w * 256 + sm := by
  unfold global laneKey rankAt
  omega

-- Handle a new head, a retirement already waiting or just generated,
-- or a surviving lane. A retirement tied with a grant would already
-- have won. A new completion is strictly later than the grant.
def Origin (a b : Nat) : Prop :=
  ∃ (s : State) (w : Lane) (d : Nat),
    w.unit < 8 ∧ w.age < 33554432 ∧
    s.completions.length ≤ 21 ∧ s.completions.Pairwise (· ≤ ·) ∧
    let t := clock s w
    let post := issue s w.port w.unit t d
    a = rankAt t w ∧
     ((∃ r : Lane, r.port = w.port ∧ b = rankAt (clock post r) r) ∨
      (∃ u, t < u ∧ b = 67108864*u) ∨
      (∃ r : Lane, a ≤ rankAt (clock s r) r ∧ r.age < 33554432 ∧ b = rankAt (clock post r) r))

theorem nondecrease {a b} (h : Origin a b) : a ≤ b := by
  obtain ⟨s,w,d,hu,ha,hc,hs,e,head⟩ := h
  let t := clock s w
  have hp : s.ports w.port ≤ t := by unfold t clock; omega
  have hd : s.pipes w.port w.unit ≤ t := by
    have hne : w.unit ≠ 8 := by omega
    simp only [t,clock,resource,hne,ite_false]
    omega
  have ht : s.now ≤ t := by unfold t clock; omega
  change a = rankAt t w at e
  rcases head with ⟨r,hr,hrank⟩|⟨u,lt,eq⟩|⟨r,prior,age,hrank⟩
  · have newer : t+1 ≤ clock (issue s w.port w.unit t d) r := by
      simp only [clock,issue,hr,ite_true]
      omega
    change b = rankAt (clock (issue s w.port w.unit t d) r) r at hrank
    unfold rankAt at e hrank
    omega
  · change t < u at lt
    unfold rankAt at e
    omega
  · have late : t ≤ clock s r := by
      unfold rankAt at prior e
      omega
    change b = rankAt (clock (issue s w.port w.unit t d) r) r at hrank
    rw [privateStep s r w.port w.unit t d hu hp hd hc hs ht late] at hrank
    have ge : clock s r ≤ keep w.port w.unit t d r (clock s r) := by
      unfold keep
      split <;> omega
    unfold rankAt at hrank prior
    omega

-- The progress witness below can be constructed from local conditions,
-- with no axiom that a run or a globally fair order exists.
structure Device (S B : Type) (length : Nat) where
  key : S → Nat
  next : S → Option S
  serve : S → B → S × B
  remaining : S → Nat
  pending : B → Nat
  issue : ∀ x y, next x = some y →
    remaining x = remaining y + 1 ∧ 0 < remaining y ∧ Origin (key x) (key y)
  service : ∀ x b y c, 0 < remaining x → next x = none → serve x b = (y,c) →
    (pending c = pending b ∧ remaining x = remaining y+1 ∧
      (0 < remaining y ∨ pending c = 0)) ∨
    (pending b = pending c+1 ∧ remaining y + 1 = remaining x + block length)

def Device.machine (a : Device S B words) : Rule S B where
  finished x := decide (a.remaining x = 0)
  next := a.next
  key := a.key
  serve := a.serve
  remaining := a.remaining
  fewer x y h := by have := (a.issue x y h).1; omega
  later x y h := nondecrease (a.issue x y h).2.2
  final x h := by
    simp at h
    cases e : a.next x with
    | none => rfl
    | some y => have := (a.issue x y e).1; omega

def Device.ledger (a : Device S B words) : Ledger a.machine words where
  pending := a.pending
  idle x := by simp [Device.machine]
  localGrant x y h := by
    obtain ⟨k,l,_⟩ := a.issue x y h
    simp [Device.machine,k,Nat.ne_of_gt l]
  sharedGrant x b y c h g e := by
    simp [Device.machine] at h
    have p := a.service x b y c (by omega) g e
    simpa [Device.machine,Nat.pos_iff_ne_zero] using p

theorem launch (a : Device S B words) (v : Nat → S) (b : B) (blocks active : Nat)
    (hi : ∀ i, 148 ≤ i → a.remaining (v i) = 0)
    (start : 0 < a.pending b → ∃ i, 0 < a.remaining (v i))
    (resident : tally (a.remaining ∘ v) 148 = active * block words)
    (grid : active + a.pending b = blocks) :
    ∃ tr z c, Counted a.machine (blocks * (4*words + 1)) v b tr z c ∧
      Link a.machine (ready a.machine v) b tr z c ∧ a.pending c = 0 ∧
      ∀ tr' z' c', Link a.machine (ready a.machine v) b tr' z' c' →
        tr = tr' ∧ z = z' ∧ c = c' := by
  apply execute a.machine a.ledger (n:=148) (active:=active) _ _ resident grid
  · exact fun i bound => (a.ledger.idle _).mpr (hi i bound)
  · intro done
    change a.pending b = 0
    by_cases e : a.pending b = 0
    · exact e
    obtain ⟨i,h⟩ := start (by omega)
    have r : a.remaining (v i) = 0 := (a.ledger.idle _).mp (done i)
    omega

#print axioms nondecrease
#print axioms launch

-- Count the public requests separately. The service ledger changes by
-- one only for a memory issue or a retirement. The proof does not care
-- how the public transactions change the state of memory or dispatch.
structure Signals (loads : Nat) where
  exposed : S → Nat
  done : ∀ x, m.finished x = true → exposed x = 0
  quietStep : ∀ x y, m.next x = some y → exposed x = exposed y
  publicStep : ∀ x b y c, m.finished x = false → m.next x = none →
    m.serve x b = (y,c) →
    exposed x + d.pending b * block (loads+1) =
      exposed y + d.pending c * block (loads+1) + 1

variable {loads : Nat} (e : Signals m d loads)

def publicLeft (n : Nat) (v : Nat → S) (b : B) :=
  tally (e.exposed ∘ v) n + d.pending b * block (loads+1)

theorem requests {v b k tr z a} (n : Nat)
    (hi : inside m v n) (pool : live m d v b)
    (p : Counted m k v b tr z a) : publicLeft m d e n v b = tr.length := by
  induction p with
  | @halt v b fin =>
    simp only [publicLeft,pool fin,Nat.zero_mul,Nat.add_zero,List.length_nil]
    clear hi
    induction n with
    | zero => rfl
    | succ n ih => rw [tally,ih,Function.comp_apply,e.done _ (fin n)]
  | @one v b i x k tr z a win step _ ih =>
    have ix : i < n := by
      apply Nat.lt_of_not_ge
      intro h
      have f := win.1
      rw [hi i h] at f; contradiction
    obtain ⟨_,valid⟩ := local_one m d (b:=b) ix step
    have cnt := ih (follow m hi ix x) valid
    have patchEq := tally_patch e.exposed v i n x ix
    have g := e.quietStep _ _ step
    unfold publicLeft at *
    omega
  | @serve v b i x c k tr z a win stop ev _ ih =>
    have ix : i < n := by
      apply Nat.lt_of_not_ge
      intro h
      have f := win.1
      rw [hi i h] at f; contradiction
    obtain ⟨_,valid⟩ := shared_one m d ix win.1 stop ev
    have cnt := ih (follow m hi ix x) valid
    have patchEq := tally_patch e.exposed v i n x ix
    have g := e.publicStep _ _ _ _ win.1 stop ev
    rw [List.length_cons]
    unfold publicLeft at *
    omega

theorem sharedCount {n v b active blocks}
    (hi : inside m v n) (pool : live m d v b)
    (resident : tally (m.remaining ∘ v) n = active * block words)
    (marked : tally (e.exposed ∘ v) n = active * block (loads+1))
    (grid : active + d.pending b = blocks)
    {tr z a} (compressed : Link m (ready m v) b tr z a) :
    tr.length = blocks * (4*(loads+1)+1) := by
  obtain ⟨path,w,c,raw,_,_,only⟩ := execute m d hi pool resident grid
  have ht := requests m d e n hi pool raw
  rw [publicLeft,marked,← Nat.add_mul,grid,block,(only tr z a compressed).1] at ht
  exact ht.symm

-- A prefix need not be minimal in time. Any legal choice of active
-- core consumes exactly one token. No infinite path can exist.
inductive Prefix : Nat → (Nat → S) → B → (Nat → S) → B → Prop where
  | empty {v b} : Prefix 0 v b v b
  | one {v b i x k z a} : m.next (v i) = some x →
      Prefix k (patch v i x) b z a → Prefix (k+1) v b z a
  | public' {v b i x c k z a} : m.finished (v i) = false → m.next (v i) = none →
      m.serve (v i) b = (x,c) → Prefix k (patch v i x) c z a →
      Prefix (k+1) v b z a

theorem everyPrefix {v b k z a} (n : Nat) (hi : inside m v n)
    (p : Prefix m k v b z a) :
    k + left m d n z a = left m d n v b := by
  induction p with
  | empty => exact Nat.zero_add _
  | @one v b i x k z a step _ ih =>
    have ix : i < n := by
      apply Nat.lt_of_not_ge
      intro h
      rw [m.final _ (hi _ h)] at step
      contradiction
    have base := (local_one m d (b:=b) ix step).1
    have more := ih (follow m hi ix x)
    omega
  | @public' v b i x c k z a win stop ev _ ih =>
    have ix : i < n := by
      apply Nat.lt_of_not_ge
      intro h
      rw [hi i h] at win
      contradiction
    have base := (shared_one m d ix win stop ev).1
    have more := ih (follow m hi ix x)
    omega

include d in
theorem noInfinite {n v b} (hi : inside m v n) :
    ¬ (∀ k, ∃ z a, Prefix m k v b z a) := by
  intro unbounded
  obtain ⟨z,a,p⟩ := unbounded (left m d n v b + 1)
  have := everyPrefix m d n hi p
  omega

#print axioms requests
#print axioms sharedCount
#print axioms everyPrefix
#print axioms noInfinite
end Launch

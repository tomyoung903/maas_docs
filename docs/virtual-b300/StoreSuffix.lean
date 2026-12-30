import ReturnProof
/-!
When there are no more reads, all remaining grants are local instructions
or ordinary stores with no destination scoreboard. Choose independently
whether each store crosses the external link. Suppression acts on transfer
accounting only. The local program (including store work and control)
is unchanged. A true flag submits a store to the external link.
-/
namespace Fabric.StoreSuffix
open ReturnPath Issue
def config (p : Setup) (send : Bool) := {p with streaming := send}

def ok (j : Instr) := j.kind = .alu ∨ j.kind = .barrier ∨ j.kind = .shared ∨
  j.kind = .exit ∨ (j.kind = .store ∧ j.ctrl.writeSlot = none)

structure Le (s t : State) : Prop where
  groups : s.groups = t.groups
  last : s.lastIssue = t.lastIssue
  link : s.link ≤ t.link
  drain : s.drain ≤ t.drain

theorem refl (s : State) : Le s s :=
  ⟨rfl,rfl,Nat.le_refl _,Nat.le_refl _⟩
variable {p : Setup} {s t : State} {e : Choice} {i j : Bool}

theorem same_pick (p : Setup) (h : Le s t) :
    earliest p s = earliest p t := by simp only [earliest,h.groups,h.last]

theorem same_op (p : Setup) (h : Le s t) (e : Choice) :
    opAt p s e = opAt p t e := by simp only [opAt,h.groups]

theorem no_read (h : ok (opAt p s e)) : returns (opAt p s e) = false := by
  unfold ok at h
  rcases h with h|h|h|h|⟨h,_⟩ <;> rw [returns,h] <;> rfl

theorem plain (lag : Nat) (k : Bool) (h : ok (opAt p s e)) :
    progress (config p k) s e lag = commit (config p k) s e := by
  have hn : returns (opAt (config p k) s e) = false := no_read h
  simp only [opAt] at hn
  simp only [progress,Id.run,hn,Bool.not_false,Bool.or_true,ite_true,pure]

set_option maxHeartbeats 3200000
set_option maxRecDepth 15000

theorem same_local (a : Le s t) (h : ok (opAt p s e)) (i j : Bool) :
    (commit (config p i) s e).groups = (commit (config p j) t e).groups ∧
    (commit (config p i) s e).lastIssue = (commit (config p j) t e).lastIssue := by
  rw [same_op p a] at h
  simp only [ok,opAt] at h
  rcases h with h|h|h|h|⟨h,w⟩
  all_goals
    simp only [commit,config,a.groups,h,Instr.external,Id.run, Bind.bind, pure,
      apply_ite (f := State.groups),apply_ite (f := State.lastIssue),ite_self,and_true]
  all_goals
    first
    | simp only [w,Control.release] <;> rfl
    | simp only [show (Kind.alu == Kind.load) = false from rfl,
        show (Kind.alu == Kind.store) = false from rfl,
        show (Kind.alu == Kind.copy) = false from rfl,
        show (Kind.barrier == Kind.load) = false from rfl,
        show (Kind.barrier == Kind.store) = false from rfl,
        show (Kind.barrier == Kind.copy) = false from rfl,
        show (Kind.shared == Kind.load) = false from rfl,
        show (Kind.shared == Kind.store) = false from rfl,
        show (Kind.shared == Kind.copy) = false from rfl,
        show (Kind.exit == Kind.load) = false from rfl,
        show (Kind.exit == Kind.store) = false from rfl,
        show (Kind.exit == Kind.copy) = false from rfl,
        Bool.or_self,Bool.false_eq_true,ite_false,Nat.lt_irrefl,decide_false,Bool.and_false,
        gt_iff_lt] <;> rfl
#print axioms same_local
theorem round_mono {n m d : Nat} (h : n ≤ m) :
    ceilD n d ≤ ceilD m d :=
  Nat.div_le_div_right (Nat.add_le_add_right h _)

theorem le_step (lag : Nat) (a : Le s t) (h : ok (opAt p s e)) (flags : i = true → j = true) :
    Le (progress (config p i) s e lag) (progress (config p j) t e lag) := by
  rw [plain lag i h,plain lag j (show ok (opAt p t e) by rwa [← same_op p a])]
  obtain ⟨g,u⟩ := same_local a h i j
  have de : demand (config p i) s e = demand (config p j) t e := by
    simp only [config,demand,a.groups] <;> rfl
  have le : localEnd (config p i) s e = localEnd (config p j) t e := by
    simp only [config,localEnd,a.groups]
  have go : ((config p i).streaming && decide (demand (config p i) s e > 0)) = true →
      ((config p j).streaming && decide (demand (config p j) t e > 0)) = true := by
    rw [de]
    simp only [config,Bool.and_eq_true]
    exact fun x => ⟨flags x.1,x.2⟩
  have l : (commit (config p i) s e).link ≤ (commit (config p j) t e).link := by
    rw [link_update,link_update]
    have al := a.link
    split <;> split
    · rw [de]
      simp only [config,reserve]; omega
    · exact False.elim (by apply ‹¬ _›; exact go (by assumption))
    · unfold reserve
      omega
    · exact al
  refine ⟨g,u,l,?_⟩
  rw [drain_update,drain_update]
  have dl : ceilD (commit (config p i) s e).link p.chip.rate ≤
      ceilD (commit (config p j) t e).link p.chip.rate := round_mono l
  have cg : (config p i).chip = p.chip := rfl
  have ch : (config p j).chip = p.chip := rfl
  rw [le,cg,ch]
  have ad := a.drain
  split <;> split
  · omega
  · exact False.elim (by apply ‹¬ _›; exact go (by assumption))
  · omega
  · omega

abbrev Policy := Array Group → Choice → Bool
def submit (p : Setup) (lag : Nat) (f : Policy) (s : State) (e : Choice) :=
  progress (config p (f s.groups e)) s e lag

def sound (p : Setup) (lag : Nat) (f : Policy) (s : State) : List Choice → Prop
  | [] => earliest p s = none
  | e::es => earliest p s = some e ∧ ok (opAt p s e) ∧
      sound p lag f (submit p lag f s e) es

def run (p : Setup) (lag : Nat) (f : Policy) (s : State) (xs : List Choice) :=
  xs.foldl (submit p lag f) s

theorem ordered {lag : Nat} {f g : Policy} {xs : List Choice}
    (a : Le s t) (lf : sound p lag f s xs)
    (flags : ∀ gs v, f gs v = true → g gs v = true) :
    sound p lag g t xs ∧ Le (run p lag f s xs) (run p lag g t xs) := by
  induction xs generalizing s t with
  | nil =>
    simp only [sound] at lf ⊢
    exact ⟨(same_pick p a).symm.trans lf,a⟩
  | cons e xs ih =>
    obtain ⟨pick,h,lf⟩ := lf
    have one : Le (submit p lag f s e) (submit p lag g t e) :=
      le_step lag a h (by rw [a.groups]; exact flags _ _)
    obtain ⟨right,fin⟩ := ih one lf
    exact ⟨⟨(same_pick p a).symm.trans pick,by rwa [← same_op p a],right⟩,fin⟩
#print axioms ordered

theorem bracket {lag : Nat} {lo f hi : Policy} {xs : List Choice}
    (base : sound p lag lo s xs)
    (lf : ∀ gs v, lo gs v = true → f gs v = true)
    (fh : ∀ gs v, f gs v = true → hi gs v = true) :
    sound p lag f s xs ∧
    (run p lag lo s xs).drain ≤ (run p lag f s xs).drain ∧
    (run p lag f s xs).drain ≤ (run p lag hi s xs).drain := by
  obtain ⟨legal,first⟩ := ordered (refl s) base lf
  exact ⟨legal,first.drain,(ordered (refl s) legal fh).2.drain⟩
#print axioms bracket

end Fabric.StoreSuffix

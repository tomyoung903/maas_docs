import Permit
import Conserve

/-!
Mandatory bytes and earliest possible first request, derived from the
instruction stream. Choices need only satisfy the issue checker. The
bound permits any amount of deliberate idling and arbitrary ties.
-/
namespace Fabric.Supply
open Issue Audit

def gap (j : Instr) := max 1 j.ctrl.stall
def volume (j : Instr) := if j.external then j.bytes else 0
def prior (ops : Array Instr) (n : Nat) :=
  ((ops.toList.take n).map gap).sum
def left (ops : Array Instr) (n : Nat) :=
  ((ops.toList.drop n).map volume).sum

theorem before_step {ops : Array Instr} {n : Nat} (h : n < ops.size) :
    prior ops (n+1) = prior ops n + gap ops[n]! := by
  simp [prior, List.take_add_one, getElem?_pos ops n h, getElem!_pos ops n h]

theorem after_step {ops : Array Instr} {n : Nat} (h : n < ops.size) :
    left ops n = volume ops[n]! + left ops (n+1) := by
  have k : n < ops.toList.length := by simpa
  unfold left
  rw [List.drop_eq_getElem_cons k]
  simp [getElem!_pos ops n h]

def tab {α : Type} (f : α → Nat) (a : Array α) := (a.toList.map f).sum
def every {α : Type} (p : α → Prop) (a : Array α) := ∀ i (h : i < a.size), p a[i]

theorem sum_set (xs : List Nat) (i y : Nat) (h : i < xs.length) :
    (xs.set i y).sum + xs[i] = xs.sum + y := by
  induction xs generalizing i with
  | nil => simp at h
  | cons x xs ih =>
    cases i with
    | zero => simp; omega
    | succ i =>
      have k := ih i (by simpa using h)
      simp only [List.set_cons_succ, List.sum_cons, List.getElem_cons_succ]
      omega

variable {α : Type} [Inhabited α] {f : α → Nat} {a : Array α} {i : Nat} {x : α}

theorem tab_set (h : i < a.size) (f : α → Nat) (x : α) :
    tab f (a.set! i x) + f a[i]! = tab f a + f x := by
  have k : i < (a.toList.map f).length := by simpa
  have m := sum_set _ _ (f x) k
  simpa [tab,Array.set!_eq_setIfInBounds,Array.setIfInBounds,h] using m

omit [Inhabited α] in
theorem tab_zero (h : every (fun x => f x = 0) a) : tab f a = 0 := by
  have all : ∀ x ∈ a.toList, f x = 0 := by
    intro x hx
    obtain ⟨j, k, rfl⟩ := List.mem_iff_getElem.mp hx
    exact h j (by simpa)
  unfold tab
  generalize a.toList = xs at all ⊢
  induction xs with
  | nil => rfl
  | cons y ys ih => simp [all y (by simp), ih (fun z hz => all z (by simp [hz]))]

omit [Inhabited α] in
theorem keep {q : α → Prop} (h : i < a.size) (ok : every q a) (v : q x) :
    every q (a.set! i x) := by
  rw [Array.set!_eq_setIfInBounds,Array.setIfInBounds, dite_eq_left h]
  intro j l
  rw [Array.getElem_set]
  split
  · exact v
  · apply ok

def debts (p : Setup) (w : Warp) := left p.paths[w.path]! w.pc
def loadOf (p : Setup) (g : Group) := tab (debts p) g.warps * g.copies
def remaining (p : Setup) (gs : Array Group) := tab (loadOf p) gs
def elapsed (p : Setup) (w : Warp) := prior p.paths[w.path]! w.pc ≤ w.readyAt
def timed (p : Setup) (gs : Array Group) :=
  every (fun g => every (elapsed p) g.warps) gs

theorem no_debt {p : Setup} {s : State} (h : finished p s = true) :
    remaining p s.groups = 0 := by
  simp only [finished, Array.all_eq_true, Bool.and_eq_true, beq_iff_eq] at h
  apply tab_zero
  intro i hi
  have hz : tab (debts p) s.groups[i].warps = 0 := by
    apply tab_zero
    intro j hj
    unfold debts left
    rw [((h i hi).2 j hj).2, List.drop_eq_nil_of_le (by simp)]
    rfl
  simp [loadOf,hz]

variable {p : Setup} {s last : State} {e : Choice} {now : Bool}

def chosen (s : State) (e : Choice) := s.groups[e.sm]!
def warp (s : State) (e : Choice) := (chosen s e).warps[e.warp]!
def ops (p : Setup) (s : State) (e : Choice) := p.paths[(warp s e).path]!
def instr (p : Setup) (s : State) (e : Choice) := (ops p s e)[(warp s e).pc]!

set_option maxHeartbeats 700000 in
theorem authorized (h : admitted now p s e = true) :
    e.sm < s.groups.size ∧ e.warp < (chosen s e).warps.size ∧
    (warp s e).path < p.paths.size ∧ (warp s e).pc < (ops p s e).size ∧
    (warp s e).readyAt ≤ e.tick := by
  unfold admitted at h
  by_cases a : e.sm < s.groups.size
  case neg => simp [Id.run,pure,Array.getElem?_eq_none (Nat.le_of_not_lt a)] at h
  refine ⟨a,?_⟩
  have ha : s.groups[e.sm]? = some (chosen s e) := by simp [chosen,a]
  simp only [ha] at h
  by_cases b : e.warp < (chosen s e).warps.size
  case neg => simp [Id.run,pure,Array.getElem?_eq_none (Nat.le_of_not_lt b)] at h
  refine ⟨b,?_⟩
  have hb : (chosen s e).warps[e.warp]? = some (warp s e) := by simp [warp,b]
  simp only [hb] at h
  by_cases c : (warp s e).path < p.paths.size
  case neg => simp [Id.run,pure,Array.getElem?_eq_none (Nat.le_of_not_lt c)] at h
  refine ⟨c,?_⟩
  have hc : p.paths[(warp s e).path]? = some (ops p s e) := by simp [ops,c]
  simp only [hc] at h
  by_cases d : (warp s e).pc < (ops p s e).size
  case neg => simp [Id.run,pure,Array.getElem?_eq_none (Nat.le_of_not_lt d)] at h
  refine ⟨d,?_⟩
  apply Nat.le_of_not_gt
  intro hh
  simp [d,hh,Id.run,pure] at h

theorem waits (xs : List Slot) (x : Nat) (g : Gates) :
    x ≤ xs.foldl (fun d k => max d (get g k)) x := by
  induction xs generalizing x with
  | nil => exact Nat.le_refl _
  | cons y ys ih => exact Nat.le_trans (Nat.le_max_left _ _) (ih _)

theorem holds (gs : Gates) (m : Nat) (a : Array Instr) (t : Nat) :
    t ≤ if h : m < a.size then
      a[m].ctrl.waitMask.foldl (fun d k => max d (get gs k)) t else t := by
  split
  · apply waits
  · exact Nat.le_refl _

set_option maxHeartbeats 4000000 in
set_option maxRecDepth 8000 in
theorem single (p : Setup) (s : State) (e : Choice) (nb : (instr p s e).kind ≠ .barrier) :
    ∃ (g : Group) (w : Warp),
      (commit p s e).groups = s.groups.set! e.sm g ∧
      g.copies = (chosen s e).copies ∧
      g.warps = (chosen s e).warps.set! e.warp w ∧
      w.path = (warp s e).path ∧ w.pc = (warp s e).pc+1 ∧
      e.tick + gap (instr p s e) ≤ w.readyAt := by
  unfold instr ops warp chosen at *
  cases hk : p.paths[s.groups[e.sm]!.warps[e.warp]!.path]![s.groups[e.sm]!.warps[e.warp]!.pc]!.kind <;>
    try contradiction
  all_goals
    simp only [commit, hk, Id.run,Bind.bind,pure]
    refine ⟨_, _, rfl, rfl, rfl, rfl, rfl, ?_⟩
    apply holds

/-- Boolean certificate. Every external request has at least b ticks of
    mandatory control gaps before it, even on an otherwise idle SM. -/
def check (p : Setup) (b : Nat) : Bool :=
  p.paths.all fun a => (List.range a.size).all fun n =>
    !(a[n]!.kind == .barrier) && (volume a[n]! == 0 || b ≤ prior a n)

theorem reveal {b : Nat} (h : check p b = true)
    (g : admitted now p s e = true) :
    (instr p s e).kind ≠ .barrier ∧
      (volume (instr p s e) = 0 ∨ b ≤ prior (ops p s e) (warp s e).pc) := by
  obtain ⟨_,_,hp,hn,_⟩ := authorized g
  simp only [check, Array.all_eq_true,List.all_eq_true,List.mem_range,
    Bool.and_eq_true,Bool.or_eq_true, Bool.not_eq_true',decide_eq_true_eq,beq_iff_eq] at h
  unfold ops at hn
  unfold instr ops
  rw [getElem!_pos p.paths _ hp] at hn ⊢
  obtain ⟨nn,u⟩ := h _ hp _ hn
  refine ⟨?_,u⟩
  intro he
  rw [he] at nn
  contradiction

theorem emitted (p : Setup) (s : State) (e : Choice) :
    demand p s e = volume (instr p s e) * (chosen s e).copies := by
  unfold demand instr ops warp chosen volume
  split <;> simp_all

theorem invariant {b : Nat} (ok : check p b = true) (t : timed p s.groups)
    (h : admitted now p s e = true) :
    timed p (commit p s e).groups ∧
    remaining p (commit p s e).groups + demand p s e = remaining p s.groups ∧
    (demand p s e = 0 ∨ b ≤ e.tick) := by
  obtain ⟨a,c,_,n,ready⟩ := authorized h
  obtain ⟨nb,delay⟩ := reveal ok h
  obtain ⟨g,w,hg,cp,hw,way,advance,rest⟩ := single p s e nb
  have old : every (elapsed p) (chosen s e).warps := by
    simpa only [chosen,getElem!_pos s.groups e.sm a] using t _ a
  have bound : prior (ops p s e) (warp s e).pc ≤ e.tick := by
    apply Nat.le_trans _ ready
    simpa only [ops,warp,elapsed,getElem!_pos (chosen s e).warps e.warp c] using old _ c
  rw [hg,emitted]
  refine ⟨?_,?_,?_⟩
  · apply keep a t
    rw [hw]
    apply keep c old
    unfold elapsed
    rw [way,advance]
    change prior (ops p s e) ((warp s e).pc+1) ≤ _
    rw [before_step n]
    exact Nat.le_trans (Nat.add_le_add_right bound _) rest
  · have gs := tab_set a (loadOf p) g
    have ws := tab_set c (debts p) w
    have step : debts p (warp s e) = volume (instr p s e) + debts p w := by
      unfold debts
      rw [way,advance]
      exact after_step n
    change _ + debts p (warp s e) = _ at ws
    rw [step] at ws
    have wt : tab (debts p) g.warps + volume (instr p s e) =
        tab (debts p) (chosen s e).warps := by rw [hw]; omega
    have rel : loadOf p g + volume (instr p s e) * (chosen s e).copies =
        loadOf p (chosen s e) := by
      unfold loadOf
      rw [cp, ← Nat.add_mul,wt]
    change remaining p _ + loadOf p (chosen s e) = remaining p _ + loadOf p g at gs
    omega
  · exact delay.imp (by intro he; rw [he,Nat.zero_mul]) (fun hb => Nat.le_trans hb bound)

def delayed (p : Setup) (b : Nat) (s : State) :=
  s.externalBytes = 0 ∨ b*p.chip.rate + s.externalBytes*p.chip.khz ≤ s.link

theorem wait_in_link {b : Nat} (on : p.streaming = true)
    (d : delayed p b s) (arrival : demand p s e = 0 ∨ b ≤ e.tick) :
    delayed p b (commit p s e) := by
  unfold delayed at *
  rw [byte_update,link_update,Nat.add_mul]
  by_cases positive : demand p s e > 0
  · have early := Nat.mul_le_mul_right p.chip.rate
        (arrival.resolve_left (Nat.ne_of_gt positive))
    simp only [on,decide_eq_true positive,Bool.and_self,ite_true,reserve]
    right
    rcases d with hz | h
    · rw [hz,Nat.zero_mul]
      omega
    · omega
  · have zero := Nat.eq_zero_of_not_pos positive
    simpa [zero] using d

def accounted (p : Setup) (b bytes : Nat) (s : State) :=
  timed p s.groups ∧ remaining p s.groups + s.externalBytes = bytes ∧
  served p.chip s ∧ delayed p b s

theorem steps {b totalBytes : Nat} {xs : List Choice}
    (on : p.streaming = true) (rate : 0 < p.chip.rate) (ok : check p b = true)
    (start : accounted p b totalBytes s) (h : Legal now p s xs last) :
    accounted p b totalBytes last := by
  induction h with
  | nil => exact start
  | @cons s c _ _ allow _ ih =>
    obtain ⟨tm,sum,sv,lt⟩ := start
    obtain ⟨tm',sum',launch⟩ := invariant ok tm allow
    apply ih
    refine ⟨tm',?_,conserves p s c on rate sv,wait_in_link on lt launch⟩
    rw [byte_update]
    omega

theorem bound {b : Nat} {gs : Array Group} (on : p.streaming = true)
    (rate : 0 < p.chip.rate) (ok : check p b = true)
    (start : timed p gs) (moves : 0 < remaining p gs) :
    minimal now p {groups := gs} (b + p.chip.linkTime (remaining p gs)) := by
  intro xs f valid done
  have init : accounted p b (remaining p gs) {groups := gs} :=
    ⟨start,rfl,initial _ _,Or.inl rfl⟩
  obtain ⟨_,sum,sv,d⟩ := steps on rate ok init valid
  rw [no_debt done,Nat.zero_add] at sum
  have req := Nat.lt_of_lt_of_eq moves sum.symm
  have atEnd := Nat.le_trans (d.resolve_left (Nat.ne_of_gt req)) sv.2
  have begin : b ≤ f.drain := by
    apply Nat.le_of_mul_le_mul_right _ rate
    omega
  have room := Nat.sub_add_cancel begin
  have rest : p.chip.linkTime f.externalBytes ≤ f.drain-b := by
    apply (enough rate _ _).mpr
    have split := congrArg (fun n => n*p.chip.rate) room
    rw [Nat.add_mul] at split
    omega
  unfold cost
  rw [← sum]
  omega

#print axioms bound
end Fabric.Supply

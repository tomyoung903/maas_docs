import Supply

/-!
Tighten the first-request bound with two local conditions.
A following use of the same modeled unit must wait for its release.
A following scoreboard wait observes the producer's local completion.
No external latency or delay constants enter either calculation.
-/
namespace Fabric.Chain
open Audit Issue Supply
variable {p : Setup} {s last : State} {e : Choice} {now : Bool}

def same (a b : Instr) :=
  a.pipe < 8 && a.pipe == b.pipe && a.bytes == 0 && b.bytes == 0

def waitsFor (a b : Instr) :=
  a.ctrl.readSlot.isNone &&
    match a.ctrl.writeSlot with
    | none => false
    | some k => b.ctrl.waitMask.contains k

def separation (a : Array Instr) (n : Nat) :=
  if hk : n+1 < a.size then
    let i := a[n]!
    let j := a[n+1]
    if same i j || waitsFor i j then max (gap i) i.work else gap i
  else gap a[n]!

def span (a : Array Instr) : Nat → Nat
  | 0 => 0
  | n+1 => span a n + separation a n

def entry (f : Array Nat) (a : Array Instr) (pc k : Nat) :=
  if hk : pc < a.size then f[(a[pc]).resource (k%4)]?.getD 0 else 0

def safe (p : Setup) (f : Array Nat) (i : Nat) (w : Warp) :=
  span p.paths[w.path]! w.pc ≤ max w.readyAt (entry f p.paths[w.path]! w.pc i)

def live (p : Setup) (g : Group) :=
  37 ≤ g.fabric.size ∧ ∀ i (h : i < g.warps.size), safe p g.fabric i g.warps[i]

def stage (p : Setup) (gs : Array Group) := every (live p) gs

def index (p : Setup) (s : State) (e : Choice) := (instr p s e).resource (e.warp%4)

set_option maxHeartbeats 700000 in
theorem clear (h : admitted now p s e = true) :
    (chosen s e).fabric[index p s e]! ≤ e.tick := by
  obtain ⟨a,b,c,d,_⟩ := authorized h
  have ha : s.groups[e.sm]? = some (chosen s e) := by simp [chosen,a]
  have hb : (chosen s e).warps[e.warp]? = some (warp s e) := by simp [warp,b]
  have hc : p.paths[(warp s e).path]? = some (ops p s e) := by simp [ops,c]
  have hd : (ops p s e)[(warp s e).pc]? = some (instr p s e) := by simp [instr,d]
  apply Nat.le_of_not_gt
  intro hh
  unfold index at hh
  simp only [admitted,ha,hb,hc,hd,Id.run,pure,decide_eq_true hh,Bool.or_true,ite_true] at h
  split at h <;> contradiction

theorem slot (g : Gates) (k : Slot) (t d : Nat) :
    t+d ≤ get (mark t g ⟨k,d⟩) k := by
  rcases k with ⟨k,h⟩
  have hs : k=0 ∨ k=1 ∨ k=2 ∨ k=3 ∨ k=4 ∨ k=5 := by omega
  rcases hs with h | h | h | h | h | h <;> subst k <;> simp [Issue.get,mark] <;> omega

theorem wait_slot (g : Gates) (x : Nat) (k : Slot) (xs : List Slot) (h : k ∈ xs) :
    get g k ≤ xs.foldl (fun d z => max d (get g z)) x := by
  induction xs generalizing x with
  | nil => contradiction
  | cons a l ih =>
    rcases List.mem_cons.mp h with rfl | hl
    · exact Nat.le_trans (Nat.le_max_right _ _) (waits l _ g)
    · exact ih _ hl

def raised (j : Instr) (before : Gates) (t stop : Nat) :=
  (Control.release j.ctrl.writeSlot (stop-t) ++
    Control.release j.ctrl.readSlot j.work).foldl (mark t) before

theorem blocked (j u : Instr) (g : Gates) (t fin x : Nat)
    (h : waitsFor j u = true) (own : t+j.work ≤ fin) :
    t+j.work ≤ u.ctrl.waitMask.foldl
      (fun d z => max d (get (raised j g t fin) z)) x := by
  cases hr : j.ctrl.readSlot <;> cases hw : j.ctrl.writeSlot <;>
    simp [waitsFor,hr,hw] at h
  rename_i k
  apply Nat.le_trans _ (wait_slot _ _ k _ h)
  simp only [raised,hr,hw,Control.release,List.append_nil,List.foldl_cons,List.foldl_nil]
  exact Nat.le_trans (by omega : t+j.work ≤ t+(fin-t)) (slot g k t (fin-t))

def released (a : Array Instr) (n : Nat) (g : Gates) (base : Nat) :=
  if h : n+1 < a.size then
    a[n+1].ctrl.waitMask.foldl (fun d z => max d (get g z)) base else base

def nextTick (a : Array Instr) (n : Nat) (g : Gates) (t fin : Nat) :=
  released a n (raised a[n]! g t fin) (t + gap a[n]!)

def booked (f : Array Nat) (a : Array Instr) (n k t : Nat) :=
  f.set! (a[n]!.resource (k%4)) (t+a[n]!.work)

theorem match_unit (j u : Instr) (k : Nat) (h : same j u = true) :
    j.resource (k%4) = u.resource (k%4) ∧ j.resource (k%4) < 37 := by
  simp [same] at h
  obtain ⟨⟨⟨a,b⟩,c⟩,d⟩ := h
  have x : j.pipe ≠ 8 := by omega
  simp [Instr.resource,← b,c,d,x]
  omega

theorem reused (a : Array Instr) (n k t : Nat) (f : Array Nat)
    (size : 37 ≤ f.size) (good : n+1 < a.size) (share : same a[n]! a[n+1] = true) :
    entry (booked f a n k t) a (n+1) k = t+a[n]!.work := by
  obtain ⟨eq,range⟩ := match_unit _ _ k share
  have yes := Nat.lt_of_lt_of_le range size
  unfold entry booked
  rw [dite_eq_left good,← eq]
  simp [Array.set!_eq_setIfInBounds,Array.setIfInBounds,yes]

theorem next_safe (a : Array Instr) (n k t fin : Nat) (f : Array Nat) (g : Gates)
    (size : 37 ≤ f.size) (start : span a n ≤ t) (stop : t+a[n]!.work ≤ fin) :
    span a (n+1) ≤ max (nextTick a n g t fin) (entry (booked f a n k t) a (n+1) k) := by
  have minReady : t + gap a[n]! ≤ nextTick a n g t fin :=
    holds _ _ _ _
  rw [span,separation]
  split
  next h =>
    simp only
    split
    next need =>
      cases Bool.or_eq_true _ _ |>.mp need with
      | inl sh =>
        rw [reused a n k t f size h sh]
        omega
      | inr wh =>
        have r : t+a[n]!.work ≤ nextTick a n g t fin := by
          unfold nextTick released
          rw [dite_eq_left h]
          exact blocked _ _ _ _ _ _ wh stop
        omega
    · omega
  · omega

def finishAt (p : Setup) (s : State) (e : Choice) :=
  if p.streaming && decide (demand p s e > 0) then
    max (localEnd p s e) (ceilD (commit p s e).link p.chip.rate)
  else localEnd p s e

set_option maxHeartbeats 4000000 in
set_option maxRecDepth 8000 in
theorem record (p : Setup) (s : State) (e : Choice) (nb : (instr p s e).kind ≠ .barrier) :
    ∃ (g : Group) (w : Warp),
      (commit p s e).groups = s.groups.set! e.sm g ∧
      g.fabric = booked (chosen s e).fabric (ops p s e) (warp s e).pc e.warp e.tick ∧
      g.warps = (chosen s e).warps.set! e.warp w ∧
      w.path = (warp s e).path ∧ w.pc = (warp s e).pc+1 ∧
      w.readyAt = nextTick (ops p s e) (warp s e).pc (warp s e).signals e.tick
        (finishAt p s e) := by
  unfold finishAt
  rw [link_update]
  unfold instr ops warp chosen at *
  cases hk : p.paths[s.groups[e.sm]!.warps[e.warp]!.path]![s.groups[e.sm]!.warps[e.warp]!.pc]!.kind <;>
    try contradiction
  all_goals
    simp only [commit, hk, Id.run,Bind.bind,pure]
    exact ⟨_, _, rfl, rfl, rfl, rfl, rfl, rfl⟩

theorem rising (f : Array Nat) (k t i : Nat) (before : f[k]! ≤ t) :
    f[i]?.getD 0 ≤ (f.set! k t)[i]?.getD 0 := by
  rw [Array.set!_eq_setIfInBounds,Array.setIfInBounds]
  by_cases a : k < f.size
  · rw [dite_eq_left a]
    by_cases b : k = i
    · subst i
      simpa [a] using before
    · simp [b]
  · rw [dite_eq_right a]
    exact Nat.le_refl _

theorem advance_live {g : Group} {w : Warp} {f : Array Nat} {k i t : Nat}
    (a : live p g) (b : i < g.warps.size) (h : f = g.fabric.set! k t)
    (openAt : g.fabric[k]! ≤ t) (moved : safe p f i w) :
    37 ≤ f.size ∧ ∀ j (o : j < (g.warps.set! i w).size), safe p f j (g.warps.set! i w)[j] := by
  constructor
  · simpa [h] using a.1
  · rw [Array.set!_eq_setIfInBounds,Array.setIfInBounds,dite_eq_left b]
    intro j n
    rw [Array.getElem_set]
    split
    next ij => subst j; exact moved
    next ij =>
      have nj : j < g.warps.size := by simpa using n
      apply Nat.le_trans (a.2 j nj)
      refine Nat.max_le.mpr ⟨Nat.le_max_left _ _, Nat.le_trans ?_ (Nat.le_max_right _ _)⟩
      unfold entry
      subst f
      split
      · exact rising _ _ _ _ openAt
      · exact Nat.le_refl _

theorem under (ok : Supply.check p 0 = true) (t : stage p s.groups)
    (h : admitted now p s e = true) :
    stage p (commit p s e).groups ∧ span (ops p s e) (warp s e).pc ≤ e.tick := by
  obtain ⟨a,c,_,n,ready⟩ := authorized h
  have allow := clear h
  have nb := (reveal ok h).1
  obtain ⟨g,w,hg,fg,hw,way,advance,rest⟩ := record p s e nb
  have old : live p (chosen s e) := by
    simpa only [chosen,getElem!_pos s.groups e.sm a] using t _ a
  have safeBefore : safe p (chosen s e).fabric e.warp (warp s e) := by
    simpa only [warp,getElem!_pos (chosen s e).warps e.warp c] using old.2 _ c
  have start : span (ops p s e) (warp s e).pc ≤ e.tick := by
    apply Nat.le_trans safeBefore
    refine Nat.max_le.mpr ⟨ready,?_⟩
    change entry (chosen s e).fabric (ops p s e) (warp s e).pc e.warp ≤ _
    unfold entry
    rw [dite_eq_left n]
    unfold index instr at allow
    rw [getElem!_pos (ops p s e) (warp s e).pc n] at allow
    by_cases r : (ops p s e)[(warp s e).pc].resource (e.warp%4) < (chosen s e).fabric.size
    · simpa [r] using allow
    · simp [Array.getElem?_eq_none (Nat.le_of_not_lt r)]
  refine ⟨?_,start⟩
  rw [hg]
  apply keep a t
  unfold live
  rw [hw]
  unfold booked at fg
  apply advance_live old c fg (Nat.le_trans allow (Nat.le_add_right _ _))
  unfold safe
  rw [way,advance,rest,fg]
  apply next_safe _ _ _ _ _ _ _ old.1 start
  change localEnd p s e ≤ finishAt p s e
  unfold finishAt
  split <;> omega

def checkSpan (p : Setup) (b : Nat) : Bool :=
  p.paths.all fun a => (List.range a.size).all fun n =>
    (volume a[n]! == 0 || b ≤ span a n)

theorem first {b : Nat} (ok : checkSpan p b = true)
    (h : admitted now p s e = true) :
    volume (instr p s e) = 0 ∨ b ≤ span (ops p s e) (warp s e).pc := by
  obtain ⟨_,_,hp,hn,_⟩ := authorized h
  simp only [checkSpan, Array.all_eq_true,List.all_eq_true,List.mem_range,
    Bool.or_eq_true,decide_eq_true_eq,beq_iff_eq] at ok
  unfold ops at hn
  unfold instr ops
  rw [getElem!_pos p.paths (warp s e).path hp] at hn ⊢
  exact ok _ hp _ hn

theorem span_steps {b : Nat} {xs : List Choice}
    (on : p.streaming = true) (ok : Supply.check p 0 = true)
    (inspect : checkSpan p b = true) (liveNow : stage p s.groups) (d : delayed p b s)
    (h : Legal now p s xs last) : delayed p b last := by
  induction h with
  | nil => exact d
  | @cons s c _ _ valid _ ih =>
    obtain ⟨moved,lt⟩ := under ok liveNow valid
    apply ih moved
    apply wait_in_link on d
    rw [emitted]
    exact (first inspect valid).imp (by intro he; rw [he,Nat.zero_mul]) (fun hb => Nat.le_trans hb lt)

theorem from_zero {gs : Array Group}
    (h : (gs.all fun g => decide (37 ≤ g.fabric.size) &&
       (g.warps.all fun w => w.pc == 0)) = true) :
    timed p gs ∧ stage p gs := by
  simp only [Array.all_eq_true,Bool.and_eq_true,decide_eq_true_eq,beq_iff_eq] at h
  constructor
  · intro i a j b
    unfold elapsed
    rw [(h _ a).2 _ b]
    simp [prior]
  · intro i a
    refine ⟨(h _ a).1,?_⟩
    intro j b
    unfold safe
    rw [(h _ a).2 _ b]
    simp [span]

theorem bound {b : Nat} {gs : Array Group} (on : p.streaming = true)
    (rate : 0 < p.chip.rate) (ok : Supply.check p 0 = true)
    (inspect : checkSpan p b = true)
    (start : timed p gs ∧ stage p gs) (moves : 0 < remaining p gs) :
    minimal now p {groups := gs} (b + p.chip.linkTime (remaining p gs)) := by
  intro xs f valid done
  have init : accounted p 0 (remaining p gs) {groups := gs} :=
    ⟨start.1,rfl,initial _ _,Or.inl rfl⟩
  obtain ⟨_,sum,sv,_⟩ := steps on rate ok init valid
  have d := span_steps on ok inspect start.2 (Or.inl rfl) valid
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
end Fabric.Chain

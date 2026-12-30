import LiveSearch
namespace Fabric.Live
open Audit Supply Response ReturnPath
variable {p : Setup} {s t : State} {e : Choice} {now : Bool} {lo hi d : Nat}

set_option maxHeartbeats 1500000 in
theorem initialArr (a : e.sm < s.groups.size) (ok : Limit.ordinary (instr p s e) = true) :
    (commit p s e).groups[e.sm]!.arrivals = (chosen s e).arrivals := by
  suffices ∃ g : Group, (commit p s e).groups = s.groups.set! e.sm g ∧ g.arrivals = (chosen s e).arrivals by
    obtain ⟨g,eq,x⟩ := this
    rw [eq,selected a,x]
  unfold Limit.ordinary instr ops warp chosen at ok
  cases hk : p.paths[s.groups[e.sm]!.warps[e.warp]!.path]![s.groups[e.sm]!.warps[e.warp]!.pc]!.kind <;>
    rw [hk] at ok <;> try contradiction
  all_goals simp only [commit,hk,Id.run,pure,Bind.bind]; exact ⟨_,rfl,rfl⟩

theorem arrivals {g : Group} {w : Warp} (a : e.sm < s.groups.size)
    (b : e.warp < (chosen s e).warps.size) (ok : Limit.ordinary (instr p s e) = true)
    (u : Update p s e d g w) : g.arrivals = (chosen s e).arrivals := by
  obtain ⟨v,x,hg,_,_,hw,_⟩ := Bill.record p s e ok
  have old := initialArr a ok
  rw [hg,selected a] at old
  have y := u.groups
  rw [shape a b ok hg hw d] at y
  have atGroup := congrArg (fun (l : Array Group) => l[e.sm]!.arrivals) y
  simp only [selected a] at atGroup
  exact atGroup.symm.trans old

def remainingOps (p : Setup) (w : Warp) := p.paths[w.path]!.size - w.pc
def todo (p : Setup) (g : Group) := tab (remainingOps p) g.warps
def count (p : Setup) (s : State) := tab (todo p) s.groups

theorem step (valid : Bill.valid p = true) (ok : safe p s) (h : admitted now p s e = true)
    (d : Nat) : safe p (progress p s e d) ∧ count p (progress p s e d)+1 = count p s := by
  obtain ⟨a,b,c,j,_⟩ := authorized h
  obtain ⟨g,w,u⟩ := obtain_update valid h d
  obtain ⟨pc,path,free,_⟩ := sameData p s e d w
  have atPc := pc.trans u.pc
  have atPath := path.trans u.path
  have origin : held p (chosen s e) := by simpa [chosen,a] using ok _ a
  have halt := arrivals a b (Bill.standard valid _ c _ j).1 u
  have wr := u.warps
  unfold safe count
  rw [u.groups]
  generalize postpone p s e w d = v at wr atPc atPath free
  constructor
  · apply keep a ok
    unfold held
    rw [halt,wr]
    refine ⟨keep b origin.1 ?_,origin.2⟩
    unfold good
    rw [atPc,atPath,free,u.free]
    exact ⟨c,rfl,j⟩
  · have x := tab_set a (todo p) g
    have y := tab_set b (remainingOps p) v
    have less : remainingOps p v + 1 = remainingOps p (warp s e) := by
      unfold remainingOps
      rw [atPath,atPc]
      unfold ops at j
      omega
    change _ + remainingOps p (warp s e) = _ at y
    change _ + todo p (chosen s e) = _ at x
    have k : todo p g + 1 = todo p (chosen s e) := by
      unfold todo
      rw [wr]; omega
    omega

theorem zero (h : finished p s = true) : count p s = 0 := by
  simp only [finished, Array.all_eq_true, Bool.and_eq_true, beq_iff_eq] at h
  apply tab_zero
  intro i hi
  apply tab_zero
  intro j hj
  unfold remainingOps
  rw [((h i hi).2 j hj).2,Nat.sub_self]

theorem pick (valid : Bill.valid p = true) (ok : safe p s)
    (head : earliest p s = some e) : admitted now p s e = true := by
  have h := sound valid ok e head
  cases now
  · exact h
  · exact permitted h head

/-- A policy can nominate a different eligible grant. The default
    earliest choice is the fallback whenever this nomination is illegal. -/
abbrev Policy := State → Choice → Choice
abbrev Delay := State → Choice → Nat
def select (now : Bool) (p : Setup) (s : State) (choose : Policy) (best : Choice) :=
  if admitted now p s (choose s best) then choose s best else best

def run (now : Bool) (p : Setup) (choose : Policy) (lag : Delay) : Nat → State → State
  | 0, s => s
  | n+1, s =>
    match earliest p s with
    | none => s
    | some b =>
      let e := select now p s choose b
      run now p choose lag n (progress p s e (lag s e))

/-- With fuel equal to the number of remaining grouped instructions,
    the executable search and step always finish. There is no fairness
    or bounded-priority premise. Delays can vary with the full state. -/
theorem termination (valid : Bill.valid p = true) (ok : safe p s)
    (choose : Policy) (lag : Delay) (range : ∀ s e, lo ≤ lag s e ∧ lag s e ≤ hi)
    (n : Nat) (fuel : n = count p s) (now : Bool) :
    Trace now p lo hi s (run now p choose lag n s) ∧
      finished p (run now p choose lag n s) = true := by
  induction n generalizing s with
  | zero =>
    have endState : earliest p s = none := by
      cases h : earliest p s with
      | none => rfl
      | some e =>
        have k := (step valid ok (sound valid ok e h) 0).2
        omega
    exact ⟨.nil _,stuck valid ok endState⟩
  | succ n ih =>
    cases h : earliest p s with
    | none =>
      have q := zero (stuck valid ok h)
      omega
    | some b =>
      let e := select now p s choose b
      have accept : admitted now p s e = true := by
        unfold e select
        split
        · assumption
        · exact pick valid ok h
      obtain ⟨ok',bill⟩ := step valid ok accept (lag s e)
      have left : n = count p (progress p s e (lag s e)) := by omega
      obtain ⟨trace,done⟩ := ih ok' left
      rw [run,h]
      exact ⟨.cons accept (range _ _).1 (range _ _).2 trace,done⟩

theorem inherited (valid : Bill.valid p = true) (ok : safe p s)
    (h : Trace now p lo hi s t) : safe p t ∧ count p t ≤ count p s := by
  induction h with
  | nil => exact ⟨ok,Nat.le_refl _⟩
  | @cons s e d f h _ _ _ ih =>
    obtain ⟨o,n⟩ := step valid ok h d
    obtain ⟨hf,k⟩ := ih o
    exact ⟨hf,by omega⟩

theorem exists_run (valid : Bill.valid p = true) (ok : safe p s) (order : lo ≤ hi)
    (now : Bool) : ∃ t, Trace now p lo hi s t ∧ finished p t = true :=
  ⟨_,termination valid ok (fun _ e => e) (fun _ _ => lo)
    (fun _ _ => ⟨Nat.le_refl _,order⟩) _ rfl now⟩

theorem complete {gs : Array Group} (valid : Bill.valid p = true)
    (ok : safe p {groups := gs}) (order : lo ≤ hi) (now : Bool) :
    ∃ n, completes now p gs lo hi n := by
  obtain ⟨t,h,f⟩ := exists_run valid ok order now
  exact ⟨_,t,h,f,rfl⟩

#print axioms termination
#print axioms inherited
#print axioms complete
end Fabric.Live

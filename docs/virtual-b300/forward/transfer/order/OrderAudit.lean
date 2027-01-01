import TimingTrap

/-! Check order mistakes in the eight unchanged settings. The cumulative
count is over directed same-board, same-grid comparisons, not independent
trials. Ties in the estimated time count as failing a required strict order. -/
namespace RankStudy.Baseline
open SmallGrid ChoiceStudy
set_option maxHeartbeats 3000000
set_option maxRecDepth 125000

def originalTime (a : Sample) (f : Setting) : Int :=
  match (suite .combined)[a.body]? with
  | none => 0
  | some x => x.test.base f.family + (shortClock x.profile a.n : Int)

theorem agreement {a : Sample} {x : Index} (h : (suite .combined)[a.body]? = some x)
    (f : Setting) :
    ∃ r, book[x.slot f]? = some r ∧ r ∈ book ∧
      originalTime a f = (r.start : Int) + (shortClock r.shape a.n : Int) := by
  obtain ⟨r,i,m,z,_,k⟩ := ChoiceStudy.covered (List.mem_of_getElem? h) f
  refine ⟨r,i,m,?_⟩
  simp only [originalTime,h,z,k]

def errors (l : List Sample) (f : Setting) :=
  (comparisons l).countP (fun e => decide (originalTime e.1 f ≤ originalTime e.2 f))

def totals (l : List Sample) := settings.map (errors l)

set_option maxHeartbeats 260000000 in
theorem onA : (comparisons listA).length = 1598 ∧
    totals listA = [0,0,19,19,19,19,19,19] := by decide +kernel

set_option maxHeartbeats 260000000 in
theorem onB : (comparisons listB).length = 1593 ∧
    totals listB = [0,0,13,13,13,13,13,13] := by decide +kernel

def logTanh : List Edge := [(trial352,trial528),(trial356,trial532),
    (trial353,trial529),(trial354,trial530),(trial912,trial1088),
    (trial916,trial1092),(trial913,trial1089),(trial914,trial1090)]

def deltas (e : Edge) :=
  settings.map (fun f => originalTime e.1 f - originalTime e.2 f)

def reversal (e : Edge) :=
  hasSample panel e.1 && hasSample panel e.2 && usable e.1 e.2 &&
  decide (e.1.body = 94 ∧ e.2.body = 103 ∧
    deltas e = [116,116,-4,-4,-4,-19,-4,-4])

theorem reversalCheck : logTanh.length = 8 ∧ logTanh.all reversal = true := by decide +kernel

#print axioms agreement
#print axioms onA
#print axioms onB
#print axioms reversalCheck
end RankStudy.Baseline

import Realized
/-!
For this instruction stream, every complete grid is timed exactly
by its store issue times. This also holds away from the two extrema.
All 21/22 assignments, both register delays, both grid sizes, every
permitted choice of read destinations and tie order are covered.
The loads still determine which stores can issue and when.
-/
namespace Inversion.Placement
open Pulse
set_option maxHeartbeats 3000000
set_option maxRecDepth 32768

def meets (W : Stream) (T : Nat) :=
  ∀ t, t < 3408 → withinTime T t (tail t W)

def lateStores (g : Group) :=
  mass g.vals g.outs 0 ≤ 18944 ∧
  mass g.vals g.outs 961 ≤ 12136 ∧
  tail 1381 g.vals = 0 ∧ tail 3408 g.outs = 0 ∧ g.doneAt ≤ 3559 ∧
  ∃ a, a < 3408 ∧ 0 < tail a g.outs ∧
    3559 ≤ round (a*den+L+tail a g.outs*H)

theorem tailTest {g : Group} {p : Agenda} {allow : Bool}
    (history : lateStores g) (hp : matchesAt allow g.vals g.outs p)
    (T : Nat) :
    finish p 3408 g.doneAt ≤ T ↔ meets g.outs T := by
  obtain ⟨initial,mid,readStop,writeStop,drained,a,xa,wa,long⟩ := history
  have prior := tailLower (p:=p) (Nat.le_of_lt xa) (fun t => (hp t).2.1) writeStop wa
  constructor
  · intro fin
    have endTime := (ceilTest _ _).mp (Nat.le_trans (Nat.le_max_right _ _) fin)
    have bottom := Nat.le_trans long ((ceilTest _ _).mpr (Nat.le_trans prior endTime))
    intro t ht
    by_cases w : 0 < tail t g.outs
    · exact Nat.le_trans (tailLower (p:=p) (Nat.le_of_lt ht)
        (fun t => (hp t).2.1) writeStop w) endTime
    · unfold withinTime den L H
      omega
  · intro stores
    have bottom := Nat.le_trans long ((ceilTest _ _).mpr (stores a xa))
    apply upperCost hp (Nat.le_trans drained bottom) (by decide)
    intro t ht
    by_cases e : t < 961
    · have b := Nat.le_trans (falling g.vals g.outs (Nat.zero_le t)) initial
      unfold withinTime den L H
      omega
    by_cases u : t < 1381
    · have b := Nat.le_trans (falling g.vals g.outs (show 961 ≤ t by omega)) mid
      unfold withinTime den L H
      omega
    · have z := earlier g.vals (show 1381 ≤ t by omega)
      have e : tail t g.vals = 0 := by omega
      simp only [mass,e,Nat.zero_add]
      exact stores t ht

def earlyLimits (x : Samples) (r : Nat) (a : Limits) :=
  let u := core a.start r x
  let v := anySize a.start r x
  let z := blend u v
  z.high 0 ≤ 18944 ∧ z.high 961 ≤ 12136 ∧ z.untilRead ≤ 1381 ∧
    max u.lastWork v.lastWork ≤ 3559 ∧ a.count*16 = 3408 ∧
    a.start < 3408 ∧ 0 < a.stores ∧ 3559 ≤ round (a.start*den+L+a.stores*H)

theorem compileLimits {x : Samples} {r n : Nat} {q : Config} {a : Limits}
    (rel : represents x q.latency) (hn : fits n) (cert : validFor x r q a)
    (extra : earlyLimits x r a) (width : q.width = 16) (f : Choice) :
    lateStores (completeGrid n q.latency f) := by
  have conf := universal rel hn cert f
  have sel := enroll rel cert.1 hn a.start f
  have grid := mergeSizes (u:=core a.start r x) (v:=anySize a.start r x) rfl rfl sel.1 sel.2
  let g := completeGrid n q.latency f
  obtain ⟨i,m,rmax,work,len,sa,ct,long⟩ := extra
  have z : ∀ t ∈ g.outs, t < 3408 := by
    have h := conf.2.2.1
    rw [width,len] at h
    exact h
  have anchor : a.stores ≤ tail a.start g.outs :=
    Nat.le_trans cert.2.1 grid.2.1
  have high : tail 1381 g.vals ≤ 0 :=
    Nat.le_trans (earlier _ rmax) (Nat.le_of_eq grid.1.2.2)
  refine ⟨Nat.le_trans (grid.1.1 0) i,Nat.le_trans (grid.1.1 961) m,
    Nat.eq_zero_of_le_zero high,(zeroEnd _ _).mpr z,Nat.le_trans grid.2.2.1 work,
    a.start,sa,Nat.lt_of_lt_of_le ct anchor,?_⟩
  have bigger := Nat.add_le_add_left (Nat.mul_le_mul_right H anchor) (a.start*den+L)
  apply Nat.le_trans long
  exact (ceilTest _ _).mpr (Nat.le_trans bigger ((ceilTest _ _).mp (Nat.le_refl _)))

def selectedPlan (q : Config) := q = plan294 ∨ q = plan434

theorem everyAssignment {n : Nat} {q : Config} (hn : fits n) (model : selectedPlan q)
    (f : Choice) : lateStores (completeGrid n q.latency f) := by
  rcases model with h|h <;> subst q
  · have cap : earlyLimits samples294 961 limits294 := by
      unfold earlyLimits
      decide +kernel
    exact compileLimits (q:=plan294) (x:=samples294) (a:=limits294)
      realized294 hn arithmetic294 cap rfl f
  · have cap : earlyLimits samples434 1381 limits434 := by
      unfold earlyLimits
      decide +kernel
    exact compileLimits (q:=plan434) (x:=samples434) (a:=limits434)
      realized434 hn arithmetic434 cap rfl f

theorem clockFromStores {n : Nat} {q : Config} {f : Choice} {p : Agenda}
    (hn : fits n) (model : selectedPlan q) (hp : legal n q f p) (T : Nat) :
    duration n q f p 3408 ≤ T ↔ meets (completeGrid n q.latency f).outs T :=
  tailTest (everyAssignment hn model f) hp T

theorem noOrderEffect {n : Nat} {q : Config} {f : Choice} {p s : Agenda}
    (hn : fits n) (model : selectedPlan q) (hp : legal n q f p) (hs : legal n q f s) :
    duration n q f p 3408 = duration n q f s 3408 := by
  apply Nat.le_antisymm
  · exact (clockFromStores hn model hp _).mpr ((clockFromStores hn model hs _).mp (Nat.le_refl _))
  · exact (clockFromStores hn model hs _).mpr ((clockFromStores hn model hp _).mp (Nat.le_refl _))

#print axioms clockFromStores
#print axioms noOrderEffect
end Inversion.Placement

import PortRows
namespace PortClock
set_option maxRecDepth 30000
set_option maxHeartbeats 80000000

def rivals : List Matching := [
  [(0,4),(1,5),(2,7),(3,6)],
  [(0,4),(1,7),(2,5),(3,6)],
  [(0,7),(1,4),(2,5),(3,6)],
  [(0,2),(1,4),(3,6),(5,7)],
  [(0,2),(1,4),(3,7),(5,6)]]

theorem opponents : rivals.all (fun m => allPairs.contains m && m != striped) = true := by
  decide +kernel
theorem one_each : bank.all (fun r => decide (kills 15 rivals r ≤ 1)) = true := by
  decide +kernel
theorem needed (ys : List Sample) (source : ys ⊆ bank)
    (identified : live 15 ys allPairs = [striped]) : 5 ≤ ys.length := by
  apply minimum 15 rivals bank _ _ ys source identified
  · intro r hr
    exact of_decide_eq_true (List.all_eq_true.mp one_each r hr)
  · intro m hm
    have := List.all_eq_true.mp opponents m hm
    simpa using this

theorem enough : live 15 five allPairs = [striped] := by decide +kernel
theorem one_exact : live 0 [s7] allPairs = [striped] := by decide +kernel

def six : List Matching := [
  striped,
  [(0,5),(1,4),(2,6),(3,7)],
  [(0,6),(1,4),(2,5),(3,7)],
  [(0,7),(1,4),(2,5),(3,6)],
  [(0,7),(1,4),(2,6),(3,5)],
  [(0,7),(1,5),(2,6),(3,4)]]

theorem all_aligned : passes 0 bank striped = true := by decide +kernel
theorem cutoff : live 16 bank allPairs = six := by decide +kernel
theorem at_15 : live 15 bank allPairs = [striped] := by decide +kernel
theorem exact_64 : live 0 (bank.filter (·.n == 64)) allPairs = [striped] := by decide +kernel
theorem exact_192 : live 0 (bank.filter (·.n == 192)) allPairs = [striped] := by decide +kernel
theorem exact_320 : live 0 (bank.filter (·.n == 320)) allPairs = [striped] := by decide +kernel

theorem subset_five : five ⊆ bank := by
  have check : five.all (bank.contains ·) = true := by decide +kernel
  intro r hr
  simpa using List.all_eq_true.mp check r hr

theorem certificate : five ⊆ bank ∧ five.length = 5 ∧ live 15 five allPairs = [striped] :=
  ⟨subset_five,rfl,enough⟩

theorem one_of_four (f : Nat → Nat)
    (condition : ∀ i ∈ List.range 8, f i ∈ List.range 8 ∧ f i ≠ i ∧ f (f i) = i)
    (actual : ∀ r ∈ bank, ∀ i ∈ List.range 8, feasible 15 r (i,f i) = true) :
    ∀ i ∈ List.range 8, (i,f i) ∈ striped ∨ (f i,i) ∈ striped := by
  obtain ⟨m,hm,covered,consistent⟩ := complete f 4 (List.range 8)
    (by decide) (by decide) condition
  have passesAll : passes 15 bank m = true := by
    apply List.all_eq_true.mpr
    intro r hr
    apply List.all_eq_true.mpr
    rintro ⟨x,y⟩ hp
    obtain ⟨hx,hxy⟩ := consistent _ hp
    change y = f x at hxy
    rw [hxy]
    exact actual r hr x hx
  have h : m ∈ live 15 bank allPairs := List.mem_filter.mpr ⟨hm,passesAll⟩
  rw [at_15] at h
  have eq : m = striped := List.mem_singleton.mp h
  exact eq ▸ covered

def noTriple (r : Sample) : Bool :=
  (r.hi.foldl max 0) + 32 < (r.lo.foldl min 100000) + 6*r.n
theorem short : bank.all noTriple = true := by decide +kernel

theorem excludeThree {start stop lo hi n e : Nat} {ts : List Nat}
    (bound : hi + 32 < lo + 6*n) (radius : e ≤ 16)
    (a : lo ≤ start+e) (b : stop ≤ hi+e)
    (h : spaced stop (start+1) ts) (count : ts.length = 3*n) : False := by
  have := capacity a b h count
  omega

#print axioms certificate
#print axioms one_of_four
#print axioms short
#print axioms excludeThree

#print axioms needed
#print axioms enough
#print axioms cutoff
#print axioms at_15
#print axioms exact_64
end PortClock

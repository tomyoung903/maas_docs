import Retained
namespace Retained
open SectorLife.WarmClock

/-- Same-count histories may still have different measured times.
Find one integer in every intersection before using the small-set argument. -/
def readable (w : Case) (v : Book) :=
  decide (2 ≤ w.tags) && w.arms.all fun r =>
    decide (r.lo ≤ lookup r.need v ∧ lookup r.need v ≤ r.hi)
def consistent : List Case → List Book → Bool
  | [],[] => true
  | w::ws,v::vs => readable w v && consistent ws vs
  | _,_ => false

def restrict (selected : List Nat) (w : Case) : Case :=
  {w with arms := w.arms.filter (fun r => selected.contains r.need)}

/-- The middle pressure leaves one tag. A smaller pressure leaves at
least two, and a larger pressure leaves none. The same capacity works
for arbitrarily many targets. Equal pressures need the same price. -/
def extract (a b c k : Nat) := if k=0 then c else if k=1 then b else a

theorem invert {a b c T p : Nat} (x : a ≤ b) (y : b ≤ c) (t : 2 ≤ T)
    (hp : p = a ∨ p = b ∨ p = c) :
    extract a b c (key T (b+1) p) = p := by
  unfold extract key
  split
  · omega
  · split <;> omega

theorem selected {a b c : Nat} {pick : List Nat} (x : a ≤ b) (y : b ≤ c)
    (small : ∀ n ∈ pick, n=a ∨ n=b ∨ n=c)
    {w : Case} {v : Book} (ok : readable w v = true) :
    fits (restrict pick w) (b+1) 0 1 := by
  simp only [readable,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at ok
  refine ⟨fun k => lookup (extract a b c k) v,1,by decide,fun r hr => ?_⟩
  change r ∈ w.arms.filter _ at hr
  obtain ⟨mem,inc⟩ := List.mem_filter.mp hr
  have sel : r.need ∈ pick := by simpa using inc
  have bounds := ok.2 r mem
  refine ⟨_,bounds.1,bounds.2,?_⟩
  change near 0 1 1 (lookup (extract a b c (key w.tags (b+1) r.need)) v) _
  rw [invert x y ok.1 (small _ sel)]
  simp [near]

theorem selectAll {a b c : Nat} {pick : List Nat} (x : a ≤ b) (y : b ≤ c)
    (small : ∀ n ∈ pick, n=a ∨ n=b ∨ n=c)
    {ws : List Case} {vs : List Book} (ok : consistent ws vs = true) :
    accepts (ws.map (restrict pick)) (b+1) 0 1 := by
  induction ws generalizing vs with
  | nil => simp [accepts]
  | cons w xs ih =>
    cases vs with
    | nil => contradiction
    | cons v ys =>
      simp only [consistent,Bool.and_eq_true] at ok
      intro g hg
      rcases List.mem_cons.mp hg with rfl|tail
      · exact selected x y small ok.1
      · exact ih ok.2 _ tail

/-- The selected list may have any length. Only its set of pressure
values is restricted to the three given numbers, in any order. -/
theorem three {ws : List Case} {vs : List Book} (ok : consistent ws vs = true)
    (a b c : Nat) (pick : List Nat)
    (small : ∀ n ∈ pick, n=a ∨ n=b ∨ n=c) :
    ∃ cap, accepts (ws.map (restrict pick)) cap 0 1 := by
  let i := min a (min b c)
  let k := max a (max b c)
  let j := a+b+c-i-k
  have ix : i ≤ j := by unfold j i k;omega
  have kx : j ≤ k := by unfold j i k;omega
  refine ⟨j+1, selectAll ix kx ?_ ok⟩
  intro p hp
  have alt := small p hp
  unfold j i k;omega

#print axioms three
end Retained

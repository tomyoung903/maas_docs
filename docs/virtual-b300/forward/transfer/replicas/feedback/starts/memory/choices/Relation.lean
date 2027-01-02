import Std
/-! Two rule labels can agree if they can explain the same readings.
One rational clock per label. Independent offsets for the two programs.
All times use a common integer denominator. Conversion for an entry c
is 5*c*x/(48*z) ns, where 1 ≤ x/z ≤ 4/3. Noise is 32 ns.
-/
namespace Observations
set_option maxHeartbeats 4000000
abbrev Trace := Nat → Int
abbrev Readings := Nat → Int
abbrev Picks := List Nat

def good (x z : Int) := z ≤ x ∧ 3*x ≤ 4*z
def signal (a : Trace) (x : Int) (i : Nat) := (5*a i)*x
def Fit (a : Trace) (m : Picks) (x z : Int) (obs : Readings) :=
  ∃ off : Nat → Int, ∀ i ∈ m,
    signal a x i + off (i/12) ≤ obs i + 1536*z ∧
    obs i ≤ signal a x i + off (i/12) + 1536*z

def Clash (a b : Trace) (m : Picks) :=
  ∃ (x y z : Int) (obs : Readings), 0 < z ∧ good x z ∧ good y z ∧
    Fit a m x z obs ∧ Fit b m y z obs

def delta (a b : Trace) (x y : Int) (i : Nat) :=
  signal a x i - signal b y i

def Spread (a b : Trace) (m : Picks) (x y z : Int) :=
  ∀ i ∈ m, ∀ j ∈ m, i/12 = j/12 →
    delta a b x y i ≤ delta a b x y j + 6144*z

theorem necessary {a b : Trace} {m : Picks} {x y z : Int} {o : Readings}
    (f : Fit a m x z o) (g : Fit b m y z o) : Spread a b m x y z := by
  obtain ⟨u,ha⟩ := f
  obtain ⟨v,hb⟩ := g
  intro i hi j hj same
  have ai := ha i hi
  have aj := ha j hj
  have bi := hb i hi
  have bj := hb j hj
  rw [same] at ai bi
  unfold delta
  omega

-- Choose a center for every finite nonempty family of equal-radius
-- intervals whose endpoints overlap pairwise. Empty lists impose no cost.
theorem center (f : Nat → Int) (xs : Picks) (d : Int)
    (h : ∀ i ∈ xs, ∀ j ∈ xs, f i ≤ f j + 2*d) :
    ∃ u : Int, ∀ i ∈ xs, f i ≤ u+d ∧ u ≤ f i + d := by
  suffices cover : (∃ k ∈ xs, ∀ j ∈ xs, f k ≤ f j) ∨ xs=[] by
    rcases cover with ⟨k,hk,le⟩|rfl
    · refine ⟨f k + d,?_⟩
      intro j mem
      have := le j mem
      have := h j mem k hk
      omega
    · exact ⟨0,by simp⟩
  clear h
  induction xs with
  | nil => exact Or.inr rfl
  | cons i xs ih =>
    left
    rcases ih with ⟨k,hk,le⟩|rfl
    · by_cases hi : f i ≤ f k
      · refine ⟨i,by simp,?_⟩
        intro j mem
        rcases List.mem_cons.mp mem with rfl|jmem
        · omega
        · exact Int.le_trans hi (le j jmem)
      · refine ⟨k,List.mem_cons_of_mem i hk,?_⟩
        intro j mem
        rcases List.mem_cons.mp mem with rfl|jmem
        · omega
        · exact le j jmem
    · exact ⟨i,by simp,by simp⟩

theorem sufficient {a b : Trace} {m : Picks} {x y z : Int}
    (hs : Spread a b m x y z) :
    ∃ o, Fit a m x z o ∧ Fit b m y z o := by
  have pick : ∀ g : Nat, ∃ u : Int, ∀ i ∈ m, i/12=g →
      delta a b x y i ≤ u + 3072*z ∧ u ≤ delta a b x y i + 3072*z := by
    intro g
    let part := m.filter (fun i => decide (i/12=g))
    have ok : ∀ i ∈ part, ∀ j ∈ part, delta a b x y i ≤ delta a b x y j + 2*(3072*z) := by
      intro i mi j mj
      simp only [part,List.mem_filter,decide_eq_true_eq] at mi mj
      have := hs i mi.1 j mj.1 (mi.2.trans mj.2.symm)
      omega
    obtain ⟨u,h⟩ := center _ part _ ok
    refine ⟨u,fun i mem eq => ?_⟩
    exact h i (List.mem_filter.mpr ⟨mem,decide_eq_true eq⟩)
  let off (g : Nat) := Classical.choose (pick g)
  have choose (i : Nat) (p : i ∈ m) :
      signal a x i - signal b y i ≤ off (i/12) + 3072*z ∧
      off (i/12) ≤ signal a x i - signal b y i + 3072*z :=
    Classical.choose_spec (pick (i/12)) i p rfl
  let obs (i : Nat) := min (signal a x i) (signal b y i + off (i/12)) + 1536*z
  refine ⟨obs,⟨fun _ => 0,?_⟩,⟨off,?_⟩⟩
  · intro i mem
    have := choose i mem
    simp only [obs, Int.add_zero]
    omega
  · intro i mem
    have := choose i mem
    unfold obs
    omega

def Possible (a b : Trace) (m : Picks) :=
  ∃ x y z, 0 < z ∧ good x z ∧ good y z ∧ Spread a b m x y z

theorem criterion {a b : Trace} {m : Picks} :
    Clash a b m ↔ Possible a b m := by
  constructor
  · rintro ⟨x,y,z,o,hz,hx,hy,ha,hb⟩
    exact ⟨x,y,z,hz,hx,hy,necessary ha hb⟩
  · rintro ⟨x,y,z,hz,hx,hy,h⟩
    obtain ⟨o,ha,hb⟩ := sufficient h
    exact ⟨x,y,z,o,hz,hx,hy,ha,hb⟩

theorem restrict {a b : Trace} {m n : Picks} (h : Clash a b m) (sub : n ⊆ m) :
    Clash a b n := by
  obtain ⟨x,y,z,o,hz,hx,hy,⟨u,ha⟩,v,hb⟩ := h
  exact ⟨x,y,z,o,hz,hx,hy,⟨u,fun i hi => ha i (sub hi)⟩,v,fun i hi => hb i (sub hi)⟩

#print axioms necessary
#print axioms sufficient
#print axioms criterion
#print axioms restrict
end Observations

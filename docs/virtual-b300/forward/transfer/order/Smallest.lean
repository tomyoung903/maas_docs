import Reduction

/-! Lower bounds for subsets of the original measurements. Each positive
delay triple fails exactly one ordered pair of compiled paths. A subset
that has the same answers as the full panel must include a comparison
of each such pair. The sample bound also uses the actual grid locations. -/
namespace RankStudy
set_option maxHeartbeats 32000000
set_option maxRecDepth 65000

abbrev Key := Nat × Nat
structure Example where
  paths : Key
  delays : Delays
  tags : List Nat

def examples : List Example :=
  [⟨(75,79),⟨8,30,1⟩,[75,79]⟩,⟨(77,103),⟨27,30,10⟩,[77,103]⟩,
   ⟨(80,102),⟨38,8,20⟩,[80,102]⟩,⟨(92,100),⟨1,1,30⟩,[92,100]⟩,
   ⟨(95,79),⟨10,31,14⟩,[95]⟩,⟨(95,103),⟨38,23,22⟩,[104]⟩,
   ⟨(96,82),⟨34,30,21⟩,[96,82]⟩,⟨(97,80),⟨3,28,1⟩,[97]⟩]

def Positive (d : Delays) := 0<d.e ∧ 0<d.r ∧ 0<d.s

def iid (e : Edge) : Key := (e.1.body,e.2.body)

def failure (d : Delays) (r : Rule) := decide (T d r.i < T d r.j + r.gap)

def distinguishes (x : Example) :=
  let d := x.delays
  decide (0 < d.e ∧ 0 < d.r ∧ 0 < d.s ∧ d.e ≤ 39 ∧ d.r ≤ 31 ∧ d.s ≤ 30) &&
  basis.any (failure d) &&
  reduced.all (fun r => !(failure d r) || decide ((r.i,r.j) = x.paths))

theorem distinct : examples.all distinguishes = true := by decide +kernel

theorem fails {d : Delays} {r : Rule} : failure d r = true ↔ ¬Holds d r := by
  simp [failure,Holds,Nat.not_le]

theorem discriminator {x : Example} (h : x ∈ examples) :
    Positive x.delays ∧ ¬Pass panel x.delays ∧
    ∀ e ∈ allPairs, ¬estimate x.delays e.2 < estimate x.delays e.1 → iid e = x.paths := by
  have z := List.all_eq_true.mp distinct x h
  simp only [distinguishes,Bool.and_eq_true,decide_eq_true_eq] at z
  obtain ⟨⟨⟨a,b,c,p,q,s⟩,bad⟩,rest⟩ := z
  refine ⟨⟨a,b,c⟩,?_,?_⟩
  · intro pass
    obtain ⟨r,hr,k⟩ := List.any_eq_true.mp bad
    exact fails.mp k ((transformed _).mp pass r hr)
  · intro e he u
    have k : Under x.delays auditMax := ⟨p,q,s⟩
    obtain ⟨r,hr,g,j,f⟩ := exception (List.all_eq_true.mp covered _ he) k u
    have l := List.all_eq_true.mp rest r hr
    rw [iid,← g,← j]
    simpa only [fails.mpr f,Bool.not_true,Bool.false_or,decide_eq_true_eq] using l

/-- A comparison subset rules out every positive triple ruled out by the panel. -/
def Complete (m : List Edge) :=
  ∀ d, Positive d → Ordered m d → Pass panel d

theorem mustHit {m : List Edge} (sub : m ⊆ allPairs) (retain : Complete m)
    {x : Example} (hx : x ∈ examples) : ∃ e ∈ m, iid e = x.paths := by
  obtain ⟨pos,bad,w⟩ := discriminator hx
  apply Classical.byContradiction
  intro h
  apply bad
  apply retain _ pos
  intro e he
  apply Classical.byContradiction
  intro fail
  exact h ⟨e,he,w e (sub he) fail⟩

theorem minimumPairs {m : List Edge} (sub : m ⊆ allPairs) (retain : Complete m) :
    8 ≤ m.length := by
  have z : examples.map Example.paths ⊆ m.map iid := by
    intro v hv
    obtain ⟨x,hx,e⟩ := List.mem_map.mp hv
    obtain ⟨a,ha,k⟩ := mustHit sub retain hx
    exact List.mem_map.mpr ⟨_,ha,k.trans e⟩
  have sep : (examples.map Example.paths).Nodup := by decide +kernel
  have h := sep.length_le_of_subset z
  rw [List.length_map] at h
  simpa only [List.length_map] using (show 8 ≤ (m.map iid).length from h)

/-- The log1p versus atan comparison has to be on A at 148 blocks.
The asin versus tanh comparison has to be elsewhere. Their connecting
comparison needs a second log1p or tanh sample. Give that sample a
distinct tag, 104, which is not a catalogue ID. -/
def tag (a : Sample) :=
  if (a.body=95 ∧ group a≠148) ∨ (a.body=103 ∧ group a=148) then 104 else a.body

def trialsOf (i : Nat) := panel.filter (fun a => decide (a.body=i))

def locations (x : Example) : Bool :=
  (trialsOf x.paths.1).all (fun a =>
    (trialsOf x.paths.2).all (fun b => !(usable a b) ||
      x.tags.all (fun t => decide (tag a=t ∨ tag b=t))))

theorem points : examples.all locations = true := by decide +kernel

theorem tagHit {x : Example} (hx : x ∈ examples) {v : Nat} (hv : v ∈ x.tags)
    {a b : Sample} (i : (a,b) ∈ allPairs) (j : iid (a,b) = x.paths) :
    tag a = v ∨ tag b = v := by
  obtain ⟨ha,hb,g,u⟩ := compared.mp i
  have ka : a ∈ trialsOf x.paths.1 :=
    List.mem_filter.mpr ⟨ha,decide_eq_true (congrArg Prod.fst j)⟩
  have kb : b ∈ trialsOf x.paths.2 :=
    List.mem_filter.mpr ⟨hb,decide_eq_true (congrArg Prod.snd j)⟩
  have h := List.all_eq_true.mp (List.all_eq_true.mp (List.all_eq_true.mp points x hx) a ka) b kb
  have z : usable a b = true := decide_eq_true ⟨g,u⟩
  simp only [z,Bool.not_true,Bool.false_or] at h
  exact of_decide_eq_true (List.all_eq_true.mp h v hv)

theorem minimumRows {l : List Sample} (sub : l ⊆ panel)
    (retain : ∀ d, Positive d → Pass l d → Pass panel d) : 13 ≤ l.length := by
  have r : Complete (comparisons l) :=
    fun d p h => retain d p ((passIff _ _).mpr h)
  have z : examples.flatMap Example.tags ⊆ l.map tag := by
    intro v hv
    obtain ⟨x,hx,hv⟩ := List.mem_flatMap.mp hv
    obtain ⟨⟨a,b⟩,i,j⟩ := mustHit (moreSamples sub) r hx
    obtain ⟨ha,hb,_⟩ := compared.mp i
    rcases tagHit hx hv (moreSamples sub i) j with h|h
    · exact List.mem_map.mpr ⟨a,ha,h⟩
    · exact List.mem_map.mpr ⟨b,hb,h⟩
  have sep : (examples.flatMap Example.tags).Nodup := by decide +kernel
  have h : 13 ≤ (l.map tag).length := sep.length_le_of_subset z
  rwa [List.length_map] at h

#print axioms minimumPairs
#print axioms minimumRows
end RankStudy

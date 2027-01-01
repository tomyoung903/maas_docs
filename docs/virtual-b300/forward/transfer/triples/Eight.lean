import Corrections
namespace ThreeSizes
set_option maxHeartbeats 2600000
set_option maxRecDepth 8112

def nine (a b c : Nat) : List (Nat × Grid) :=
  [(a,.start),(a,.middle),(a,.stop),
   (b,.start),(b,.middle),(b,.stop),
   (c,.start),(c,.middle),(c,.stop)]

theorem distinct {a b c : Nat} (ab : a ≠ b) (ac : a ≠ c) (bc : b ≠ c) :
    (nine a b c).Nodup := by
  simp [nine, List.nodup_cons,ab,ac,bc]

theorem allNine {a b c : Test} {items : List (Nat × Grid)}
    (ha : Full items a) (hb : Full items b) (hc : Full items c) :
    nine a.key b.key c.key ⊆ items := by
  intro k hk
  simp only [nine, List.mem_cons, List.not_mem_nil, or_false] at hk
  rcases hk with rfl|rfl|rfl|rfl|rfl|rfl|rfl|rfl|rfl <;>
    first | exact ha _ | exact hb _ | exact hc _

def Has (rows : List Test) (items : List (Nat × Grid)) (r : Nat) :=
  ∃ t ∈ rows, t.arity = r ∧ Full items t

theorem absent {rows : List Test} {items : List (Nat × Grid)}
    (code : ∀ t ∈ rows, t.key/100=t.arity) (h : items.length ≤ 8) :
    ¬ Has rows items 1 ∨ ¬ Has rows items 2 ∨ ¬ Has rows items 3 := by
  by_cases h1 : Has rows items 1
  · by_cases h2 : Has rows items 2
    · right; right
      rintro ⟨c,hc,ec,fc⟩
      obtain ⟨a,ha,ea,fa⟩ := h1
      obtain ⟨b,hb,eb,fb⟩ := h2
      have ca := code a ha
      have cb := code b hb
      have cc := code c hc
      have d : (nine a.key b.key c.key).Nodup := distinct (by omega) (by omega) (by omega)
      have z := d.length_le_of_subset (allNine fa fb fc)
      change 9 ≤ items.length at z
      omega
    · exact .inr (.inl h2)
  · exact .inl h1

def Feasible (rows : List Test) (items : List (Nat × Grid)) (w e q g : Int) :=
  RationalBudget w e q ∧ ∀ t ∈ rows, Selected items t w e q g

def Pass (rows : List Test) (items : List (Nat × Grid)) :=
  ∃ w e q g : Int, 0 < q ∧ 100*e ≤ 3*w ∧ Feasible rows items w e q g

def skipClass (t : Test) (k : Nat) (q g : Int) : Prop :=
  t.arity ≠ k → Can t 100 3 q g

theorem witness {rows : List Test} {items : List (Nat × Grid)} {k : Nat}
    {q g : Int} (u : 0 < q) (no : ¬ Has rows items k)
    (d : ∀ t ∈ rows, check t) (okRows : ∀ t ∈ rows, skipClass t k q g) : Pass rows items := by
  have bd : RationalBudget 100 3 q := by unfold RationalBudget; omega
  refine ⟨100,3,q,g,u,by decide,bd,?_⟩
  intro t ht
  apply (reduce (d t ht) bd).2
  exact fun f => okRows t ht (fun v => no ⟨t,ht,v,f⟩)

theorem eight {rows : List Test} {items : List (Nat × Grid)}
    (code : ∀ t ∈ rows, t.key/100=t.arity) (d : ∀ t ∈ rows, check t)
    (u : ∀ t ∈ rows, skipClass t 1 30 (-500000))
    (v : ∀ t ∈ rows, skipClass t 2 30 140000)
    (z : ∀ t ∈ rows, skipClass t 3 1 250000)
    (h : items.length ≤ 8) : Pass rows items := by
  rcases absent code h with a|a|a
  · exact witness (by decide) a d u
  · exact witness (by decide) a d v
  · exact witness (by decide) a d z
end ThreeSizes

import Choice

/-!
The unsigned rank circuit used by the softmax and sigmoid routers.
One candidate per lane, then unsigned MAX and a MIN of tied indices.
We reason about arbitrary sanitized keys, including zeros left by
elimination. This is a projection of the integer reduction circuit.
-/
namespace Flight.Cohort.Router
set_option maxHeartbeats 3000000

abbrev Scores := Nat → Nat

def pick (x : Scores) (i j : Nat) := if x j > x i then j else i

def localId (x : Scores) (l : Nat) :=
  pick x (pick x (pick x (4*l) (4*l+1)) (4*l+2)) (4*l+3)

def leads (x : Scores) (i j : Nat) :=
  x j ≤ x i ∧ (x j = x i → i ≤ j)

def bestIn (x : Scores) (a b w : Nat) :=
  a ≤ w ∧ w < b ∧ ∀ j, a ≤ j → j < b → leads x w j
theorem extend {x : Scores} {a b w} (p : bestIn x a b w) :
    bestIn x a (b+1) (pick x w b) := by
  obtain ⟨lo,hi,good⟩ := p
  unfold pick
  split
  · refine ⟨by omega, by omega, ?_⟩
    intro j hj h
    by_cases e : j=b
    · simp [leads,e]
    have u := good j hj (by omega)
    unfold leads at *
    omega
  · refine ⟨lo, by omega, ?_⟩
    intro j hj h
    by_cases e : j=b
    · subst j
      unfold leads
      omega
    exact good j hj (by omega)

theorem laneResult (x : Scores) (l : Nat) :
    4*l ≤ localId x l ∧ localId x l < 4*l+4 ∧
    ∀ j, 4*l ≤ j → j < 4*l+4 → leads x (localId x l) j := by
  have h : bestIn x (4*l) (4*l+1) (4*l) := by
    refine ⟨by omega,by omega,?_⟩
    intro j a b
    have e : j = 4*l := by omega
    simp [leads,e]
  exact extend (extend (extend h))
attribute [local irreducible] localId

def offers (x : Scores) := (List.range 32).map fun l => (localId x l, x (localId x l))
def nextId (x : Scores) := winnerId (offers x)

attribute [local irreducible] offers nextId
theorem chosen (x : Scores) (live : ∃ j, j < 128 ∧ 0 < x j) :
    nextId x < 128 ∧ 0 < x (nextId x) ∧
    ∀ j, j < 128 → leads x (nextId x) j := by
  have atLane (l : Nat) (hl : l < 32) :
      (localId x l, x (localId x l)) ∈ offers x :=
    by unfold offers; exact List.mem_map_of_mem (List.mem_range.mpr hl)
  have good (a : Candidate) (ha : a ∈ offers x) : a.1 < full := by
    unfold offers at ha
    obtain ⟨l,h,e⟩ := List.mem_map.mp ha
    have le := (laneResult x l).2.1
    have u := List.mem_range.mp h
    rw [← e]
    change localId x l < 4294967295
    omega
  obtain ⟨j,hj,hpos⟩ := live
  have existsOffer : ∃ a ∈ offers x, 0 < a.2 := by
    refine ⟨_,atLane (j/4) (by omega),?_⟩
    exact Nat.lt_of_lt_of_le hpos ((laneResult x (j/4)).2.2 j (by omega) (by omega)).1
  obtain ⟨mem,best⟩ := winner _ good existsOffer
  change (winnerId (offers x), winnerValue (offers x)) ∈ offers x at mem
  rw [← nextId.eq_def] at mem
  have m2 : (nextId x,winnerValue (offers x)) ∈ (List.range 32).map (fun l => (localId x l,x (localId x l))) := by rw [← offers.eq_def]; exact mem
  obtain ⟨l,h,e⟩ := List.mem_map.mp m2
  have u := List.mem_range.mp h
  have m := (laneResult x l).2.1
  have eq : localId x l = nextId x := congrArg (@Prod.fst Nat Nat) e
  have val : x (nextId x) = winnerValue (offers x) := by
    rw [← eq]
    exact congrArg (@Prod.snd Nat Nat) e
  have fst : nextId x < 128 := by rw [← eq]; exact Nat.lt_of_lt_of_le m (by omega)
  have top (i : Nat) (hi : i < 128) : leads x (nextId x) i := by
    have a := (laneResult x (i/4)).2.2 i (by omega) (by omega)
    have b := best _ (atLane (i/4) (by omega))
    rw [← nextId.eq_def] at b
    change x (localId x (i/4)) ≤ winnerValue (offers x) ∧
      (x (localId x (i/4)) = winnerValue (offers x) → nextId x ≤ localId x (i/4)) at b
    unfold leads at a ⊢
    rw [← val] at b
    exact ⟨Nat.le_trans a.1 b.1, fun h => Nat.le_trans (b.2 (by omega)) (a.2 (by omega))⟩
  exact ⟨fst,Nat.lt_of_lt_of_le hpos (top j hj).1,top⟩

def remove (x : Scores) (i : Nat) : Scores := fun j => if j=i then 0 else x j

def ids : Nat → Scores → List Nat
  | 0, _ => []
  | n+1, x =>
    let i := nextId x
    i :: ids n (remove x i)

theorem many (n : Nat) (x : Scores) (pool : List Nat) (distinct : pool.Nodup)
    (ok : ∀ i ∈ pool, i < 128 ∧ 0 < x i) (enough : n ≤ pool.length) :
    (ids n x).length = n ∧ (ids n x).Nodup ∧
    (∀ i ∈ ids n x, i < 128 ∧ 0 < x i) ∧ (ids n x).Pairwise (leads x) ∧
    (∀ a ∈ ids n x, ∀ b, b < 128 → b ∉ ids n x → leads x a b) := by
  induction n generalizing x pool with
  | zero => simp [ids]
  | succ n ih =>
    have nonempty : pool ≠ [] := by intro h; simp [h] at enough
    obtain ⟨j,hj⟩ := List.exists_mem_of_ne_nil pool nonempty
    obtain ⟨small,pos,top⟩ := chosen x ⟨j,ok j hj⟩
    let i := nextId x
    let y := remove x i
    have good (a : Nat) (ha : a ∈ pool.erase i) : a < 128 ∧ 0 < y a := by
      have hn := (List.Nodup.mem_erase_iff distinct).mp ha
      simpa [y,remove,hn.1] using ok a hn.2
    have rem : n ≤ (pool.erase i).length := by
      by_cases h : i ∈ pool
      · rw [List.length_erase_of_mem h]
        omega
      · rw [List.erase_of_not_mem h]
        omega
    obtain ⟨len,no,more,order,outside⟩ := ih y (pool.erase i) (distinct.erase i) good rem
    have neq (a) (ha : a ∈ ids n y) : a ≠ i := by
      intro he
      have hm := (more a ha).2
      simp [y,remove,he] at hm
    change (i :: ids n y).length = n+1 ∧ (i :: ids n y).Nodup ∧
      (∀ a ∈ i :: ids n y, a < 128 ∧ 0 < x a) ∧ (i :: ids n y).Pairwise (leads x) ∧
      (∀ a ∈ i :: ids n y, ∀ b, b < 128 → b ∉ i :: ids n y → leads x a b)
    refine ⟨by simp [len], List.nodup_cons.mpr ⟨fun h => neq i h rfl,no⟩,?_,
      List.pairwise_cons.mpr ⟨fun a h => top a (more a h).1,?_⟩,?_⟩
    · intro a h
      rcases List.mem_cons.mp h with e|t
      · subst a; exact ⟨small,pos⟩
      · simpa [y,remove,neq a t] using more a t
    · apply order.imp_of_mem
      intro a b ha hb h
      simpa [leads,y,remove,neq a ha,neq b hb] using h
    · intro a ha b hb noB
      have ne : b ≠ i := fun e => noB (List.mem_cons.mpr (Or.inl e))
      have outsideB : b ∉ ids n y := fun t => noB (List.mem_cons.mpr (Or.inr t))
      rcases List.mem_cons.mp ha with e|m
      · subst a; exact top b hb
      · simpa [leads,y,remove,neq a m,ne] using outside _ m b hb outsideB

/-- Every unsigned input strictly below the sentinel is incremented
    without wrapping. Even an all-zero row supplies 128 live keys. -/
def addOne (x : Scores) : Scores := fun j => (x j+1)%word
theorem topEight (x : Scores) (fits : ∀ j, j < 128 → x j < full) :
    let r := ids 8 (addOne x)
    r.length = 8 ∧ r.Nodup ∧ (∀ j ∈ r, j < 128) ∧ r.Pairwise (leads x) ∧
      (∀ a ∈ r, ∀ b, b < 128 → b ∉ r → leads x a b) := by
  have val (i) (h : i < 128) : addOne x i = x i+1 := by
    have b := fits i h
    unfold addOne
    unfold full at *
    unfold word
    apply Nat.mod_eq_of_lt
    omega
  have h (i) (hi : i ∈ List.range 128) : i < 128 ∧ 0 < addOne x i := by
    have t := List.mem_range.mp hi
    exact ⟨t, by rw [val i t]; omega⟩
  obtain ⟨len,dis,ok,sorted,outside⟩ := many 8 (addOne x) (List.range 128)
    List.nodup_range h (by simp)
  refine ⟨len,dis,fun j hj => (ok j hj).1,?_,?_⟩
  · apply sorted.imp_of_mem
    intro i j hi hj h
    simpa [leads,val _ (ok i hi).1,val _ (ok j hj).1] using h
  · intro a ha b hb no
    simpa [leads,val _ (ok a ha).1,val b hb] using outside a ha b hb no

#print axioms laneResult
#print axioms chosen
#print axioms many
#print axioms topEight
end Flight.Cohort.Router

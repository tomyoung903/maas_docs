import Std
/-!
A sensitivity question after running the grid. Hold each worker's first
request time fixed up to an independent, bounded displacement. Rank by the
perturbed tick and then by worker ID. This does not posit a change to the
code that generated the timing, or predict what a physical GPU would do.
-/
namespace Ticket
def streamTick (i : Nat) : Nat :=
  if i = 0 then 1025 else if i < 10 then 1026 else
  if i < 16 then 1019 else if i < 31 then 1020 else
  if i < 45 then 1021 else if i < 60 then 1022 else 1023

def tick (stream : Bool) (i : Nat) := if stream then streamTick i else 904

def first (s : Bool) := if s then 10 else 0
def width (s : Bool) (e : Nat) := if e = 0 then 6 else if s then 21 else 74
def allowed (s : Bool) (e i : Nat) : Prop := first s ≤ i ∧ i < first s + width s e

def before (t i u j : Nat) : Prop := t < u ∨ (t = u ∧ i < j)
def possible (s : Bool) (e : Nat) (xs : List Nat) : Prop :=
  ∃ f : Nat → Nat, (∀ i, i < 74 → tick s i ≤ f i + e ∧ f i ≤ tick s i + e) ∧
    ∀ i ∈ xs, ∀ j, j < 74 → j ∉ xs → before (f i) i (f j) j

theorem sooner (s : Bool) (e i j : Nat) (he : e ≤ 1) (hi : allowed s e i)
    (h0 : e = 0 → ¬allowed s e j) :
    before (tick s i - e) i (tick s j + e) j := by
  cases s <;> simp [tick,streamTick,before,allowed,first,width] at * <;> grind

theorem later (s : Bool) (e i j a b : Nat) (he : e ≤ 1)
    (hi : ¬allowed s e i) (h : i < 74)
    (jl : first s ≤ j) (jh : j < first s + 6)
    (ha : tick s i ≤ a + e) (hb : b ≤ tick s j + e) : ¬before a i b j := by
  cases s <;> simp [tick,streamTick,before,allowed,first,width] at * <;> grind

/-- Any list of six distinct winners is realizable exactly when all six
    are in the allowed interval. Independent integer shifts of the six
    winners to the left and all others to the right suffice. -/
theorem which (s : Bool) (e : Nat) (he : e ≤ 1) (xs : List Nat)
    (hn : xs.Nodup) (hl : xs.length = 6) (hx : ∀ i ∈ xs, i < 74) :
    possible s e xs ↔ ∀ i ∈ xs, allowed s e i := by
  constructor
  · rintro ⟨f,clocks,leads⟩ i hi
    apply Classical.byContradiction
    intro bad
    let front := List.range' (first s) 6
    have fresh : i ∉ front := by
      simp [front,List.mem_range']
      unfold allowed width at bad
      split at bad <;> first | omega | (split at bad <;> omega)
    have subset : i :: front ⊆ xs := by
      intro j hj
      rcases List.mem_cons.mp hj with h|h
      · exact h.symm ▸ hi
      obtain ⟨k,hk,hj⟩ := List.mem_range'.mp h
      have bound : j < 74 := by unfold first at hj; split at hj <;> omega
      apply Classical.byContradiction
      intro out
      exact later s e i j (f i) (f j) he bad (hx i hi) (by omega) (by omega)
        (clocks i (hx i hi)).1 (clocks j bound).2 (leads i hi j bound out)
    have hnd : (i::front).Nodup := List.nodup_cons.mpr ⟨fresh,List.nodup_range'⟩
    have hlen := hnd.length_le_of_subset subset
    simp [front,hl] at hlen
  · intro ok
    refine ⟨fun i => if i ∈ xs then tick s i - e else tick s i + e, ?_, ?_⟩
    · intro i hi
      dsimp
      split <;> omega
    · intro i hi j hj out
      simp only [hi,out,ite_true,ite_false]
      refine sooner s e i j he (ok i hi) ?_
      intro zero aj
      subst e
      have subset : j :: xs ⊆ List.range' (first s) 6 := by
        intro r hr
        have ha : allowed s 0 r := by
          rcases List.mem_cons.mp hr with h|h
          · exact h.symm ▸ aj
          · exact ok _ h
        refine List.mem_range'.mpr ⟨r-first s,?_,?_⟩ <;> simp [allowed,width] at ha <;> omega
      have nd := List.nodup_cons.mpr ⟨out,hn⟩
      have hlen := nd.length_le_of_subset subset
      simp [hl] at hlen

#print axioms which
/-- Canonical representations of subsets. Each representation is a strictly
    decreasing list drawn from the interval [a, a+n). -/
def subsets (a : Nat) : Nat → Nat → List (List Nat)
  | _, 0 => [[]]
  | 0, _+1 => []
  | n+1, k+1 => subsets a n (k+1) ++ (subsets a n k).map (List.cons (a+n))

theorem member (a n k : Nat) (xs : List Nat) :
    xs ∈ subsets a n k ↔ xs.length = k ∧ xs.Pairwise (· > ·) ∧ ∀ x ∈ xs, a ≤ x ∧ x < a+n := by
  induction n generalizing k xs with
  | zero =>
    cases k <;> cases xs <;> simp [subsets] <;> omega
  | succ n ih =>
    cases k with
    | zero => cases xs <;> simp [subsets]
    | succ k =>
      cases xs with
      | nil => simp [subsets,ih]
      | cons x xs =>
        rw [subsets,List.mem_append,ih,List.mem_map]
        simp only [List.cons.injEq, List.length_cons,Nat.succ.injEq,List.pairwise_cons,List.forall_mem_cons]
        constructor
        · rintro (⟨l,p,h⟩|⟨ys,hy,eq,eq'⟩)
          · exact ⟨l,p,by omega, fun y mem => by have := h.2 y mem; omega⟩
          · subst ys
            obtain ⟨l,p,h⟩ := (ih k xs).mp hy
            exact ⟨l,⟨fun y mem => by have := h y mem; omega,p⟩,
              by omega,fun y mem => by have := h y mem; omega⟩
        · rintro ⟨l,⟨h,p⟩,⟨l₁,l₂⟩,all⟩
          by_cases last : x = a+n
          · right; refine ⟨xs,(ih k xs).mpr ⟨l,p,?_⟩,last.symm,rfl⟩
            intro y mem
            have := h y mem
            have := all y mem
            omega
          · left; refine ⟨l,⟨h,p⟩,by omega,?_⟩
            intro y mem
            have := h y mem
            have := all y mem
            omega

theorem prepend (x : Nat) (xs : List (List Nat)) (h : xs.Nodup) :
    (xs.map (List.cons x)).Nodup := by
  induction xs with
  | nil => simp
  | cons y ys ih =>
    obtain ⟨a,b⟩ := List.nodup_cons.mp h
    simp only [List.map_cons,List.nodup_cons]
    exact ⟨by simpa using a,ih b⟩

theorem unique (a n k : Nat) : (subsets a n k).Nodup := by
  induction n generalizing k with
  | zero => cases k <;> simp [subsets]
  | succ n ih =>
    cases k with
    | zero => simp [subsets]
    | succ k =>
      rw [subsets,List.nodup_append]
      refine ⟨ih _,prepend _ _ (ih k),?_⟩
      intro xs mem ys mem' eq
      obtain ⟨zs,_,rfl⟩ := List.mem_map.mp mem'
      subst xs
      have := ((member _ _ _ _).mp mem).2.2 (a+n) (by simp)
      omega

/-- A seven-element row of Pascal's triangle allows the kernel to check the
    cardinality without generating all the choices. -/
structure Row where
  a : Nat
  b : Nat
  c : Nat
  d : Nat
  e : Nat
  f : Nat
  g : Nat
def row : Nat → Row
  | 0 => ⟨1,0,0,0,0,0,0⟩
  | n+1 =>
    let r := row n
    ⟨1,r.b+r.a,r.c+r.b,r.d+r.c,r.e+r.d,r.f+r.e,r.g+r.f⟩
theorem row_exact (s n : Nat) :
    row n = ⟨(subsets s n 0).length,(subsets s n 1).length,(subsets s n 2).length,
      (subsets s n 3).length,(subsets s n 4).length,(subsets s n 5).length,(subsets s n 6).length⟩ := by
  induction n with
  | zero => rfl
  | succ n ih => rw [row,ih];simp [subsets]

def outcomes (s : Bool) (e : Nat) := subsets (first s) (width s e) 6
theorem all_sets (s : Bool) (e : Nat) (he : e ≤ 1) (xs : List Nat) :
    xs ∈ outcomes s e ↔ xs.length = 6 ∧ xs.Pairwise (· > ·) ∧
       (∀ i ∈ xs, i < 74) ∧ possible s e xs := by
  rw [outcomes,member]
  constructor
  · rintro ⟨l,p,r⟩
    have bounded : ∀ i ∈ xs, i < 74 := by
      intro i h
      have := r i h
      cases s <;> simp [first,width] at this <;> grind
    exact ⟨l,p,bounded,(which s e he xs (List.Pairwise.imp (fun h => Nat.ne_of_gt h) p) l bounded).mpr r⟩
  · rintro ⟨l,p,h,q⟩
    exact ⟨l,p,(which s e he xs (List.Pairwise.imp (fun hh => Nat.ne_of_gt hh) p) l h).mp q⟩
theorem count (s : Bool) (e : Nat) :
    (outcomes s e).length = (row (width s e)).g := by
  rw [row_exact (first s)]; rfl
theorem counts :
    (outcomes true 0).length = 1 ∧ (outcomes false 0).length = 1 ∧
    (outcomes true 1).length = 54264 ∧ (outcomes false 1).length = 185250786 := by
  rw [count,count,count,count]
  decide
#print axioms unique
#print axioms all_sets
#print axioms counts
/-- check_matrix.mjs compares these vectors to the first requests from the
    complete replays. Indexing starts at worker zero. -/
def streamRequests : List Nat := [1025,1026,1026,1026,1026,1026,1026,1026,1026,1026,1019,1019,1019,1019,1019,1019,1020,1020,1020,1020,1020,1020,1020,1020,1020,1020,1020,1020,1020,1020,1020,1021,1021,1021,1021,1021,1021,1021,1021,1021,1021,1021,1021,1021,1021,1022,1022,1022,1022,1022,1022,1022,1022,1022,1022,1022,1022,1022,1022,1022,1023,1023,1023,1023,1023,1023,1023,1023,1023,1023,1023,1023,1023,1023]
def localRequests : List Nat := List.replicate 74 904
theorem request_vectors :
    (List.range 74).map (tick true) = streamRequests ∧
    (List.range 74).map (tick false) = localRequests := by decide
#print axioms request_vectors
end Ticket

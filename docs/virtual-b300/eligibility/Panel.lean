import Eligibility

/-!
A certificate for a fixed table of opcode observations. Each column is a
decision tree on 15 chip bits. Its labels are canonical equality classes
within the column. Different columns may reuse the same labels.
-/
namespace Panel
open Eligibility

abbrev Chip := BitVec 15
abbrev Value := BitVec 6
abbrev Column := Chip → Value
abbrev Pair := Chip × Chip

def index (cs : List Column) (i : Nat) : Column := cs[i]?.getD (fun _ => 0)
def census (cs : List Column) := List.range cs.length
def same (cs : List Column) (x y : Chip) : Bool :=
  cs.all fun f => f x == f y
def different (f : Column) (p : Pair) := f p.1 != f p.2

def atMost (f : Column) : List Pair → Bool
  | [] => true
  | a::l => if different f a then l.all (fun p => !different f p) else atMost f l

def clean (cs : List Column) (w : List Pair) :=
  cs.all (fun f => atMost f w)
def served (cs : List Column) (w : List Pair) :=
  w.all (fun p => cs.any fun f => different f p)

variable {cs : List Column} {probes : List Nat} {w : List Pair}

theorem in_at {j : Nat} (h : j ∈ census cs) : index cs j ∈ cs := by
  have lt : j < cs.length := List.mem_range.mp h
  simpa [index,List.getElem?_eq_getElem lt] using List.getElem_mem lt

theorem at_in {f : Column} (h : f ∈ cs) :
    ∃ j ∈ census cs, index cs j = f := by
  obtain ⟨j,lt,rfl⟩ := List.mem_iff_getElem.mp h
  exact ⟨j,List.mem_range.mpr lt,by simp [index,List.getElem?_eq_getElem lt]⟩

theorem cast_served (s : served cs w = true) : Hits (index cs) (census cs) w := by
  intro p hp
  obtain ⟨f,hf,ne⟩ := List.any_eq_true.mp (List.all_eq_true.mp s p hp)
  obtain ⟨j,hj,rfl⟩ := at_in hf
  exact ⟨j,hj,by simpa [different,Split] using ne⟩

theorem one (f : Column) (a : atMost f w = true) :
    w.Pairwise fun p q => f p.1 ≠ f p.2 → ¬ f q.1 ≠ f q.2 := by
  induction w with
  | nil => simp
  | cons p rest ih =>
    rw [atMost] at a
    split at a
    · have eq : ∀ q ∈ rest, f q.1 = f q.2 := by
        intro q h
        simpa [different] using List.all_eq_true.mp a q h
      apply List.pairwise_cons.mpr
      refine ⟨fun q h _ g => g (eq q h), ?_⟩
      exact List.pairwise_iff_getElem.mpr (fun i j hi hj _ bad =>
        False.elim (bad (eq _ (List.getElem_mem hi))))
    · rename_i h
      have peq : f p.1 = f p.2 := by simpa [different] using h
      exact List.pairwise_cons.mpr ⟨fun _ _ g => False.elim (g peq),ih a⟩

theorem cast_clean (s : clean cs w = true) : Disjoint (index cs) (census cs) w := by
  apply List.pairwise_iff_getElem.mpr
  intro i j hi hj lt t ht
  have sep := one (index cs t) (List.all_eq_true.mp s _ (in_at ht))
  exact List.pairwise_iff_getElem.mp sep i j hi hj lt

theorem canRecover
    (h : ∀ x y, same (probes.map (index cs)) x y = true → same cs x y = true) :
    Keeps (index cs) (census cs) probes := by
  intro x y matchAll j hj
  have a : same (probes.map (index cs)) x y = true := by
    apply List.all_eq_true.mpr
    intro f hf
    obtain ⟨k,hk,rfl⟩ := List.mem_map.mp hf
    exact beq_iff_eq.mpr (matchAll k hk)
  exact beq_iff_eq.mp (List.all_eq_true.mp (h x y a) _ (in_at hj))

def Valid (cs : List Column) (panel : List Nat) :=
  panel ⊆ census cs ∧ Keeps (index cs) (census cs) panel

def Minimal (cs : List Column) (panel : List Nat) :=
  Valid cs panel ∧ ∀ q, Valid cs q → panel.length ≤ q.length

theorem optimal (legal : probes.all (fun i => i < cs.length) = true)
    (up : ∀ x y, same (probes.map (index cs)) x y = true → same cs x y = true)
    (ok : served cs w = true) (sep : clean cs w = true)
    (tight : w.length = probes.length) : Minimal cs probes := by
  constructor
  · refine ⟨?_,canRecover up⟩
    intro j hj
    exact List.mem_range.mpr (of_decide_eq_true (List.all_eq_true.mp legal _ hj))
  · intro q valid
    exact Eligibility.minimum (index cs) valid.1 valid.2 (cast_served ok) (cast_clean sep) tight

/-- Repetitions of the same equality partition do not reduce the lower
    bound. The argument allows arbitrary labels on individual calls. -/
theorem transfer {g : Nat → Chip → Nat} {archive picked : List Nat}
    (alias : Nat → Nat) (legal : picked ⊆ archive) (covers : archive.map alias ⊇ census cs)
    (maps : archive.map alias ⊆ census cs)
    (agrees : ∀ i ∈ archive, ∀ x y, g i x = g i y ↔ index cs (alias i) x = index cs (alias i) y)
    (p : Minimal cs (picked.map alias)) :
    Keeps g archive picked ∧ ∀ q, q ⊆ archive → Keeps g archive q → picked.length ≤ q.length := by
  constructor
  · intro x y h i hi
    apply (agrees i hi x y).mpr
    apply p.1.2 x y _ (alias i) (maps (List.mem_map.mpr ⟨i,hi,rfl⟩))
    intro t ht
    obtain ⟨j,hj,rfl⟩ := List.mem_map.mp ht
    exact (agrees j (legal hj) x y).mp (h j hj)
  · intro q hq keep
    have v : Valid cs (q.map alias) := by
      constructor
      · intro i hi
        obtain ⟨j,hj,rfl⟩ := List.mem_map.mp hi
        exact maps (List.mem_map.mpr ⟨j,hq hj,rfl⟩)
      · intro x y h t ht
        obtain ⟨j,hj,rfl⟩ := List.mem_map.mp (covers ht)
        apply (agrees j hj x y).mp
        apply keep x y _ j hj
        exact fun u hu => (agrees u (hq hu) x y).mpr (h (alias u) (List.mem_map.mpr ⟨u,hu,rfl⟩))
    simpa using p.2 (q.map alias) v

#print axioms optimal
#print axioms transfer
end Panel

import Panel
namespace Histories
set_option maxHeartbeats 1500000
variable {d : Panel} {k : Nat} {s next : Nat → Nat}

structure Witness where
  visited : Array Nat
  step : Array Nat
  cost : Array Nat

def get (t : Array Nat) (i : Nat) : Nat := t[i]?.getD 0

def matchesAll (d : Panel) (k : Nat) (w : Witness) : Bool :=
  w.visited.size == d.size && w.cost.size == k && w.step.size == k &&
  (List.range k).all (fun i => get w.step i < k) &&
  (List.range d.size).all (fun i =>
    let u := get w.visited i
    let x := get w.cost u
    u < k && d[i]!.1 ≤ x && x ≤ d[i]!.2 &&
       (!edge d i || get w.visited (i+1) == get w.step u))

theorem achieved (w : Witness) (h : matchesAll d k w = true) :
    (∀ i, i < k → get w.step i < k) ∧
    Fits d k 1 (get w.visited) (get w.step) (get w.cost) := by
  simp only [matchesAll,Bool.and_eq_true,beq_iff_eq,List.all_eq_true,
    List.mem_range,decide_eq_true_eq,Bool.or_eq_true,Bool.not_eq_true'] at h
  obtain ⟨⟨_,closed⟩,rows⟩ := h
  refine ⟨closed,by decide,fun i hi => (rows i hi).1.1.1,?_,?_,?_⟩
  · intro i e
    have hi : i < d.size := by
      simp only [edge,Bool.and_eq_true,decide_eq_true_eq] at e
      omega
    rcases (rows i hi).2 with a | a
    · simp [e] at a
    · exact a
  · intro i hi
    simpa only [Nat.mul_one] using (rows i hi).1.1.2
  · intro i hi
    simpa only [Nat.mul_one] using (rows i hi).1.2

-- Under the assumption of no more states than the conflict group,
-- an extra point with only one possible representative must use it.
def sole (d : Panel) (xs : List Nat) (i v : Nat) : Bool :=
  i < d.size && xs.all (fun j => j == v || clash d 2 i j)
theorem Valid.must (h : Valid d k s next) (xs : List Nat)
    (c : independent d xs = true) (tight : k ≤ xs.length) (i v : Nat)
    (o : sole d xs i v = true) : s i = s v := by
  obtain ⟨nd,sub⟩ := h.fresh xs c
  simp only [sole,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true,
    Bool.or_eq_true,beq_iff_eq] at o
  by_cases a : s i ∈ xs.map s
  · obtain ⟨j,m,e⟩ := List.mem_map.mp a
    rcases o.2 j m with rfl | far
    · exact e.symm
    · exact False.elim (h.conflict _ _ _ far e.symm)
  have extra : (s i :: xs.map s).Nodup := List.nodup_cons.mpr ⟨a,nd⟩
  have sub' : (s i :: xs.map s) ⊆ List.range k := by
    intro x hx
    rcases List.mem_cons.mp hx with rfl | hh
    · exact List.mem_range.mpr (h.bounded i o.1)
    · exact sub hh
  have no := extra.length_le_of_subset sub'
  simp at no
  omega

theorem Valid.advance (h : Valid d k s next) {i j : Nat}
    (e : s i = s j) (left : edge d i = true) (right : edge d j = true) :
    s (i+1) = s (j+1) := by
  rw [h.transition i left,h.transition j right,e]
#print axioms achieved
#print axioms Valid.must
end Histories

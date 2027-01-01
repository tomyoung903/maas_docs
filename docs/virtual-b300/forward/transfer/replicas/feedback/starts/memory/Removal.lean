import Witness
namespace Histories
set_option maxHeartbeats 2400000
def separated : List (List Nat) → Bool
  | [] => true
  | g::gs => (g.all fun i => !(gs.flatten.contains i)) && separated gs

theorem chooseMany (a : List Nat) (gs : List (List Nat)) (hp : separated gs = true)
    (hh : ∀ g ∈ gs, ∃ j ∈ g, j ∈ a) :
    ∃ ys : List Nat, ys.Nodup ∧ ys ⊆ a ∧ ys ⊆ gs.flatten ∧ ys.length = gs.length := by
  induction gs with
  | nil => exact ⟨[],by simp⟩
  | cons g gs ih =>
    simp only [separated,Bool.and_eq_true,List.all_eq_true,Bool.not_eq_true'] at hp
    obtain ⟨j,mem,inA⟩ := hh g (by simp)
    obtain ⟨ys,nd,sub,ss,eq⟩ := ih hp.2 (fun v h => hh v (by simp [h]))
    have miss : j ∉ gs.flatten := by
      intro hit
      have t := hp.1 j mem
      simp [hit] at t
    refine ⟨j::ys,List.nodup_cons.mpr ⟨fun h => miss (ss h),nd⟩,?_,?_,by simp [eq]⟩
    · intro x u
      rcases List.mem_cons.mp u with rfl | h
      · exact inA
      · exact sub h
    · intro x u
      simp only [List.flatten_cons,List.mem_append]
      rcases List.mem_cons.mp u with rfl | h
      · exact Or.inl mem
      · exact Or.inr (ss h)

-- The preparation is unconstrained. All positions of one preparation
-- use the same deterministic step, even for the rows we do not score.
def Feasible (d : Panel) (k : Nat) (a : List Nat) :=
  ∃ s next cost : Nat → Nat, (∀ i, i < k → next i < k) ∧
    (∀ i, i < d.size → s i < k) ∧
    (∀ i, edge d i = true → s (i+1) = next (s i)) ∧
    ∀ i, i < d.size → i / 3 ∈ a → d[i]!.1 ≤ cost (s i) ∧ cost (s i) ≤ d[i]!.2

def punctured (d : Panel) (k : Nat) (w : Witness) (g : List Nat) : Bool :=
  w.visited.size == d.size && w.cost.size == k && w.step.size == k &&
  (List.range k).all (fun i => get w.step i < k) &&
  (List.range d.size).all (fun i =>
    let u := get w.visited i
    let x := get w.cost u
    u < k && (!edge d i || get w.visited (i+1) == get w.step u) &&
      (g.contains (i/3) || (d[i]!.1 ≤ x && x ≤ d[i]!.2)))

theorem deleteGroup {d : Panel} {k : Nat} {w : Witness} {a g : List Nat}
    (h : punctured d k w g = true) (missing : ∀ i ∈ g, i ∉ a) :
    Feasible d k a := by
  simp only [punctured,Bool.and_eq_true,beq_iff_eq,List.all_eq_true,List.mem_range,
      decide_eq_true_eq,Bool.or_eq_true,Bool.not_eq_true',List.contains_iff_mem] at h
  obtain ⟨⟨_,closed⟩,rows⟩ := h
  refine ⟨get w.visited,get w.step,get w.cost,closed,fun i hi => (rows i hi).1.1,?_,?_⟩
  · intro i e
    have hi : i < d.size := by
      simp only [edge,Bool.and_eq_true,decide_eq_true_eq] at e
      omega
    exact (rows i hi).1.2.resolve_left (by simp [e])
  · intro i hi a'
    exact (rows i hi).2.resolve_left (fun j => missing _ j a')
theorem atLeastTests {d : Panel} {k : Nat} (a : List Nat) (gs : List (List Nat))
    (hp : separated gs = true)
    (assign : ∀ g ∈ gs, ∃ w, punctured d k w g = true)
    (fail : ¬ Feasible d k a) : gs.length ≤ a.length := by
  have hh : ∀ g ∈ gs, ∃ i ∈ g, i ∈ a := by
    intro g h
    obtain ⟨w,hw⟩ := assign g h
    apply Classical.byContradiction
    intro miss
    exact fail (deleteGroup hw fun i j m => miss ⟨i,j,m⟩)
  obtain ⟨ys,nd,sub,_,eq⟩ := chooseMany a gs hp hh
  rw [← eq]
  exact nd.length_le_of_subset sub
#print axioms atLeastTests
end Histories

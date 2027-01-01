import Removal
namespace Histories
set_option maxHeartbeats 1800000

def projects (d p : Panel) (ix : Array Nat) (a : List Nat) : Bool :=
  (List.range p.size).all fun i =>
    let u := get ix i
    u < d.size && a.contains (u / 3) && p[i]! == d[u]! &&
      (!edge p i || (edge d u && (get ix (i+1) == u+1)))

theorem restrictTo {d p : Panel} {a : List Nat} {k : Nat} (ix : Array Nat)
    (h : projects d p ix a = true) (f : Feasible d k a) :
    ∃ v t c, Fits p k 1 v t c := by
  obtain ⟨s,t,c,_,bd,step,times⟩ := f
  simp only [projects,List.all_eq_true,List.mem_range,Bool.and_eq_true,Bool.or_eq_true,
    decide_eq_true_eq,Bool.not_eq_true',beq_iff_eq,List.contains_iff_mem] at h
  refine ⟨fun i => s (get ix i),t,c,by decide,fun i hi => bd _ (h i hi).1.1.1,?_,?_,?_⟩
  · intro i e
    have hi : i < p.size := by
      simp only [edge,Bool.and_eq_true,decide_eq_true_eq] at e
      omega
    obtain ⟨a,b⟩ := (h i hi).2.resolve_left (by simp [e])
    exact (congrArg s b).trans (step _ a)
  · intro i hi
    obtain ⟨⟨⟨b,m⟩,eq⟩,_⟩ := h i hi
    rw [eq,Nat.mul_one]
    exact (times _ b m).1
  · intro i hi
    obtain ⟨⟨⟨b,m⟩,eq⟩,_⟩ := h i hi
    rw [eq,Nat.mul_one]
    exact (times _ b m).2
#print axioms restrictTo
end Histories

import ClusterCount
import Residual
/-!
A counterfactual change. The last source (in increasing source order)
withholds one packet until the destination resumes. This creates a
cycle. The packet is at the back of its bank queue. All the other
deliveries are independent of this packet. The proof identifies
exactly the events that never execute.
-/
namespace Withheld
open ClusterPath WaitGraph
variable {k : Nat} (p : Program k) (s d : Fin k)
def queue (k : Nat) : Queue k := fun _ src => src
inductive Wait : Event k → Event k → Prop
  | ordinary {x y} (h : Needs p (queue k) x y) : Wait x y
  | extra : Wait (.packet s d) (.pc d 0 (p.route d 0).resume)
def bad : Event k → Bool
  | .packet r t => decide (r=s ∧ t=d)
  | .pc r w i => decide (r=d ∧ (p.route r w).resume ≤ i)
  | .published r => decide (r=d)
  | _ => false

theorem outside {b} (ok : Valid p b) (last : s.val + 1 = k) :
    DecreasingOutside (Wait p s d) (bad p s d) (rank p (queue k) b) := by
  intro x y edge clean
  cases edge with
  | extra => simp [bad] at clean
  | ordinary e =>
    refine ⟨?_,decreases p (queue k) ok e⟩
    have info (r w) := (ok.2.1 r w).1
    unfold Route.ok at info
    cases e with
    | seq r w i =>
      simp [bad] at clean ⊢
      exact fun h => by have := clean h;omega
    | arrived r w =>
      have := info r w
      simp [bad];intro;omega
    | enrolled r w =>
      have := info r w
      simp [bad];intro;omega
    | localWait | clusterWait => rfl
    | enabled i j =>
      have := info j 0
      have := ok.2.2.1 j
      simp [bad];intro;omega
    | sent i j =>
      have := info i 0
      have := ok.2.2.1 i
      have := ok.2.2.2 i j
      simp [bad];intro;omega
    | fifo i j dest _ h =>
      simp only [queue] at h
      have neq : j ≠ s := by intro he;subst j;have := i.isLt;omega
      simp [bad,neq]
    | parcel i j =>
      simp [bad] at clean ⊢
      exact fun _ => clean
    | own i =>
      have := info i 0
      have := ok.2.2.1 i
      simp [bad];intro;omega
    | resume i w => simp [bad] at clean ⊢;exact clean

theorem pc_mem (r : Fin k) (w : W) (i : Nat) :
    Event.pc r w i ∈ events p ↔ i < (p.route r w).len := by
  simp [events,instructions,packets]
  constructor
  · rintro ⟨_,_,_,lt,rfl,rfl,rfl⟩;exact lt
  · exact fun lt => ⟨r,w,i,lt,rfl,rfl,rfl⟩
theorem packet_mem : Event.packet s d ∈ events p := by
  simp [events,packets]
theorem publication_mem : Event.published d ∈ events p := by
  simp [events]
theorem blocked {b} (ok : Valid p b) :
    Keeps (Wait p s d) (events p) (bad p s d) := by
  intro x hx affected
  cases x with
  | clusterJoin | localRelease => contradiction
  | packet r t =>
    simp only [bad,decide_eq_true_eq] at affected
    obtain ⟨rfl,rfl⟩ := affected
    have good := (ok.2.1 t 0).1
    unfold Route.ok at good
    exact ⟨_, (pc_mem p t 0 _).mpr good.2.2.2.2.2, by simp [bad], .extra⟩
  | published r =>
    simp only [bad,decide_eq_true_eq] at affected
    subst r
    exact ⟨_, packet_mem p s d, by simp [bad], .ordinary (.parcel _ _)⟩
  | pc r w i =>
    simp only [bad,decide_eq_true_eq] at affected
    obtain ⟨rfl,a⟩ := affected
    by_cases e : i = (p.route r w).resume
    · subst i
      exact ⟨_,publication_mem p r,by simp [bad],.ordinary (.resume _ _)⟩
    · have u := (pc_mem p r w i).mp hx
      cases i with
      | zero => omega
      | succ j =>
        exact ⟨_,(pc_mem p r w j).mpr (by omega),by simp [bad];omega,.ordinary (.seq _ _ _)⟩

theorem exact_stall {b n z} (ok : Valid p b) (last : s.val+1=k)
    (run : Run (Wait p s d) (events p) n z) (halt : Stuck (Wait p s d) z) :
    z = (events p).filter (bad p s d) ∧ (events p).length = z.length + n ∧
    z ≠ [] := by
  have e := (residual (blocked p s d ok) (outside p s d ok last) run halt).1
  refine ⟨e, WaitGraph.count run,?_⟩
  have mem : Event.packet s d ∈ z := by
    rw [e];exact List.mem_filter.mpr ⟨packet_mem p s d,by simp [bad]⟩
  exact List.ne_nil_of_mem mem
#print axioms exact_stall
end Withheld

import WaitGraph
/-!
Projected top-k paths. The last issue of each non-final segment is
an arrival at a full-block barrier. In segment e one warp issues a
copy followed by a publication, and all warps have a blocking test.
The extra dependency points from each test to the publication.
We assume an issued copy finishes in finite time independently of
the tests. That assumption permits contracting its completion edge.
-/
namespace Publication
open WaitGraph
abbrev W := Fin 16
structure Lane where
  sizes : List Nat
  poll : Nat
  deriving Repr
structure Plan where
  epoch : Nat
  rounds : Nat
  copy : Nat
  signal : Nat
  lane : W → Lane
def width (l : Lane) (e : Nat) := l.sizes[e]?.getD 0
def Good (p : Plan) (b : Nat) :=
  p.epoch < p.rounds ∧ p.copy < p.signal ∧ p.signal < (p.lane 0).poll ∧
  (∀ w, (p.lane w).poll + 1 < width (p.lane w) p.epoch ∧
     (p.lane w).sizes.length = p.rounds+1 ∧
     ((p.lane w).sizes.all fun n => 0 < n && n ≤ b) = true)
instance (p : Plan) (b) : Decidable (Good p b) := by unfold Good;infer_instance

inductive E
  | pc (warp : W) (e i : Nat)
  | release (e : Nat)
  deriving Repr, DecidableEq
variable (p : Plan)
inductive Needs : E → E → Prop
  | prev (w e i) : Needs (.pc w e (i+1)) (.pc w e i)
  | next (w e) : Needs (.pc w (e+1) 0) (.release e)
  | all (w e) (h : e < p.rounds) :
    Needs (.release e) (.pc w e (width (p.lane w) e-1))
  | copied (w) : Needs (.pc w p.epoch (p.lane w).poll) (.pc 0 p.epoch p.signal)
def rank (b : Nat) : E → Nat
  | .pc w e i => e*(2*b+1) + (if w = 0 then 0 else b) + i
  | .release e => e*(2*b+1)+2*b

theorem fits {b : Nat} (ok : Good p b) (w e) (le : e ≤ p.rounds) :
    0 < width (p.lane w) e ∧ width (p.lane w) e ≤ b := by
  obtain ⟨_,len,all⟩ := ok.2.2.2 w
  have valid : e < (p.lane w).sizes.length := by omega
  have t := List.all_eq_true.mp all _ (List.getElem_mem valid)
  simpa [width,valid] using t

theorem priority {b : Nat} (ok : Good p b) {x y} (edge : Needs p x y) :
    rank b y < rank b x := by
  cases edge with
  | prev w e i => simp [rank]
  | next w e =>
    simp only [rank,Nat.succ_mul]
    omega
  | all w e h =>
    have := fits p ok w e (by omega)
    simp only [rank]
    split <;> omega
  | copied w =>
    have m := fits p ok 0 p.epoch (Nat.le_of_lt ok.1)
    have t := (ok.2.2.2 0).1
    have s := ok.2.2.1
    by_cases eq : w = 0
    · subst w; simp [rank,s]
    · simp [rank,eq]; omega

def events :=
  ((List.finRange 16).flatMap fun w =>
    ((p.lane w).sizes.zipIdx.flatMap fun t =>
      (List.range t.1).map (E.pc w t.2))) ++
  (List.range p.rounds).map E.release
def work := ((List.finRange 16).map fun w => (p.lane w).sizes.sum).sum + p.rounds
theorem segment_lengths (xs : List Nat) (w : W) (k : Nat) :
    ((xs.zipIdx k).flatMap fun t => (List.range t.1).map (E.pc w t.2)).length = xs.sum := by
  induction xs generalizing k with
  | nil => simp
  | cons h t ih => simp [ih]

theorem count : (events p).length = work p := by
  have over (ws : List W) :
      (ws.flatMap fun w => ((p.lane w).sizes.zipIdx.flatMap fun t =>
        (List.range t.1).map (E.pc w t.2))).length = (ws.map fun w => (p.lane w).sizes.sum).sum := by
    induction ws with
    | nil => simp
    | cons h t ih =>
      simp only [List.flatMap_cons,List.length_append,List.map_cons,List.sum_cons]
      rw [segment_lengths,ih]
  unfold events work
  rw [List.length_append,over,List.length_map,List.length_range]
theorem schedules {b n : Nat} (ok : Good p b) {z}
    (r : Run (Needs p) (events p) n z) (endState : Stuck (Needs p) z) :
    z = [] ∧ n = work p := by
  rw [←count p]
  exact certified (rank := rank b) (fun _ _ _ _ edge => priority p ok edge) r endState
#print axioms schedules
end Publication

import MemoryLimit
import Warm
/-!
A single graph transition B is idempotent if a second execution leaves
the same internal state as one execution. This is enough to impose a sharp
error floor even if A behaves arbitrarily and the state space is infinite.
-/
namespace MemoryLimit
open StackLaw
set_option maxRecDepth 12000
set_option maxHeartbeats 6000000
variable {κ : Type}
def forgets (next : Step κ) :=
  ∀ i, next (next i false) false = next i false

theorem append_run (next : Step κ) (s : κ) (xs ys : List Shot) :
    annotate next s (xs ++ ys) =
      annotate next s xs ++ annotate next (xs.foldl (fun t x => next t x.1) s) ys := by
  induction xs generalizing s with
  | nil => rfl
  | cons x xs ih => simp only [List.cons_append,List.foldl_cons,annotate,ih]

def focus : List Shot := [(false,14784),(false,12448),(false,10464),
    (false,10336),(false,10048),(false,10208)]
theorem context37 : shots = shots.take 438 ++ (focus ++ shots.drop 444) := by
  decide +kernel

theorem samePrice (next : Step κ) (s : κ) (read : Decoder κ)
    (eq : ∀ a, read (next (next (next (next a false) false) false) false) false =
      read (next a false) false) :
    ¬ improvement 75 703 next s read := by
  intro h
  unfold improvement at h
  rw [context37,append_run] at h
  let prev := (shots.take 438).foldl (fun t x => next t x.1) s
  have z : ∀ a ∈ annotate next prev (focus ++ shots.drop 444),
      closer 75 703 (read a.1 a.2.1) a.2.2 :=
    fun a ha => h a (List.mem_append_right _ ha)
  let i := next prev false
  have hi : closer 75 703 (read i false) 12448 := z (i,false,12448) (by
    exact List.mem_cons_of_mem _ (List.mem_cons_self))
  have lo : closer 75 703 (read i false) 10048 := by
    rw [show read i false = _ from (eq prev).symm]
    apply z (next (next (next i false) false) false,false,10048)
    exact List.mem_cons_of_mem _ (List.mem_cons_of_mem _ (List.mem_cons_of_mem _
      (List.mem_cons_of_mem _ List.mem_cons_self)))
  exact (forces (price:=fun t => read t false) (i:=i) (j:=i) (by decide) lo hi) rfl

theorem traceLower (next : Step κ) (forget : forgets next) (s : κ) (read : Decoder κ) :
    ¬ improvement 75 703 next s read := by
  apply samePrice
  intro a
  rw [forget,forget,forget]

/-- Access order can depend on hit bits. Any first pass that loads the
    entire footprint with sufficient room in each set makes the all-hit
    path the only reachable one from the second launch onward. -/
theorem adaptive {ι : Type} [DecidableEq ι] (next : Step (Ranks ι)) (s : Ranks ι)
    (read : Decoder (Ranks ι)) (keys : Ranks ι) (cap : ι → Nat) (p : Tree ι Ratio)
    (allowed : onPath keys p)
    (dependsOnly : ∀ z, read z false = (walk cap z p).1)
    (complete : ∀ z i, ∃ tr : Stack,
      (next z false) i = pass tr (z i) ∧ (∀ k ∈ keys i, k ∈ tr) ∧ (pass tr []).length ≤ cap i) :
    ¬ improvement 75 703 next s read := by
  have later (z) : read (next z false) false = ideal p := by
    rw [dependsOnly]
    apply (allHit keys cap _ p _ allowed).1
    intro i
    obtain ⟨tr,e,f,g⟩ := complete z i
    rw [e]
    exact swept _ f g
  apply samePrice
  intro a
  rw [later,later]

example : 3808*8*3072 = 93585408 ∧ 93585408 ≤ 132644864 ∧
    3808*8*3072/32 = 2924544 := by decide

theorem fixedOrder {ι : Type} (tr : Ranks ι) (s : Ranks ι) (read : Decoder (Ranks ι))
    (other : Ranks ι → Ranks ι) :
    ¬ improvement 75 703 (fun a b => if b then other a else update tr a) s read :=
  traceLower _ (fun a => everySet tr a) _ _

/-- Even a state that remembers only the last graph is idempotent on B.
    This proves attainability within the class of one-pass resets. -/
theorem fixedAttains : forgets lastOnly ∧ possible 75 703 lastOnly 0 :=
  ⟨fun _ => rfl, twoUpper⟩

/-- Include all B bursts preceded by A, accounting for the order of the
    warmup pair as well as every randomized round. No selection by time. -/
def afterA := (((warmupFirstA :: rounds.map Round.firstA).zip rounds).filter
  (fun p => p.2.firstA || !p.1)).map (fun p => p.2.b)
def checkBurst (t : List Nat) : Bool :=
  match t with
  | [a,b,_,_,_,f] =>
    decide (14752 ≤ a ∧ 11680 ≤ b ∧ b ≤ 12448 ∧ f ≤ 10560 ∧
      23618*f ≤ 21120*b)
  | _ => false
theorem allBursts : afterA.length = 32 ∧ afterA.all checkBurst = true ∧
    [15777,11809,10368,10336,10432,10560] ∈ afterA := by decide +kernel

theorem paired {a b c d e f : Nat} (h : [a,b,c,d,e,f] ∈ afterA) (x : Ratio) :
    ¬ (closer 1249 22369 x b ∧ closer 1249 22369 x f) := by
  have m := of_decide_eq_true (List.all_eq_true.mp allBursts.2.1 _ h)
  intro eq
  exact (forces (price:=fun _ : Unit => x) (i:=()) (j:=())
    (p:=1249) (q:=22369) (a:=f) (b:=b) m.2.2.2.2 eq.2 eq.1) rfl

theorem robustBursts {a b c d e f u v : Nat} (h : [a,b,c,d,e,f] ∈ afterA)
    (shorter : b ≤ u+111) (longer : v ≤ f+111) (x : Ratio) :
    ¬ (closer 449 11120 x u ∧ closer 449 11120 x v) := by
  have m := of_decide_eq_true (List.all_eq_true.mp allBursts.2.1 _ h)
  intro eq
  exact (forces (price:=fun _ : Unit => x) (i:=()) (j:=())
    (p:=449) (q:=11120) (a:=v) (b:=u) (by omega) eq.2 eq.1) rfl

#print axioms traceLower
#print axioms adaptive
#print axioms fixedOrder
#print axioms allBursts
#print axioms paired
#print axioms robustBursts
end MemoryLimit

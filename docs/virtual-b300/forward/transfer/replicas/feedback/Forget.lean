import Shortest
import Whole
namespace StackLaw.Copies.Visibility
open Tree
set_option maxHeartbeats 1800000
variable {ι α : Type} [DecidableEq ι]

-- Only observations at designated home keys can select a branch.
-- An optional local copy is still touched on a write-only edge.
def guarded (home : Ranks ι) : Tree ι α → Prop
  | done _ => True
  | ask i k h m => (k ∈ home i ∨ h = m) ∧ guarded home h ∧ guarded home m

def sameOn (c : ι → Nat) (home s t : Ranks ι) : Prop :=
  ∀ i, ∀ k ∈ home i, indistinguishable (c i) k (s i) (t i)

theorem uniform (c : ι → Nat) (home s t : Ranks ι)
    (same : sameOn c home s t) (i : ι) (j : Nat) :
    sameOn c home (request s i j) (request t i j) := by
  intro r k h tr
  by_cases eq : r = i
  · subst r
    rw [request,request,ite_eq_left (Eq.refl i),ite_eq_left (Eq.refl i)]
    exact same i k h (j::tr)
  · simpa [request,eq] using same r k h tr

theorem replay (c : ι → Nat) (home s t : Ranks ι)
    (same : sameOn c home s t) (p : Tree ι α) (g : guarded home p) :
    (walk c s p).1 = (walk c t p).1 ∧ sameOn c home (walk c s p).2 (walk c t p).2 := by
  induction p generalizing s t with
  | done x => exact ⟨rfl,same⟩
  | ask i j hit miss ih im =>
    obtain ⟨key,hot,cold⟩ := g
    have step := uniform _ _ _ _ same i j
    simp only [walk]
    rcases key with k | equal
    · have agree : j ∈ (s i).take (c i) ↔ j ∈ (t i).take (c i) := same i j k []
      simp only [agree]
      split
      · exact ih _ _ step hot
      · exact im _ _ step cold
    · subst miss
      simp only [ite_self]
      exact ih _ _ step hot

theorem identicalPrefix (a b d : Stack) (k : Nat) (seen : k ∈ a) (c : Nat) :
    k ∈ (a ++ b).take c ↔ k ∈ (a ++ d).take c := by
  by_cases e : c ≤ a.length
  · rw [List.take_append_of_le_length e,List.take_append_of_le_length e]
  · rw [List.take_append,List.take_append,List.take_of_length_le (by omega : a.length ≤ c)]
    simp [seen]

theorem forgetKey (c k : Nat) (x a b : Stack) (seen : k ∈ x) :
    indistinguishable c k (pass x a) (pass x b) := by
  intro tr
  rw [←join,←join,decompose (x++tr) a,decompose (x++tr) b]
  apply identicalPrefix
  exact (members _ _ _).mpr (Or.inl (List.mem_append_left _ seen))

-- Starting from the same completed launch trace, older histories
-- produce the same answers even when later visits adapt to earlier hits.
theorem forget (c : ι → Nat) (home x a b : Ranks ι)
    (seen : ∀ i, home i ⊆ x i) (p : Tree ι α) (g : guarded home p) :
    (walk c (update x a) p).1 = (walk c (update x b) p).1 ∧
    sameOn c home (walk c (update x a) p).2 (walk c (update x b) p).2 :=
  replay c home _ _ (fun i k hk => forgetKey (c i) k (x i) _ _ (seen i hk)) p g

-- Necessity in the unrestricted decision-tree class. Construct a
-- write-only prefix to one partition, then read one designated key.
def prepare (i : ι) (k : Nat) : Stack → Tree ι Bool
  | [] => ask i k (done true) (done false)
  | j::t => ask i j (prepare i k t) (prepare i k t)

omit [DecidableEq ι] in
theorem eligible (home : Ranks ι) (i : ι) (k : Nat) (h : k ∈ home i) (tr : Stack) :
    guarded home (prepare i k tr) := by
  induction tr with
  | nil => exact ⟨Or.inl h,True.intro,True.intro⟩
  | cons j t ih => exact ⟨Or.inr rfl,ih,ih⟩

theorem readOut (c : ι → Nat) (s : Ranks ι) (i : ι) (k : Nat) (tr : Stack) :
    (walk c s (prepare i k tr)).1 = true ↔ k ∈ (pass tr (s i)).take (c i) := by
  induction tr generalizing s with
  | nil => simp [prepare,pass,walk];split <;> simp_all
  | cons j t ih =>
    simp only [prepare,walk,ite_self,ih,request,ite_true]
    rfl

theorem characterizes (c : ι → Nat) (home s t : Ranks ι) :
    (∀ p : Tree ι Bool, guarded home p → (walk c s p).1 = (walk c t p).1) ↔
      sameOn c home s t := by
  constructor
  · intro all i k hk tr
    rw [←readOut,←readOut,all _ (eligible home i k hk tr)]
  · exact fun same p g => (replay c home s t same p g).1

theorem minimalOn (c : ι → Nat) (home s t : Ranks ι)
    (okS : ∀ i, (s i).Nodup) (okT : ∀ i, (t i).Nodup) :
    (∀ p : Tree ι Bool, guarded home p → (walk c s p).1 = (walk c t p).1) ↔
      ∀ i, ∀ k ∈ home i, invisibleDiff (c i) k (s i) (t i) := by
  rw [characterizes]
  exact ⟨fun a i k hk => (minimal _ _ _ _ (okS i) (okT i)).mp (a i k hk),
         fun a i k hk => (minimal _ _ _ _ (okS i) (okT i)).mpr (a i k hk)⟩

#print axioms replay
#print axioms forget
#print axioms characterizes
#print axioms minimalOn
end StackLaw.Copies.Visibility

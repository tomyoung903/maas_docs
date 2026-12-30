import PackedGrid
/-!
Separate the program-independent packing statement from the question of
which physical capacity applies. Assume a fixed set of persistent workers.
A cluster that retires cannot be replaced by extra unseen work.
-/
namespace ClusterPacking
open Flight.Ring.Coop.Pace

def tasks (m : Nat) := ((m+255)/256)*8

theorem load_le (counts : List Nat) (q : Nat)
    (ok : ∀ n ∈ counts, n ≤ q) : counts.sum ≤ counts.length*q := by
  induction counts with
  | nil => simp
  | cons x xs ih =>
    have hx := ok x List.mem_cons_self
    have rest := ih (fun n hn => ok n (List.mem_cons_of_mem _ hn))
    simp only [List.sum_cons,List.length_cons,Nat.succ_mul]
    omega

theorem bottleneck (counts : List Nat) (workers q : Nat)
    (hw : counts.length ≤ workers) (tooMany : workers*q < counts.sum) :
    ∃ n ∈ counts, q < n := by
  by_cases yes : ∃ n ∈ counts, q < n
  · exact yes
  have bound := load_le counts q (fun n hn => Nat.le_of_not_lt (fun h => yes ⟨n,hn,h⟩))
  have := Nat.mul_le_mul_right q hw
  omega

theorem two_each (m : Nat) : tasks m ≤ 2 * capacity 148 4 33 ↔ m ≤ 2048 := by
  have h : capacity 148 4 33 = 33 := by decide
  rw [h]; unfold tasks; omega

theorem ideal_two_each (m : Nat) : tasks m ≤ 2 * capacity 148 4 37 ↔ m ≤ 2304 := by
  have h : capacity 148 4 37 = 37 := by decide
  rw [h]; unfold tasks; omega

theorem third_required (m : Nat) (counts : List Nat) (above : 2048 < m)
    (cover : counts.sum = tasks m) (slots : counts.length ≤ capacity 148 4 33) :
    ∃ n ∈ counts, 2 < n := by
  apply bottleneck counts _ 2 slots
  have h := (two_each m).mp
  omega

theorem sum_copies (u value : Nat) : (List.replicate u value).sum = u*value := by
  induction u with
  | zero => simp
  | succ i ih => simp only [List.replicate_succ,List.sum_cons,ih,Nat.succ_mul]; omega

theorem fits_when_balanced (m : Nat) (workers k : Nat) (hw : workers > 0)
    (capacityOk : tasks m ≤ workers*k) :
    ∃ counts : List Nat, counts.length = workers ∧ counts.sum = tasks m ∧
      ∀ n ∈ counts, n ≤ k := by
  let a := tasks m / workers
  let b := tasks m % workers
  have bl : b < workers := Nat.mod_lt _ hw
  have vol : b + workers*a = tasks m := Nat.mod_add_div _ _
  have cap : a ≤ k := by
    apply Nat.le_of_not_lt
    intro ng
    have := Nat.mul_le_mul_left workers (show k+1 ≤ a by omega)
    rw [Nat.mul_add,Nat.mul_one] at this
    omega
  have half : b > 0 → a+1 ≤ k := by
    intro pos
    by_cases eq : a = k
    · rw [eq] at vol; omega
    · omega
  refine ⟨List.replicate b (a+1) ++ List.replicate (workers-b) a,?_,?_,?_⟩
  · simp; omega
  · simp only [List.sum_append,sum_copies,Nat.mul_add,Nat.mul_one]
    have h := Nat.sub_mul workers b a
    have g := Nat.mul_le_mul_right a (Nat.le_of_lt bl)
    omega
  · intro n member
    simp only [List.mem_append,List.mem_replicate] at member
    rcases member with ⟨nz,rfl⟩|⟨_,rfl⟩
    · exact half (by omega)
    · exact cap

#print axioms bottleneck
#print axioms third_required
#print axioms fits_when_balanced
end ClusterPacking

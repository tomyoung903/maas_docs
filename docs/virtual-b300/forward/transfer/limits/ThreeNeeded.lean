import PairData
namespace RankStudy.Units
set_option maxHeartbeats 3600000
set_option maxRecDepth 64000

theorem line {a b : Sample} (h : ns b < ns a) (t : clock b < clock a) :
    Test [a,b] := by
  let r := clock a - clock b
  let s := ns a - ns b
  have rp : 0 < r := Nat.sub_pos_of_lt t
  have sp : 0 < s := Nat.sub_pos_of_lt h
  have eq : ns a*(100*r)+clock b*(100*s) = clock a*(100*s)+ns b*(100*r) := by
    rw [show ns a = ns b + s by unfold s;omega,
        show clock a = clock b + r by unfold r;omega]
    simp only [Nat.add_mul,Nat.mul_add,Nat.mul_assoc,Nat.mul_comm,Nat.mul_left_comm,
      Nat.add_comm,Nat.add_left_comm]
  refine ⟨r,100*s,fun _ => ns b*(100*r),fun _ => clock b*(100*s),rp,by omega,?_⟩
  intro x i
  simp only [List.mem_cons,List.not_mem_nil,or_false] at i
  unfold clock at eq
  rcases i with rfl|rfl <;> simp only [Accurate,byBoard,clock] <;> omega

theorem sortedPair {a b : Sample} (ha : a ∈ panel) (hb : b ∈ panel)
    (k : ns b ≤ ns a) : Test [a,b] := by
  by_cases d : board a = board b
  · by_cases z : 97*ns a < 103*ns b
    · exact close ha hb k z
    · have cut := compatible ha hb d
      have m := (size ha).2
      exact line (by omega) (by omega)
  · exact diff d

theorem pairwise {a b : Sample} (ha : a ∈ panel) (hb : b ∈ panel) : Test [a,b] := by
  rcases Nat.le_total (ns b) (ns a) with p|p
  · exact sortedPair ha hb p
  · apply exchange _ (sortedPair hb ha p)
    intro x hx
    simp only [List.mem_cons,List.not_mem_nil,or_false] at hx ⊢
    exact hx.symm

theorem underThree {xs : List Sample} (sub : xs ⊆ panel) (h : xs.length < 3) : Test xs := by
  match xs with
  | [] =>
    have i : trial560 ∈ panel := listed (by decide +kernel)
    exact exchange (by simp) (pairwise i i)
  | [a] =>
    have i : a ∈ panel := sub (by simp)
    exact exchange (by simp) (pairwise i i)
  | [a,b] => exact pairwise (sub (by simp)) (sub (by simp))
  | _::_::_::_ => simp at h;omega

#print axioms underThree
end RankStudy.Units

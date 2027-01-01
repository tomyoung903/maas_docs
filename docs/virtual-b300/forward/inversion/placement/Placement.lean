import Realized
import Regret
import FirstAssigned
/-! These are results about the decoded FP16 cosh slice and the specified
timed machine. They do not claim a programmable B300 window size. -/
namespace Inversion.Placement
set_option maxHeartbeats 1800000

theorem fourClocks :
    sharp 2367 plan294 .free 3408 3739 3766 ∧
    sharp 2367 plan434 .free 3408 3568 3598 ∧
    sharp 2368 plan294 .free 3408 3741 3769 ∧
    sharp 2368 plan434 .free 3408 3570 3600 :=
  ⟨sharpK2367D294Free realized294, sharpK2367D434Free realized434,
   sharpK2368D294Free realized294, sharpK2368D434Free realized434⟩

theorem quotaClocks :
    sharp 2367 plan294 (.quota 93) 3408 3742 3752 ∧
    sharp 2367 plan434 (.quota 93) 3408 3568 3576 ∧
    sharp 2368 plan294 (.quota 93) 3408 3745 3754 ∧
    sharp 2368 plan434 (.quota 93) 3408 3571 3579 :=
  ⟨sharpK2367D294Budget realized294, sharpK2367D434Budget realized434,
   sharpK2368D294Budget realized294, sharpK2368D434Budget realized434⟩

theorem slowerRead (n : Nat) (hn : fits n) (f g : Choice) (p s : Agenda)
    (h : legal n plan294 f p) (k : legal n plan434 g s) :
    duration n plan434 g s 3408 + 141 ≤ duration n plan294 f p 3408 := by
  obtain ⟨a,b,c,d⟩ := fourClocks
  rcases hn with e|e <;> subst n
  · exact Nat.le_trans (Nat.add_le_add_right (b.2.1 g trivial s k).2 141)
      (a.2.1 f trivial p h).1
  · exact Nat.le_trans (Nat.add_le_add_right (d.2.1 g trivial s k).2 141)
      (c.2.1 f trivial p h).1

theorem quotaRead (n : Nat) (hn : fits n) (f g : Choice)
    (hf : count22 f 148 = 93) (hg : count22 g 148 = 93)
    (p s : Agenda) (h : legal n plan294 f p) (k : legal n plan434 g s) :
    duration n plan434 g s 3408 + 166 ≤ duration n plan294 f p 3408 := by
  obtain ⟨a,b,c,d⟩ := quotaClocks
  rcases hn with e|e <;> subst n
  · exact Nat.le_trans (Nat.add_le_add_right (b.2.1 g hg s k).2 166) (a.2.1 f hf p h).1
  · exact Nat.le_trans (Nat.add_le_add_right (d.2.1 g hg s k).2 166) (c.2.1 f hf p h).1

theorem oneAllocation :
    canSupply fixed93 ∧ inBudget fixed93 ∧ count22 fixed93 148 = 93 ∧
    realizes 2367 plan294 3408 fixed93 3742 ∧ realizes 2367 plan434 3408 fixed93 3568 ∧
    realizes 2368 plan294 3408 fixed93 3745 ∧ realizes 2368 plan434 3408 fixed93 3571 :=
  ⟨size93.1,size93.2,PolicyBalanced.size,allFour realized294 realized434⟩

theorem firstIsWorst :
    canSupply first93 ∧ inBudget first93 ∧ count22 first93 148 = 93 ∧
    realizes 2367 plan294 3408 first93 3752 ∧ realizes 2367 plan434 3408 first93 3576 ∧
    realizes 2368 plan294 3408 first93 3754 ∧ realizes 2368 plan434 3408 first93 3579 :=
  ⟨fitsFirst.1,fitsFirst.2,firstShape.1,lastFour realized294 realized434⟩

theorem minimax (v : Nat) :
    ((∃ f, inBudget f ∧ guarantee f v) ↔ 3 ≤ v) ∧
    ((∃ f, inBudget f ∧ canSupply f ∧ guarantee f v) ↔ 4 ≤ v) :=
  ⟨three realized294 realized434 v, four realized294 realized434 v⟩

#print axioms fourClocks
#print axioms quotaClocks
#print axioms slowerRead
#print axioms quotaRead
#print axioms oneAllocation
#print axioms firstIsWorst
#print axioms minimax
end Inversion.Placement

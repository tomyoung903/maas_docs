import DecodePanel
namespace Board.Decode
open Mixtures
variable {l h a z t : Int} {b : Bool} {ms : List Nat} {g : List Group} {w : Combo Nat}

def worstTest (g : List Group) (w : Combo Nat) (a z t : Int) : Bool :=
  let xs := (parts g).flatten
  decide (0 < a) && decide (sumW xs ≤ a) &&
    decide (0 ≤ t) && xs.all (fun v => decide (v.2.expense ≤ t)) &&
    decide (z * sumW w = a * t)

theorem worstCase (legal : choices ms w = true)
    (rows : g.all (inGroup (clock l h) b w) = true)
    (cols : ms.all (atColumn (clock l h) g z) = true)
    (ok : worstTest g w a z t = true) :
    sharp (clock l h) b ms (parts g) (maxError (parts g)) z a := by
  obtain ⟨pr,du⟩ := cert legal rows cols
  simp only [worstTest,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at ok
  obtain ⟨⟨⟨⟨ap,u⟩,tp⟩,m⟩,eq⟩ := ok
  exact exactWorst (clockOrdered _ _ _) ap du u pr ⟨tp,m⟩ eq

def sumTest (g : List Group) (w : Combo Nat) (a z t : Int) : Bool :=
  let xs := (parts g).flatten
  decide (0 < a) && xs.all (fun v => decide (v.1 ≤ a * v.2.rate)) &&
    decide (total xs (fun r => r.rate * r.expense) = t) &&
    decide (z * sumW w = a * t)

theorem sumCase (legal : choices ms w = true)
    (rows : g.all (inGroup (clock l h) b w) = true)
    (cols : ms.all (atColumn (clock l h) g z) = true)
    (ok : sumTest g w a z t = true) :
    sharp (clock l h) b ms (parts g) (sumError (parts g) Row.rate) z a := by
  obtain ⟨pr,du⟩ := cert legal rows cols
  simp only [sumTest,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at ok
  obtain ⟨⟨⟨ap,u⟩,eq⟩,endEq⟩ := ok
  exact exactSum (clockOrdered _ _ _) ap du u pr eq endEq

def reciprocal (g : List Group) (u : Int) : Bool :=
  decide (0 < u) && (parts g).flatten.all fun v =>
    decide (0 < v.2.low) && decide (v.2.rate * v.2.low = u)

theorem weights {u : Int} (ok : reciprocal g u = true) :
    inverse (parts g) Row.low Row.rate u := by
  simpa only [reciprocal,inverse,List.all_eq_true,Bool.and_eq_true,decide_eq_true_eq] using ok

def budget (p : PanelTimes Nat Row) (flex : Bool) (models : List Nat)
    (groups : List Group) (objective : (Row → Int) → Int → Prop)
    (factor unit x y : Int) :=
  ∃ w e t, achievable p flex models (parts groups) objective w e t ∧
    (y*factor)*t ≤ (x*unit)*sumW w

theorem exactPrice {obj : (Row → Int) → Int → Prop}
    (ok : sharp (clock l h) b ms (parts g) obj z a)
    {factor unit n d k : Int} (pos : 0 < factor) (kp : 0 < k)
    (num : factor*z = n*k) (den : unit*a = d*k)
    {x y : Int} (yp : 0 < y) :
    budget (clock l h) b ms g obj factor unit x y ↔ y*n ≤ x*d := by
  unfold budget
  rw [threshold ok (Int.mul_pos yp pos),Int.mul_assoc,Int.mul_assoc x,num,den,
    ← Int.mul_assoc,← Int.mul_assoc x]
  exact ⟨fun h => Int.le_of_mul_le_mul_right h kp,
    fun h => Int.mul_le_mul_of_nonneg_right h (Int.le_of_lt kp)⟩
#print axioms worstCase
#print axioms sumCase
#print axioms exactPrice
end Board.Decode

import IndividualRows
import DeliveryBound
open TraceBlock
namespace Distinct

def allowed (l : Nat) (r : Row) : Bool :=
  r.a ≤ r.b && r.a + 6862 ≤ r.c && r.b + 7095 ≤ r.d &&
  (r.a + 6862 != r.c || l == 925) &&
  (r.a ≤ 5295 || 12461 ≤ r.c) && (r.b ≤ 5295 || 12461 ≤ r.d) &&
  (l != 925 || (r.a == 4606 && r.c == 11468)) &&
  (l != 1156 || (r.a == 5299 && r.c == 12461))
set_option maxRecDepth 24000
set_option maxHeartbeats 25000000
theorem table : scan allowed 8192 0 trace = true := by decide +kernel
theorem available (l : Fin 8192) :
    ∃ r, lookup 0 trace l.val = some r ∧ allowed l.val r = true :=
  every table (Nat.zero_le _) l.isLt

-- Before any early transfer the program has a common prefix. The
-- boundary uses its remaining bytes, plus at least one full write.
-- Transfer masks with late reads on the short launch are enumerated
-- directly, as are the seven singleton choices in the ambiguous band.
def envelope (l mask a b : Nat) :=
  (l < 8192 ∧ ∃ r, lookup 0 trace l = some r ∧
    ((mask = 0 ∧ a = r.a ∧ b = r.c) ∨
      (0 < mask ∧ r.a ≤ a ∧ a ≤ r.b ∧ r.d ≤ b))) ∨
  (8192 ≤ l ∧ l+1 ≤ a)

theorem differences {l mask a b : Nat} (h : envelope l mask a b) :
    8193 ≤ a ∨ ((a+6862 ≤ b ∧ (a+6862 = b → l = 925 ∧ mask = 0)) ∧
                (a ≤ 5295 ∨ 12461 ≤ b)) := by
  rcases h with ⟨hi,r,get,how⟩|long
  · have good := valid table (Nat.zero_le _) hi get
    simp [allowed] at good
    omega
  · omega

theorem offset {l mask a b s x y : Nat} (run : envelope l mask a b)
    (add : Delivery.adjusted s a b x y) :
    1089152*x ≤ (1089152-38731)*2752*s ∨
    (1089152+38731)*5824*s ≤ 1089152*y ∨
    (1089152+38731)*2752*s ≤ 1089152*x := by
  obtain ⟨_,_,_⟩ := add
  rcases differences run with h|⟨⟨h,_⟩,_⟩ <;>
    have := Nat.mul_le_mul_right s h <;>
    simp only [Nat.add_mul,Nat.mul_assoc] at * <;> omega

theorem direct {l mask a b : Nat} (run : envelope l mask a b) :
    1479296*125*a ≤ (1479296-78329)*2752*254 ∨
    (1479296+78329)*5824*254 ≤ 1479296*125*b ∨
    (1479296+78329)*2752*254 ≤ 1479296*125*a := by
  have := differences run
  omega

theorem offset_sharp :
    ∃ l mask a b s x y, envelope l mask a b ∧ Delivery.adjusted s a b x y ∧
      254*x+125*b*s = 254*y+125*a*s ∧
      1089152*x = (1089152-38731)*2752*s ∧
      (1089152+38731)*5824*s = 1089152*y := by
  obtain ⟨r,get,ok⟩ := available ⟨925,by decide⟩
  change allowed 925 r = true at ok
  simp [allowed] at ok
  refine ⟨925,0,4606,11468,1089152,(1089152-38731)*2752,(1089152+38731)*5824,
      .inl ⟨by decide,r,get,.inl ⟨rfl,by omega,by omega⟩⟩,?_⟩
  unfold Delivery.adjusted
  decide +kernel

theorem direct_sharp :
    ∃ l mask a b, envelope l mask a b ∧
      (1479296-78329)*2752*254 ≤ 1479296*125*a ∧
      1479296*125*a ≤ (1479296+78329)*2752*254 ∧
      (1479296+78329)*5824*254 = 1479296*125*b := by
  obtain ⟨r,get,ok⟩ := available ⟨1156,by decide⟩
  change allowed 1156 r = true at ok
  simp [allowed] at ok
  refine ⟨1156,0,5299,12461,.inl ⟨by decide,r,get,.inl ⟨rfl,by omega,by omega⟩⟩,?_⟩
  decide +kernel

theorem changed : 100*64087 < 3*2178304 ∧ 3*1089152 < 100*38731 := by decide +kernel
#print axioms table
#print axioms offset
#print axioms direct
#print axioms offset_sharp
#print axioms direct_sharp
#print axioms changed
end Distinct

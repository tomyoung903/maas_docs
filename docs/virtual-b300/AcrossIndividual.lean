import RollingBound
import IndividualRows
/-!
Four launches and a single extra read delay. All times on the left are
virtual ticks. Observations appear only in the accuracy predicates.
The multiplication programs have two possible retirement policies.
For RMSNorm plus FP8 the envelope permits any store mask, independently.
-/
open TraceBlock
namespace AcrossIndividual

def delivery (l : Nat) (r : Row) : Bool :=
  (l < 1674 || 6877 ≤ r.a || (14552 ≤ r.c && 14552 ≤ r.d)) && (l < 1703 || 6940 ≤ r.a) &&
  (l != 878 || (r.a == 4465 && r.c == 11572)) &&
  (l != 882 || (r.a == 4477 && r.c == 11557)) &&
  (l != 1674 || (r.a == 6853 && r.c == 14552)) &&
  (l != 1703 || (r.a == 6940 && r.c == 14668))

def mult (l : Nat) (r : Row) : Bool :=
  (l != 878 || (r.b == 1258 && r.d == 6909)) &&
  (l != 882 || (r.a == 1262 && r.c == 7228)) &&
  (l != 1674 || (r.a == 2054 && r.b == 2054 && r.c == 8518 && r.d == 8483)) &&
  (l != 1703 || (r.a == 2083 && r.b == 2083 && r.c == 8584 && r.d == 8541))

set_option maxRecDepth 24000
set_option maxHeartbeats 25000000
theorem inputRows : scan delivery 8192 0 Distinct.trace = true := by decide +kernel
theorem moreRows : scan mult 4096 0 RollingRows.trace = true := by decide +kernel

-- For a nonempty mask we use both the small-run lower bound and the
-- completion bound for at least one extra transfer in the large run.
-- The exported bounds use a read-free suffix or an exhaustive short replay.
def norm (l m c d : Nat) :=
  (l < 8192 ∧ ∃ r, lookup 0 Distinct.trace l = some r ∧
       ((m = 0 ∧ c = r.a ∧ d = r.c) ∨ (0 < m ∧ r.a ≤ c ∧ r.d ≤ d))) ∨
  (8192 ≤ l ∧ l+1 ≤ c)

def runs (p : Bool) (l m a b c d : Nat) :=
  RollingRows.run p l a b ∧ norm l m c d

variable {p : Bool} {l m a b c d : Nat}

theorem split (h : runs p l m a b c d) :
    4097 ≤ a ∨ ((a ≤ 2053 ∨ 6877 ≤ c ∨ 14552 ≤ d) ∧ (a ≤ 2082 ∨ 6940 ≤ c)) := by
  obtain ⟨mul,nrm⟩ := h
  rcases mul with ⟨hi,r,get,rfl,rfl⟩|long
  · have hm := valid RollingRows.checked (Nat.zero_le _) hi get
    rcases nrm with ⟨_,s,here,amount⟩|far
    · have hd := valid inputRows (Nat.zero_le _) (show l < 8192 by omega) here
      simp only [RollingRows.test,delivery,Bool.and_eq_true,decide_eq_true_eq,
        Bool.or_eq_true,beq_iff_eq] at hm hd
      cases p <;> simp only [ite_true,Bool.false_eq_true,ite_false] <;> omega
    · omega
  · omega

-- Either short multiplication undershoots, one of the normalization
-- results overshoots, or multiplication exceeds its upper endpoint.
theorem direct (h : runs p l m a b c d) :
    184912*125*a ≤ (184912-42463)*254*1312 ∨
    (184912+42463)*254*2752 ≤ 184912*125*c ∨
    (184912+42463)*254*5824 ≤ 184912*125*d ∨
    (184912+42463)*254*1312 ≤ 184912*125*a := by
  have := split h
  omega

theorem direct_range (h : runs p l m a b c d) :
    723392*125*a ≤ (723392-144108)*254*1280 ∨
    (723392+144108)*254*2848 ≤ 723392*125*c ∨
    (723392+144108)*254*1344 ≤ 723392*125*a := by
  have := split h
  omega

-- A start cost, however large, cancels from the difference between
-- the two multiplication runs. The second may even pay a larger cost.
theorem held {s x y : Nat} (h : runs false l m a b c d)
    (add : RollingRows.corrected s a b x y) :
    RollingRows.bad 176790 1235456 s x y := RollingRows.hold h.1 add
theorem posted {s x y : Nat} (h : runs true l m a b c d)
    (add : RollingRows.corrected s a b x y) :
    RollingRows.bad 137415 1235456 s x y := RollingRows.post h.1 add

def outside (n den s x y : Nat) :=
  den*x ≤ (den-n)*1280*s ∨ (den+n)*3553*s ≤ den*y ∨ (den+n)*1344*s ≤ den*x

theorem held_range {s x y : Nat} (h : runs false l m a b c d)
    (add : RollingRows.corrected s a b x y) :
    outside 9356 68199 s x y := by
  have u := RollingRows.differences h.1
  simp only [Bool.false_eq_true,ite_false] at u
  unfold outside
  obtain ⟨_,_,_⟩ := add
  rcases u with h|⟨h,_⟩ <;> have := Nat.mul_le_mul_right s h <;>
    simp only [Nat.add_mul,Nat.mul_assoc] at * <;> omega

theorem posted_range {s x y : Nat} (h : runs true l m a b c d)
    (add : RollingRows.corrected s a b x y) :
    outside 4779 45466 s x y := by
  have u := RollingRows.differences h.1
  simp only [ite_true] at u
  unfold outside
  obtain ⟨_,_,_⟩ := add
  rcases u with h|⟨h,_⟩ <;> have := Nat.mul_le_mul_right s h <;>
    simp only [Nat.add_mul,Nat.mul_assoc] at * <;> omega
#print axioms direct
#print axioms direct_range
#print axioms posted
#print axioms held
#print axioms posted_range
#print axioms held_range

-- Numerical witnesses are used only to establish sharpness. Neither
-- the clock nor the runtime library imports this module.
def within (n den start div t measured : Nat) :=
  (den-n)*254*div*measured ≤ den*(125*t*div+254*start) ∧
  den*(125*t*div+254*start) ≤ (den+n)*254*div*measured
def attains (post range : Bool) (n den lag start div : Nat) :=
  0 < div ∧ ∃ a b c d, runs post lag 0 a b c d ∧
    within n den start div a (if range then 1280 else 1312) ∧
    within n den start div b (if range then 3553 else 3552) ∧
    within n den start div c (if range then 2848 else 2752) ∧
    within n den start div d (if range then 6049 else 5824)

theorem holdMedian : attains false false 176790 1235456 882 9713653 19304 := by
  obtain ⟨r,hr,ok⟩ := every moreRows (Nat.zero_le 882) (by decide)
  obtain ⟨u,hu,yes⟩ := every inputRows (Nat.zero_le 882) (by decide)
  simp [mult] at ok
  simp [delivery] at yes
  refine ⟨by decide,1262,7228,4477,11557,?_,?_⟩
  · exact ⟨.inl ⟨by decide,r,hr,by simp;omega,by simp;omega⟩,
           .inl ⟨by decide,u,hu,.inl ⟨rfl,by omega,by omega⟩⟩⟩
  · unfold within
    decide +kernel
#print axioms holdMedian

theorem postMedian : attains true false 137415 1235456 878 21117681 38608 := by
  obtain ⟨r,hr,ok⟩ := every moreRows (Nat.zero_le 878) (by decide)
  obtain ⟨u,hu,yes⟩ := every inputRows (Nat.zero_le 878) (by decide)
  simp [mult] at ok
  simp [delivery] at yes
  refine ⟨by decide,1258,6909,4465,11572,?_,?_⟩
  · exact ⟨.inl ⟨by decide,r,hr,by simp;omega,by simp;omega⟩,
           .inl ⟨by decide,u,hu,.inl ⟨rfl,by omega,by omega⟩⟩⟩
  · unfold within
    decide +kernel
#print axioms postMedian

theorem holdRange : attains false true 9356 68199 882 32963165 68199 := by
  obtain ⟨r,hr,ok⟩ := every moreRows (Nat.zero_le 882) (by decide)
  obtain ⟨u,hu,yes⟩ := every inputRows (Nat.zero_le 882) (by decide)
  simp [mult] at ok
  simp [delivery] at yes
  refine ⟨by decide,1262,7228,4477,11557,?_,?_⟩
  · exact ⟨.inl ⟨by decide,r,hr,by simp;omega,by simp;omega⟩,
           .inl ⟨by decide,u,hu,.inl ⟨rfl,by omega,by omega⟩⟩⟩
  · unfold within
    decide +kernel
#print axioms holdRange

theorem postRange : attains true true 4779 45466 878 11965805 22733 := by
  obtain ⟨r,hr,ok⟩ := every moreRows (Nat.zero_le 878) (by decide)
  obtain ⟨u,hu,yes⟩ := every inputRows (Nat.zero_le 878) (by decide)
  simp [mult] at ok
  simp [delivery] at yes
  refine ⟨by decide,1258,6909,4465,11572,?_,?_⟩
  · exact ⟨.inl ⟨by decide,r,hr,by simp;omega,by simp;omega⟩,
           .inl ⟨by decide,u,hu,.inl ⟨rfl,by omega,by omega⟩⟩⟩
  · unfold within
    decide +kernel
#print axioms postRange

theorem plainHeld : attains false false 42463 184912 1674 0 1 := by
  obtain ⟨r,hr,ok⟩ := every moreRows (Nat.zero_le 1674) (by decide)
  obtain ⟨u,hu,yes⟩ := every inputRows (Nat.zero_le 1674) (by decide)
  simp [mult] at ok
  simp [delivery] at yes
  refine ⟨by decide,2054,8518,6853,14552,?_,?_⟩
  · exact ⟨.inl ⟨by decide,r,hr,by simp;omega,by simp;omega⟩,
           .inl ⟨by decide,u,hu,.inl ⟨rfl,by omega,by omega⟩⟩⟩
  · unfold within
    decide +kernel
#print axioms plainHeld

theorem plainPosted : attains true false 42463 184912 1674 0 1 := by
  obtain ⟨r,hr,ok⟩ := every moreRows (Nat.zero_le 1674) (by decide)
  obtain ⟨u,hu,yes⟩ := every inputRows (Nat.zero_le 1674) (by decide)
  simp [mult] at ok
  simp [delivery] at yes
  refine ⟨by decide,2054,8483,6853,14552,?_,?_⟩
  · exact ⟨.inl ⟨by decide,r,hr,by simp;omega,by simp;omega⟩,
           .inl ⟨by decide,u,hu,.inl ⟨rfl,by omega,by omega⟩⟩⟩
  · unfold within
    decide +kernel
#print axioms plainPosted

theorem plainRangeHeld : attains false true 144108 723392 1703 0 1 := by
  obtain ⟨r,hr,ok⟩ := every moreRows (Nat.zero_le 1703) (by decide)
  obtain ⟨u,hu,yes⟩ := every inputRows (Nat.zero_le 1703) (by decide)
  simp [mult] at ok
  simp [delivery] at yes
  refine ⟨by decide,2083,8584,6940,14668,?_,?_⟩
  · exact ⟨.inl ⟨by decide,r,hr,by simp;omega,by simp;omega⟩,
           .inl ⟨by decide,u,hu,.inl ⟨rfl,by omega,by omega⟩⟩⟩
  · unfold within
    decide +kernel
#print axioms plainRangeHeld

theorem plainRangePosted : attains true true 144108 723392 1703 0 1 := by
  obtain ⟨r,hr,ok⟩ := every moreRows (Nat.zero_le 1703) (by decide)
  obtain ⟨u,hu,yes⟩ := every inputRows (Nat.zero_le 1703) (by decide)
  simp [mult] at ok
  simp [delivery] at yes
  refine ⟨by decide,2083,8541,6940,14668,?_,?_⟩
  · exact ⟨.inl ⟨by decide,r,hr,by simp;omega,by simp;omega⟩,
           .inl ⟨by decide,u,hu,.inl ⟨rfl,by omega,by omega⟩⟩⟩
  · unfold within
    decide +kernel
#print axioms plainRangePosted
end AcrossIndividual

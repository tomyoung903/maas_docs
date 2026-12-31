import PriceComplete
import PriceLedger
/-!
A short certificate that every set of at most three calls admits a
(possibly different) common law. No separate fee is used for each row
in that law. The fee for the triple is the median of three witnesses.
-/
namespace PriceLocal
open DurationOrder DurationTable ClockEvidence PriceIntervals PriceLimit PriceData PriceLedger
set_option maxRecDepth 8192
set_option maxHeartbeats 14000000

def domain := world data (by decide +kernel)
theorem positive (i : I) (k : Col) : 0 < coords i k :=
  of_decide_eq_true (List.all_eq_true.mp (List.all_eq_true.mp good _ i.property)
      k (List.mem_finRange k))

def L (t : Target) (i : I) := 97*low t i
def H (t : Target) (i : I) := 103*high t i
def M (i : I) := i.val.misses
def works (t : Target) := could coords (L t) (H t) M
def linked (t : Target) (i j : I) (z : Nat) :=
  edge coords (L t) (H t) M 10 i j z ∧ edge coords (L t) (H t) M 10 j i z

theorem transfer (t : Target) (i j : I) : Band (linked t i j) := by
  intro a b c u v r s
  exact ⟨band coords (L t) (H t) M 10 positive i j a b c u.1 v.1 r s,
    band coords (L t) (H t) M 10 positive j i a b c u.2 v.2 r s⟩

theorem self (t : Target) {i j : I} {z : Nat}
    (ht : L t i ≤ H t i) (p : linked t i j z) :
    edge coords (L t) (H t) M 10 i i z :=
  ⟨p.1.1,p.1.1,⟨0,by decide⟩,
     Nat.add_le_add_right (Nat.mul_le_mul_right _ (Nat.mul_le_mul_left _ ht)) _⟩

theorem triples (t : Target) (w : I → Nat)
    (h : ∀ i, L t i ≤ H t i)
    (both : ∀ i j, linked t i j (w i) ∧ linked t i j (w j))
    (i j k : I) : works t [i,j,k] := by
  let z := median (w i) (w j) (w k)
  obtain ⟨ab,ac,bc⟩ := between (w i) (w j) (w k)
  have a := transfer t i j _ _ z (both i j).1 (both i j).2 ab.1 ab.2
  have b := transfer t i k _ _ z (both i k).1 (both i k).2 ac.1 ac.2
  have c := transfer t j k _ _ z (both j k).1 (both j k).2 bc.1 bc.2
  apply extendOn domain coords (L t) (H t) M positive [i,j,k] (by simp) 10 z (by decide)
  intro r hr s hs
  simp only [List.mem_cons,List.not_mem_nil,or_false] at hr hs
  rcases hr with rfl|rfl|rfl <;> rcases hs with rfl|rfl|rfl
  · exact self t (h _) a
  · exact a.1
  · exact b.1
  · exact a.2
  · exact self t (h _) c
  · exact c.1
  · exact b.2
  · exact c.2
  · exact self t (h _) (show linked _ _ _ _ from ⟨b.2,b.1⟩)

def price (code : Nat) (r : Row) := (code >>> (3*r.id)) % 8
def tested (t : Target) (code : Nat) (i j : Row) :=
  let k := choose i j
  let x := atCol i k
  let y := atCol j k
  let a := 10*(97*t.lo i)
  let b := 10*(103*t.hi j)
  let c := 10*(103*t.hi i)
  let verify := fun z => decide (z*i.misses ≤ c) && decide (z*j.misses ≤ b) &&
      decide (a*y+z*(j.misses*x) ≤ b*x+z*(i.misses*y))
  decide (97*t.lo i ≤ 103*t.hi i) && verify (price code i) && verify (price code j)

def scans (t : Target) (code : Nat) (rs : List Row) :=
  ∀ i ∈ rs, ∀ j ∈ data, tested t code i j = true
theorem chunk {t code rs} (h : rs.all (fun i => data.all (tested t code i)) = true) :
    scans t code rs := fun i hi => List.all_eq_true.mp (List.all_eq_true.mp h i hi)
theorem cat {t code a b} (l : scans t code a) (r : scans t code b) :
    scans t code (a ++ b) := by
  intro i h
  exact (List.mem_append.mp h).elim (l i) (r i)

theorem allSmall (t : Target) (code : Nat) (ok : scans t code data) :
    ∀ i j k, works t [i,j,k] := by
  let w := fun i : I => price code i.val
  have test (i j : I) : L t i ≤ H t i ∧
      edge coords (L t) (H t) M 10 i j (w i) ∧
      edge coords (L t) (H t) M 10 i j (w j) := by
    have a := ok _ i.property _ j.property
    simp only [tested, Bool.and_eq_true,decide_eq_true_eq] at a
    obtain ⟨⟨h,⟨⟨u,v⟩,b⟩⟩,⟨⟨r,s⟩,c⟩⟩ := a
    exact ⟨h,⟨u,v,choose i.val j.val,b⟩,r,s,choose i.val j.val,c⟩
  exact triples t w (fun i => (test i i).1) (fun i j =>
    ⟨⟨(test i j).2.1,(test j i).2.2⟩,⟨(test i j).2.2,(test j i).2.1⟩⟩)

theorem obstruction (t : Target) (ht : t = .a ∨ t = .b ∨ t = .both) :
    ¬ works t [first,next,small,large] := by
  rintro ⟨f,q⟩
  apply anyPrice t ht f.den f.positive f.base f.price
  have sub (i : I) (hi : i ∈ [first,next,small,large]) :
      DurationCover.Fits (fun r => low t r-100) (fun r => high t r+100) 3 100 f.den
        (combine f.base (fun r => f.price*count missCol r)) i := by
    have a := q i hi
    have c : count missCol i = M i :=
      of_decide_eq_true (List.all_eq_true.mp missMatches _ i.property)
    simp only [DurationCover.Fits, combine, c]
    exact ⟨Nat.le_trans (Nat.mul_le_mul_left _ (Nat.mul_le_mul_left _ (Nat.sub_le _ _))) a.1,
      Nat.le_trans a.2 (Nat.mul_le_mul_left _ (Nat.mul_le_mul_left _ (Nat.le_add_right _ _)))⟩
  exact ⟨sub first (by simp),sub next (by simp),sub small (by simp),sub large (by simp)⟩

def sharpOn (t : Target) :=
  (∀ i j k, works t [i,j,k]) ∧ ¬ works t [first,next,small,large] ∧
  ¬ works t domain.rows

theorem certify (t : Target) (ht : t = .a ∨ t = .b ∨ t = .both) (code : Nat)
    (ok : scans t code data) : sharpOn t := by
  have imp := obstruction t ht
  exact ⟨allSmall t code ok,imp,fun bad =>
    imp ((PriceIntervals.four domain coords (L t) (H t) M positive).mp bad first next small large)⟩

#print axioms positive
#print axioms triples
#print axioms allSmall
#print axioms obstruction
#print axioms certify
end PriceLocal

import PriceLimit
namespace PriceTriples
open PriceLimit PriceData DurationCover DurationTable DurationOrder ClockEvidence

set_option maxHeartbeats 24000000
set_option maxRecDepth 12000
/-- Field numbers are zero based. Each of 24 variants has 38 fields.
    Index 5 is total wait, 28 is traffic for the length array. -/
def thirty (k : Field) :=
  k.val%38 == 28 || (k.val%38 == 5 && decide (12 ≤ k.val/38) && k.val/38%2 == 1)
def five (k : Field) := thirty k && k.val%38 == 5 && k.val/38 != 21

def same : Comparison :=
  ⟨⟨r8,by decide +kernel⟩,⟨r9,by decide +kernel⟩,⟨r104,by decide +kernel⟩,14,1,thirty⟩
def nine : Comparison :=
  ⟨⟨r2,by decide +kernel⟩,⟨r3,by decide +kernel⟩,⟨r98,by decide +kernel⟩,8,1,five⟩
def both : Comparison :=
  ⟨⟨r0,by decide +kernel⟩,⟨r3,by decide +kernel⟩,⟨r98,by decide +kernel⟩,8,1,five⟩

theorem numbers :
    (allFields.filter thirty).length = 30 ∧
    (allFields.filter five).map (fun x => x.val/38) = [13,15,17,19,23] ∧
    (allFields.filter (omits same)).length + cols.length = 987 ∧
    (allFields.filter (omits nine)).length + cols.length = 1012 := by decide +kernel

theorem first : checked same = true := by decide +kernel
theorem second : checked nine = true := by decide +kernel
theorem third : checked both = true := by decide +kernel

theorem threeA : conclusion same .a :=
  certify goala ProofA.proved same first (by decide +kernel) (by decide +kernel)
theorem threeB : conclusion same .b :=
  certify goalb ProofB.proved same first (by decide +kernel) (by decide +kernel)
theorem shared : conclusion same .both :=
  certify goalboth ProofBoth.proved same first (by decide +kernel) (by decide +kernel)
theorem fiveB : conclusion nine .b :=
  certify goalb ProofB.proved nine second (by decide +kernel) (by decide +kernel)
theorem fiveBoth : conclusion both .both :=
  certify goalboth ProofBoth.proved both third (by decide +kernel) (by decide +kernel)

#print axioms numbers
#print axioms first
#print axioms second
#print axioms third
#print axioms threeA
#print axioms threeB
#print axioms shared
#print axioms fiveB
#print axioms fiveBoth
end PriceTriples

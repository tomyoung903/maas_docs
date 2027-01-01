import Choices
import Additive
open Corrections
namespace ExactBounds
theorem boundAMedianAllFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAMedianAll.instances false e d ↔ 4667*d ≤ 27360*e := by
  exact (exactIntervals _ _ _ _ (produce AddAMedianAll.Fixed.audited).2 pos p q).trans
    (AddAMedianAll.Fixed.optimal e d pos)
#print axioms boundAMedianAllFixed
theorem boundAMedianAllFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAMedianAll.instances true e d ↔ 45974619*d ≤ 274370845*e := by
  exact (exactIntervals _ _ _ _ (produce AddAMedianAll.Free.audited).2 pos p q).trans
    (AddAMedianAll.Free.optimal e d pos)
#print axioms boundAMedianAllFree
theorem boundAMedianOtherFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAMedianOther.instances false e d ↔ 4667*d ≤ 27360*e := by
  exact (exactIntervals _ _ _ _ (produce AddAMedianOther.Fixed.audited).2 pos p q).trans
    (AddAMedianOther.Fixed.optimal e d pos)
#print axioms boundAMedianOtherFixed
theorem boundAMedianOtherFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAMedianOther.instances true e d ↔ 45974619*d ≤ 274370845*e := by
  exact (exactIntervals _ _ _ _ (produce AddAMedianOther.Free.audited).2 pos p q).trans
    (AddAMedianOther.Free.optimal e d pos)
#print axioms boundAMedianOtherFree
theorem boundAMedianSpecialFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAMedianSpecial.instances false e d ↔ 326*d ≤ 2259*e := by
  exact (exactIntervals _ _ _ _ (produce AddAMedianSpecial.Fixed.audited).2 pos p q).trans
    (AddAMedianSpecial.Fixed.optimal e d pos)
#print axioms boundAMedianSpecialFixed
theorem boundAMedianSpecialFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAMedianSpecial.instances true e d ↔ 240690391*d ≤ 2022176873*e := by
  exact (exactIntervals _ _ _ _ (produce AddAMedianSpecial.Free.audited).2 pos p q).trans
    (AddAMedianSpecial.Free.optimal e d pos)
#print axioms boundAMedianSpecialFree
theorem boundAMedianUnaryFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAMedianUnary.instances false e d ↔ 928*d ≤ 6045*e := by
  exact (exactIntervals _ _ _ _ (produce AddAMedianUnary.Fixed.audited).2 pos p q).trans
    (AddAMedianUnary.Fixed.optimal e d pos)
#print axioms boundAMedianUnaryFixed
theorem boundAMedianUnaryFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAMedianUnary.instances true e d ↔ 126390631*d ≤ 1001023033*e := by
  exact (exactIntervals _ _ _ _ (produce AddAMedianUnary.Free.audited).2 pos p q).trans
    (AddAMedianUnary.Free.optimal e d pos)
#print axioms boundAMedianUnaryFree
theorem boundARangeAllFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddARangeAll.instances false e d ↔ 4249*d ≤ 27008*e := by
  exact (exactIntervals _ _ _ _ (produce AddARangeAll.Fixed.audited).2 pos p q).trans
    (AddARangeAll.Fixed.optimal e d pos)
#print axioms boundARangeAllFixed
theorem boundARangeAllFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddARangeAll.instances true e d ↔ 28873247*d ≤ 187708944*e := by
  exact (exactIntervals _ _ _ _ (produce AddARangeAll.Free.audited).2 pos p q).trans
    (AddARangeAll.Free.optimal e d pos)
#print axioms boundARangeAllFree
theorem boundARangeOtherFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddARangeOther.instances false e d ↔ 4249*d ≤ 27008*e := by
  exact (exactIntervals _ _ _ _ (produce AddARangeOther.Fixed.audited).2 pos p q).trans
    (AddARangeOther.Fixed.optimal e d pos)
#print axioms boundARangeOtherFixed
theorem boundARangeOtherFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddARangeOther.instances true e d ↔ 20720033*d ≤ 135608576*e := by
  exact (exactIntervals _ _ _ _ (produce AddARangeOther.Free.audited).2 pos p q).trans
    (AddARangeOther.Free.optimal e d pos)
#print axioms boundARangeOtherFree
theorem boundARangeSpecialFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddARangeSpecial.instances false e d ↔ 8066*d ≤ 61281*e := by
  exact (exactIntervals _ _ _ _ (produce AddARangeSpecial.Fixed.audited).2 pos p q).trans
    (AddARangeSpecial.Fixed.optimal e d pos)
#print axioms boundARangeSpecialFixed
theorem boundARangeSpecialFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddARangeSpecial.instances true e d ↔ 16881873*d ≤ 156167279*e := by
  exact (exactIntervals _ _ _ _ (produce AddARangeSpecial.Free.audited).2 pos p q).trans
    (AddARangeSpecial.Free.optimal e d pos)
#print axioms boundARangeSpecialFree
theorem boundARangeUnaryFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddARangeUnary.instances false e d ↔ 269*d ≤ 1896*e := by
  exact (exactIntervals _ _ _ _ (produce AddARangeUnary.Fixed.audited).2 pos p q).trans
    (AddARangeUnary.Fixed.optimal e d pos)
#print axioms boundARangeUnaryFixed
theorem boundARangeUnaryFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddARangeUnary.instances true e d ↔ 116625291*d ≤ 1004172847*e := by
  exact (exactIntervals _ _ _ _ (produce AddARangeUnary.Free.audited).2 pos p q).trans
    (AddARangeUnary.Free.optimal e d pos)
#print axioms boundARangeUnaryFree
theorem boundAWideAllFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAWideAll.instances false e d ↔ 4121*d ≤ 27008*e := by
  exact (exactIntervals _ _ _ _ (produce AddAWideAll.Fixed.audited).2 pos p q).trans
    (AddAWideAll.Fixed.optimal e d pos)
#print axioms boundAWideAllFixed
theorem boundAWideAllFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAWideAll.instances true e d ↔ 9342261*d ≤ 62569648*e := by
  exact (exactIntervals _ _ _ _ (produce AddAWideAll.Free.audited).2 pos p q).trans
    (AddAWideAll.Free.optimal e d pos)
#print axioms boundAWideAllFree
theorem boundAWideOtherFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAWideOther.instances false e d ↔ 4121*d ≤ 27008*e := by
  exact (exactIntervals _ _ _ _ (produce AddAWideOther.Fixed.audited).2 pos p q).trans
    (AddAWideOther.Fixed.optimal e d pos)
#print axioms boundAWideOtherFixed
theorem boundAWideOtherFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAWideOther.instances true e d ↔ 20087137*d ≤ 135608576*e := by
  exact (exactIntervals _ _ _ _ (produce AddAWideOther.Free.audited).2 pos p q).trans
    (AddAWideOther.Free.optimal e d pos)
#print axioms boundAWideOtherFree
theorem boundAWideSpecialFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAWideSpecial.instances false e d ↔ 882*d ≤ 6809*e := by
  exact (exactIntervals _ _ _ _ (produce AddAWideSpecial.Fixed.audited).2 pos p q).trans
    (AddAWideSpecial.Fixed.optimal e d pos)
#print axioms boundAWideSpecialFixed
theorem boundAWideSpecialFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAWideSpecial.instances true e d ↔ 215576861*d ≤ 2030174627*e := by
  exact (exactIntervals _ _ _ _ (produce AddAWideSpecial.Free.audited).2 pos p q).trans
    (AddAWideSpecial.Free.optimal e d pos)
#print axioms boundAWideSpecialFree
theorem boundAWideUnaryFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAWideUnary.instances false e d ↔ 265*d ≤ 1896*e := by
  exact (exactIntervals _ _ _ _ (produce AddAWideUnary.Fixed.audited).2 pos p q).trans
    (AddAWideUnary.Fixed.optimal e d pos)
#print axioms boundAWideUnaryFixed
theorem boundAWideUnaryFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddAWideUnary.instances true e d ↔ 114685579*d ≤ 1004172847*e := by
  exact (exactIntervals _ _ _ _ (produce AddAWideUnary.Free.audited).2 pos p q).trans
    (AddAWideUnary.Free.optimal e d pos)
#print axioms boundAWideUnaryFree
theorem boundBMedianAllFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBMedianAll.instances false e d ↔ 4573*d ≤ 27072*e := by
  exact (exactIntervals _ _ _ _ (produce AddBMedianAll.Fixed.audited).2 pos p q).trans
    (AddBMedianAll.Fixed.optimal e d pos)
#print axioms boundBMedianAllFixed
theorem boundBMedianAllFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBMedianAll.instances true e d ↔ 12477849*d ≤ 75174823*e := by
  exact (exactIntervals _ _ _ _ (produce AddBMedianAll.Free.audited).2 pos p q).trans
    (AddBMedianAll.Free.optimal e d pos)
#print axioms boundBMedianAllFree
theorem boundBMedianOtherFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBMedianOther.instances false e d ↔ 4573*d ≤ 27072*e := by
  exact (exactIntervals _ _ _ _ (produce AddBMedianOther.Fixed.audited).2 pos p q).trans
    (AddBMedianOther.Fixed.optimal e d pos)
#print axioms boundBMedianOtherFixed
theorem boundBMedianOtherFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBMedianOther.instances true e d ↔ 352087*d ≤ 2121623*e := by
  exact (exactIntervals _ _ _ _ (produce AddBMedianOther.Free.audited).2 pos p q).trans
    (AddBMedianOther.Free.optimal e d pos)
#print axioms boundBMedianOtherFree
theorem boundBMedianSpecialFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBMedianSpecial.instances false e d ↔ 8579*d ≤ 61120*e := by
  exact (exactIntervals _ _ _ _ (produce AddBMedianSpecial.Fixed.audited).2 pos p q).trans
    (AddBMedianSpecial.Fixed.optimal e d pos)
#print axioms boundBMedianSpecialFixed
theorem boundBMedianSpecialFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBMedianSpecial.instances true e d ↔ 272099*d ≤ 2340125*e := by
  exact (exactIntervals _ _ _ _ (produce AddBMedianSpecial.Free.audited).2 pos p q).trans
    (AddBMedianSpecial.Free.optimal e d pos)
#print axioms boundBMedianSpecialFree
theorem boundBMedianUnaryFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBMedianUnary.instances false e d ↔ 9217*d ≤ 60481*e := by
  exact (exactIntervals _ _ _ _ (produce AddBMedianUnary.Fixed.audited).2 pos p q).trans
    (AddBMedianUnary.Fixed.optimal e d pos)
#print axioms boundBMedianUnaryFixed
theorem boundBMedianUnaryFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBMedianUnary.instances true e d ↔ 41885983*d ≤ 333213537*e := by
  exact (exactIntervals _ _ _ _ (produce AddBMedianUnary.Free.audited).2 pos p q).trans
    (AddBMedianUnary.Free.optimal e d pos)
#print axioms boundBMedianUnaryFree
theorem boundBRangeAllFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBRangeAll.instances false e d ↔ 4411*d ≤ 26976*e := by
  exact (exactIntervals _ _ _ _ (produce AddBRangeAll.Fixed.audited).2 pos p q).trans
    (AddBRangeAll.Fixed.optimal e d pos)
#print axioms boundBRangeAllFixed
theorem boundBRangeAllFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBRangeAll.instances true e d ↔ 71491423*d ≤ 448516413*e := by
  exact (exactIntervals _ _ _ _ (produce AddBRangeAll.Free.audited).2 pos p q).trans
    (AddBRangeAll.Free.optimal e d pos)
#print axioms boundBRangeAllFree
theorem boundBRangeOtherFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBRangeOther.instances false e d ↔ 4411*d ≤ 26976*e := by
  exact (exactIntervals _ _ _ _ (produce AddBRangeOther.Fixed.audited).2 pos p q).trans
    (AddBRangeOther.Fixed.optimal e d pos)
#print axioms boundBRangeOtherFixed
theorem boundBRangeOtherFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBRangeOther.instances true e d ↔ 21532047*d ≤ 135438992*e := by
  exact (exactIntervals _ _ _ _ (produce AddBRangeOther.Free.audited).2 pos p q).trans
    (AddBRangeOther.Free.optimal e d pos)
#print axioms boundBRangeOtherFree
theorem boundBRangeSpecialFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBRangeSpecial.instances false e d ↔ 2689*d ≤ 20384*e := by
  exact (exactIntervals _ _ _ _ (produce AddBRangeSpecial.Fixed.audited).2 pos p q).trans
    (AddBRangeSpecial.Fixed.optimal e d pos)
#print axioms boundBRangeSpecialFixed
theorem boundBRangeSpecialFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBRangeSpecial.instances true e d ↔ 3431725*d ≤ 31670899*e := by
  exact (exactIntervals _ _ _ _ (produce AddBRangeSpecial.Free.audited).2 pos p q).trans
    (AddBRangeSpecial.Free.optimal e d pos)
#print axioms boundBRangeSpecialFree
theorem boundBRangeUnaryFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBRangeUnary.instances false e d ↔ 8571*d ≤ 60767*e := by
  exact (exactIntervals _ _ _ _ (produce AddBRangeUnary.Fixed.audited).2 pos p q).trans
    (AddBRangeUnary.Fixed.optimal e d pos)
#print axioms boundBRangeUnaryFixed
theorem boundBRangeUnaryFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBRangeUnary.instances true e d ↔ 115847771*d ≤ 1002215840*e := by
  exact (exactIntervals _ _ _ _ (produce AddBRangeUnary.Free.audited).2 pos p q).trans
    (AddBRangeUnary.Free.optimal e d pos)
#print axioms boundBRangeUnaryFree
theorem boundBWideAllFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBWideAll.instances false e d ↔ 4283*d ≤ 26976*e := by
  exact (exactIntervals _ _ _ _ (produce AddBWideAll.Fixed.audited).2 pos p q).trans
    (AddBWideAll.Fixed.optimal e d pos)
#print axioms boundBWideAllFixed
theorem boundBWideAllFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBWideAll.instances true e d ↔ 58052311*d ≤ 374920477*e := by
  exact (exactIntervals _ _ _ _ (produce AddBWideAll.Free.audited).2 pos p q).trans
    (AddBWideAll.Free.optimal e d pos)
#print axioms boundBWideAllFree
theorem boundBWideOtherFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBWideOther.instances false e d ↔ 4283*d ≤ 26976*e := by
  exact (exactIntervals _ _ _ _ (produce AddBWideOther.Fixed.audited).2 pos p q).trans
    (AddBWideOther.Fixed.optimal e d pos)
#print axioms boundBWideOtherFixed
theorem boundBWideOtherFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBWideOther.instances true e d ↔ 1607627*d ≤ 10418384*e := by
  exact (exactIntervals _ _ _ _ (produce AddBWideOther.Free.audited).2 pos p q).trans
    (AddBWideOther.Free.optimal e d pos)
#print axioms boundBWideOtherFree
theorem boundBWideSpecialFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBWideSpecial.instances false e d ↔ 7939*d ≤ 61152*e := by
  exact (exactIntervals _ _ _ _ (produce AddBWideSpecial.Fixed.audited).2 pos p q).trans
    (AddBWideSpecial.Fixed.optimal e d pos)
#print axioms boundBWideSpecialFixed
theorem boundBWideSpecialFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBWideSpecial.instances true e d ↔ 3370985*d ≤ 31670899*e := by
  exact (exactIntervals _ _ _ _ (produce AddBWideSpecial.Free.audited).2 pos p q).trans
    (AddBWideSpecial.Free.optimal e d pos)
#print axioms boundBWideSpecialFree
theorem boundBWideUnaryFixed (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBWideUnary.instances false e d ↔ 8443*d ≤ 60767*e := by
  exact (exactIntervals _ _ _ _ (produce AddBWideUnary.Fixed.audited).2 pos p q).trans
    (AddBWideUnary.Fixed.optimal e d pos)
#print axioms boundBWideUnaryFixed
theorem boundBWideUnaryFree (e d : Int) (pos : 0 < d) (p : 0 ≤ e) (q : e ≤ d) :
    realizable AddBWideUnary.instances true e d ↔ 113969499*d ≤ 1002215840*e := by
  exact (exactIntervals _ _ _ _ (produce AddBWideUnary.Free.audited).2 pos p q).trans
    (AddBWideUnary.Free.optimal e d pos)
#print axioms boundBWideUnaryFree
end ExactBounds

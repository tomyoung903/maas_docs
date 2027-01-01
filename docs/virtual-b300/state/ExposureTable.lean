import ExposurePart00
import ExposurePart01
import ExposurePart02
import ExposurePart03
import ExposurePart04
import ExposurePart05
import ExposurePart06
import ExposurePart07
import ExposurePart08
import ExposurePart09
import ExposurePart10
import ExposurePart11
import ExposurePart12
import ExposurePart13
import ExposurePart14
import ExposurePart15
import ExposurePart16
import ExposurePart17
import ExposurePart18
import ExposurePart19
import ExposurePart20
import ExposurePart21
import ExposurePart22
import ExposurePart23
import ExposurePart24
import ExposurePart25
import ExposurePart26
import ExposurePart27
import ExposurePart28
import ExposurePart29
import ExposurePart30
import ExposurePart31
import ExposurePart32
import ExposurePart33
import ExposurePart34
import ExposurePart35
import ExposurePart36
import ExposurePart37

namespace PairedChange
set_option maxRecDepth 65536
set_option maxHeartbeats 80000000
def cases := (((((row0 ++ row1) ++ (row2 ++ row3)) ++ ((row4 ++ row5) ++ (row6 ++ (row7 ++ row8)))) ++ (((row9 ++ row10) ++ (row11 ++ (row12 ++ row13))) ++ ((row14 ++ row15) ++ (row16 ++ (row17 ++ row18))))) ++ ((((row19 ++ row20) ++ (row21 ++ row22)) ++ ((row23 ++ row24) ++ (row25 ++ (row26 ++ row27)))) ++ (((row28 ++ row29) ++ (row30 ++ (row31 ++ row32))) ++ ((row33 ++ row34) ++ (row35 ++ (row36 ++ row37))))))
def summary : Stats := ⟨456,3441,18012887,-1116264,-2626966,312452,true⟩
theorem tally : score cases = summary := by
  simp only [cases,combine,read0,read1,read2,read3,read4,read5,read6,read7,read8,read9,read10,read11,read12,read13,read14,read15,read16,read17,read18,read19,read20,read21,read22,read23,read24,read25,read26,read27,read28,read29,read30,read31,read32,read33,read34,read35,read36,read37]
  rfl
theorem certified : Sharp cases summary := by
  rw [← tally]
  apply global
  rw [tally]
  decide
#print axioms tally
#print axioms certified
end PairedChange

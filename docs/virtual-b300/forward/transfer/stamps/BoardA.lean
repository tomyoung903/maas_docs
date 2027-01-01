import Book
import LedgerPart0
import LedgerPart1
import LedgerPart2
import LedgerPart3
import LedgerPart4
import LedgerPart5
import LedgerPart6
import LedgerPart7
import LedgerPart8
import LedgerPart9
import LedgerPart10
import LedgerPart11
import LedgerPart12
import LedgerPart13
import LedgerPart14
import LedgerPart15
import LedgerPart16
import LedgerPart17
import LedgerPart18
import LedgerPart19
import LedgerPart20
import LedgerPart21
import LedgerPart22
import LedgerPart23
import LedgerPart24
import LedgerPart25
import LedgerPart26
import LedgerPart27
import LedgerPart28
import LedgerPart29
import LedgerPart30
import LedgerPart31
import LedgerPart32
import LedgerPart33
import LedgerPart34
namespace Stamp
set_option maxHeartbeats 80000000
set_option maxRecDepth 64000

def rowsA : List Row :=
  rows0 ++
  rows1 ++
  rows2 ++
  rows3 ++
  rows4 ++
  rows5 ++
  rows6 ++
  rows7 ++
  rows8 ++
  rows9 ++
  rows10 ++
  rows11 ++
  rows12 ++
  rows13 ++
  rows14 ++
  rows15 ++
  rows16 ++
  rows17 ++
  rows18 ++
  rows19 ++
  rows20 ++
  rows21 ++
  rows22 ++
  rows23 ++
  rows24 ++
  rows25 ++
  rows26 ++
  rows27 ++
  rows28 ++
  rows29 ++
  rows30 ++
  rows31 ++
  rows32 ++
  rows33 ++
  rows34

theorem checkedA : rowsA.all complete = true := by
  simp only [rowsA, List.all_append, Bool.and_self,
    rows0ok, rows1ok, rows2ok, rows3ok, rows4ok, rows5ok, rows6ok, rows7ok, rows8ok, rows9ok, rows10ok, rows11ok, rows12ok, rows13ok, rows14ok, rows15ok, rows16ok, rows17ok, rows18ok, rows19ok, rows20ok, rows21ok, rows22ok, rows23ok, rows24ok, rows25ok, rows26ok, rows27ok, rows28ok, rows29ok, rows30ok, rows31ok, rows32ok, rows33ok, rows34ok]

theorem tallyA : count rowsA = ⟨560,200,234,135,164,18,25,3,270,135⟩ := by decide +kernel
theorem subsetA : countsSmall rowsA = (140,27,0) := by decide +kernel

theorem fullA (v : Ratio) : allAt rowsA false v ↔ below ⟨11171,12934⟩ v :=
  threshold checkedA (by decide +kernel) (by decide) v

theorem trimA (v : Ratio) : allAt rowsA true v ↔ below ⟨7803,9334⟩ v :=
  threshold checkedA (by decide +kernel) (by decide) v

theorem uniqueFailureA (b : Bool) (r : Ratio) (h : 17*r.bot ≤ r.top) : ¬ shared rowsA b r :=
  notShared (i:=556) (j:=214) checkedA (by cases b <;> decide +kernel) r h

#print axioms checkedA
#print axioms tallyA
#print axioms subsetA
#print axioms fullA
#print axioms trimA
#print axioms uniqueFailureA
end Stamp

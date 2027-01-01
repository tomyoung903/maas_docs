import Book
import LedgerPart35
import LedgerPart36
import LedgerPart37
import LedgerPart38
import LedgerPart39
import LedgerPart40
import LedgerPart41
import LedgerPart42
import LedgerPart43
import LedgerPart44
import LedgerPart45
import LedgerPart46
import LedgerPart47
import LedgerPart48
import LedgerPart49
import LedgerPart50
import LedgerPart51
import LedgerPart52
import LedgerPart53
import LedgerPart54
import LedgerPart55
import LedgerPart56
import LedgerPart57
import LedgerPart58
import LedgerPart59
import LedgerPart60
import LedgerPart61
import LedgerPart62
import LedgerPart63
import LedgerPart64
import LedgerPart65
import LedgerPart66
import LedgerPart67
import LedgerPart68
import LedgerPart69
namespace Stamp
set_option maxHeartbeats 80000000
set_option maxRecDepth 64000

def rowsB : List Row :=
  rows35 ++
  rows36 ++
  rows37 ++
  rows38 ++
  rows39 ++
  rows40 ++
  rows41 ++
  rows42 ++
  rows43 ++
  rows44 ++
  rows45 ++
  rows46 ++
  rows47 ++
  rows48 ++
  rows49 ++
  rows50 ++
  rows51 ++
  rows52 ++
  rows53 ++
  rows54 ++
  rows55 ++
  rows56 ++
  rows57 ++
  rows58 ++
  rows59 ++
  rows60 ++
  rows61 ++
  rows62 ++
  rows63 ++
  rows64 ++
  rows65 ++
  rows66 ++
  rows67 ++
  rows68 ++
  rows69

theorem checkedB : rowsB.all complete = true := by
  simp only [rowsB, List.all_append, Bool.and_self,
    rows35ok, rows36ok, rows37ok, rows38ok, rows39ok, rows40ok, rows41ok, rows42ok, rows43ok, rows44ok, rows45ok, rows46ok, rows47ok, rows48ok, rows49ok, rows50ok, rows51ok, rows52ok, rows53ok, rows54ok, rows55ok, rows56ok, rows57ok, rows58ok, rows59ok, rows60ok, rows61ok, rows62ok, rows63ok, rows64ok, rows65ok, rows66ok, rows67ok, rows68ok, rows69ok]

theorem tallyB : count rowsB = ⟨560,158,187,110,145,19,25,1,270,138⟩ := by decide +kernel
theorem subsetB : countsSmall rowsB = (140,31,0) := by decide +kernel

theorem fullB (v : Ratio) : allAt rowsB false v ↔ below ⟨13995,18064⟩ v :=
  threshold checkedB (by decide +kernel) (by decide) v

theorem trimB (v : Ratio) : allAt rowsB true v ↔ below ⟨6533,8842⟩ v :=
  threshold checkedB (by decide +kernel) (by decide) v

theorem uniqueFailureB (b : Bool) (r : Ratio) (h : 17*r.bot ≤ r.top) : ¬ shared rowsB b r :=
  notShared (i:=525) (j:=308) checkedB (by cases b <;> decide +kernel) r h

#print axioms checkedB
#print axioms tallyB
#print axioms subsetB
#print axioms fullB
#print axioms trimB
#print axioms uniqueFailureB
end Stamp

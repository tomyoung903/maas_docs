import Launches0
import Launches1
import Launches2
import Launches3
import Launches4
import Launches5
import Launches6
namespace ThreeSizes.Records
set_option maxHeartbeats 20000000
set_option maxRecDepth 50000

def archive := records0 ++ records1 ++ records2 ++ records3 ++ records4 ++ records5 ++ records6
theorem checkedAll : archive.all certifiedSeries = true := by
  simp only [archive,List.all_append,recordsChecked0,recordsChecked1,recordsChecked2,recordsChecked3,recordsChecked4,recordsChecked5,recordsChecked6]
  rfl
theorem indexing : archive.map Series.first = A.panel ∧ archive.map Series.second = B.panel := by
  constructor <;> rfl
theorem corpus : archive.length = 35 ∧ (archive.map (fun x => x.records.length)).sum = 560 := by
  decide +kernel
theorem amount : (archive.map Series.total).sum = 1551 := by decide +kernel
theorem meanComparison {f : Launch → Nat} (p : uses archive f) : combined archive f = 1551 :=
  (errorReport checkedAll p).trans amount
end ThreeSizes.Records

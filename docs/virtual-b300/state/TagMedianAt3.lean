import TagMedianC20
import TagMedianC19
namespace TagMedian
open ScenarioCodes
set_option maxRecDepth 100000
set_option maxHeartbeats 60000000
theorem exactly3 (k : Nat) :
    Possible study false k 100 3 ↔ 20 ≤ k :=
  threshold pass19 pass20 (by decide) (by decide) (by decide) (by decide) k
#print axioms exactly3

end TagMedian

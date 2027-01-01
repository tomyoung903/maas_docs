import Witness
namespace Histories.Sum
set_option maxHeartbeats 2000000
def observed : Panel := #[
  /- 0 [0, 0] -/ (9088,9632),(9056,9600),(8928,9536),
  /- 1 [0, 16] -/ (11904,12576),(9728,11136),(9055,10144),
  /- 2 [0, 32] -/ (15168,16513),(10656,11808),(9152,9600),
  /- 3 [0, 40] -/ (15424,15808),(11328,12320),(8992,9536),
  /- 4 [0, 48] -/ (15489,16608),(11616,12800),(9216,9664),
  /- 5 [0, 56] -/ (15776,16896),(11841,12737),(9216,9728),
  /- 6 [0, 64] -/ (15872,16161),(12192,12608),(9023,9824),
  /- 7 [0, 72] -/ (15904,17312),(12320,13664),(9216,9600),
  /- 8 [0, 88] -/ (16288,17696),(13121,14592),(9376,9632),
  /- 9 [0, 104] -/ (16480,17792),(13664,14720),(9536,9856),
  /- 10 [0, 144] -/ (16704,17760),(14624,15040),(9728,10112),
  /- 11 [0, 320] -/ (16800,17984),(14912,15968),(9888,10400),
  /- 12 [0, 1001] -/ (9025,9664),(9024,9568),(8896,9568),
  /- 13 [0, 1002] -/ (9024,9472),(9056,9472),(8993,9344),
  /- 14 [32, 32] -/ (15072,16288),(10656,11072),(9216,9888),
  /- 15 [-32, 32] -/ (15872,17152),(12033,13184),(9216,9600),
  /- 16 [532, 32] -/ (15520,16544),(11296,11679),(9248,9696),
  /- 17 [48, 48] -/ (15424,15776),(11552,12608),(9152,9568),
  /- 18 [-48, 48] -/ (16256,17631),(13792,14944),(9408,9728),
  /- 19 [548, 48] -/ (15681,16928),(12480,13215),(9152,9664),
  /- 20 [64, 64] -/ (15423,16480),(12000,12512),(9280,9792),
  /- 21 [-64, 64] -/ (16576,17536),(14079,15360),(9664,10048),
  /- 22 [564, 64] -/ (16416,17856),(12512,13568),(9248,10081)]
def values (l h margin : Nat) : Panel := observed.map fun (a,b) => ((a-margin)*l,(b+margin)*h)
def fixedPanel := values 2032 2032 32
def fixedTable : Witness := ⟨#[0,0,0,2,7,0,11,1,0,12,13,0,3,2,7,3,2,7,3,2,7,14,4,0,14,4,0,5,6,7,5,6,7,8,9,10,0,0,0,0,0,0,11,1,0,14,4,0,12,13,0,12,13,0,5,6,7,3,2,7,3,2,7,5,6,7,14,4,0],
  #[0,0,7,2,0,6,7,0,9,10,0,1,13,0,4],
  #[18987008,21587968,25294336,32186880,26596848,33877504,29650944,19702272,34072576,30236160,20027392,30756352,31471616,23408640,33292288]⟩
theorem fixedFit : matchesAll fixedPanel 15 fixedTable = true := by decide +kernel
theorem fixedUpper : Fits fixedPanel 15 1 (get fixedTable.visited) (get fixedTable.step) (get fixedTable.cost) := (achieved fixedTable fixedFit).2
def widePanel := values 1800 2400 32
def wideTable : Witness := ⟨#[0,0,0,0,0,0,1,0,0,1,0,0,1,0,0,1,0,0,2,1,0,1,0,0,2,1,0,2,1,0,2,1,0,2,1,0,0,0,0,0,0,0,1,0,0,1,0,0,1,0,0,1,0,0,2,1,0,1,0,0,1,0,0,2,1,0,1,0,0],
  #[0,0,1],
  #[22464000,29491200,30182400]⟩
theorem wideFit : matchesAll widePanel 3 wideTable = true := by decide +kernel
theorem wideUpper : Fits widePanel 3 1 (get wideTable.visited) (get wideTable.step) (get wideTable.cost) := (achieved wideTable wideFit).2
def anchors := [66,49,55,43,42,48,41,34,33,29,27,22,18,3]
theorem separated : independent fixedPanel anchors = true := by decide +kernel
theorem atLeast15 {k : Nat} {s next : Nat → Nat}
    (h : Valid fixedPanel k s next) : 15 ≤ k := by
  by_cases tight : k ≤ anchors.length
  · have eq := h.must anchors separated tight 54 27 (by decide +kernel)
    have eq1 := h.advance eq (by decide +kernel) (by decide +kernel)
    have eq2 : s 56 = s 29 := h.advance eq1 (by decide +kernel) (by decide +kernel)
    have eq3 := h.must anchors separated tight 35 29 (by decide +kernel)
    exact False.elim (h.apart 35 56 (by decide +kernel) (eq3.trans eq2.symm))
  have t : anchors.length = 14 := rfl
  omega
theorem atLeast3 {k : Nat} {s next : Nat → Nat}
    (h : Valid widePanel k s next) : 3 ≤ k :=
  h.lower [0,42,33] (by decide +kernel)

-- Two adjacent 32 MiB sweeps of the same data and one 320 MiB sweep.
-- Their first cost intervals overlap. Their successors cannot coincide.
theorem overlapNow : aside widePanel 42 33 = false := by decide +kernel
theorem differentNext : aside widePanel 43 34 = true := by decide +kernel
theorem threshold :
    aside (values 1800 2400 63) 43 34 = true ∧
    aside (values 1800 2400 64) 43 34 = false := by decide +kernel
#print axioms fixedUpper
#print axioms wideUpper
#print axioms atLeast15
#print axioms atLeast3
#print axioms threshold
end Histories.Sum

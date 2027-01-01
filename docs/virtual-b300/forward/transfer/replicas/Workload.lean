import Launch

namespace Workload
open Launch
set_option maxHeartbeats 8000000
set_option maxRecDepth 8000

structure Row where
  length : Nat
  loads : Nat
  grids : List Nat

def grids0 : List Nat := [1, 73, 146, 150, 295, 297, 889, 1775, 1776, 1777, 3553, 8191, 21589, 21590]
def grids1 : List Nat := [1, 73, 146, 150, 295, 297, 889, 1775, 1776, 1777, 3553, 8191, 32384, 32385]
def grids2 : List Nat := [1, 73, 146, 150, 295, 297, 1185, 2367, 2368, 2369, 4737, 8191, 16192, 16193]
def grids3 : List Nat := [1, 73, 146, 150, 295, 297, 1185, 2367, 2368, 2369, 4737, 8191, 21589, 21590]
def grids4 : List Nat := [1, 73, 146, 150, 295, 297, 1185, 2367, 2368, 2369, 4737, 8191, 32384, 32385]
def grids5 : List Nat := [37, 64, 147, 148, 149, 256, 512, 1024, 1792, 2368, 3072, 4096, 5888, 8192, 16384, 32768]

-- One row per distinct numerical program, ordered by program digest.
def panel : List Row := [
  ⟨201,1,grids5⟩,
  ⟨47,1,grids4⟩,
  ⟨146,3,grids2⟩,
  ⟨305,1,grids4⟩,
  ⟨88,1,grids4⟩,
  ⟨140,2,grids3⟩,
  ⟨209,1,grids4⟩,
  ⟨152,1,grids4⟩,
  ⟨62,2,grids3⟩,
  ⟨90,2,grids3⟩,
  ⟨132,2,grids3⟩,
  ⟨38,1,grids1⟩,
  ⟨38,1,grids4⟩,
  ⟨354,1,grids5⟩,
  ⟨309,1,grids5⟩,
  ⟨62,1,grids4⟩,
  ⟨38,1,grids4⟩,
  ⟨94,1,grids4⟩,
  ⟨440,1,grids5⟩,
  ⟨217,1,grids4⟩,
  ⟨42,1,grids5⟩,
  ⟨232,1,grids4⟩,
  ⟨74,2,grids3⟩,
  ⟨66,1,grids5⟩,
  ⟨99,1,grids1⟩,
  ⟨208,1,grids4⟩,
  ⟨98,2,grids3⟩,
  ⟨84,1,grids5⟩,
  ⟨220,1,grids5⟩,
  ⟨50,2,grids3⟩,
  ⟨85,1,grids4⟩,
  ⟨339,2,grids3⟩,
  ⟨106,3,grids5⟩,
  ⟨100,1,grids5⟩,
  ⟨78,1,grids4⟩,
  ⟨51,1,grids5⟩,
  ⟨206,1,grids4⟩,
  ⟨240,1,grids4⟩,
  ⟨146,3,grids2⟩,
  ⟨228,1,grids5⟩,
  ⟨98,2,grids3⟩,
  ⟨74,2,grids0⟩,
  ⟨348,1,grids4⟩,
  ⟨213,1,grids5⟩,
  ⟨168,1,grids4⟩,
  ⟨436,1,grids4⟩,
  ⟨244,1,grids5⟩,
  ⟨322,1,grids4⟩,
  ⟨69,2,grids3⟩,
  ⟨67,2,grids3⟩,
  ⟨151,1,grids4⟩,
  ⟨69,1,grids4⟩,
  ⟨57,2,grids0⟩,
  ⟨224,1,grids4⟩,
  ⟨67,2,grids3⟩,
  ⟨240,1,grids4⟩,
  ⟨62,1,grids4⟩,
  ⟨326,1,grids5⟩,
  ⟨106,2,grids3⟩,
  ⟨106,2,grids3⟩,
  ⟨89,1,grids5⟩,
  ⟨156,1,grids5⟩,
  ⟨74,2,grids0⟩,
  ⟨80,1,grids4⟩,
  ⟨76,1,grids4⟩,
  ⟨124,3,grids2⟩,
  ⟨82,2,grids3⟩,
  ⟨67,2,grids0⟩,
  ⟨42,1,grids5⟩,
  ⟨343,1,grids5⟩,
  ⟨197,1,grids4⟩,
  ⟨338,1,grids4⟩,
  ⟨208,1,grids5⟩,
  ⟨276,2,grids3⟩,
  ⟨61,2,grids0⟩,
  ⟨55,1,grids4⟩,
  ⟨155,1,grids5⟩,
  ⟨244,1,grids5⟩,
  ⟨347,2,grids3⟩,
  ⟨50,1,grids5⟩,
  ⟨64,2,grids3⟩,
  ⟨58,2,grids5⟩,
  ⟨82,2,grids5⟩,
  ⟨94,3,grids2⟩,
  ⟨96,1,grids4⟩,
  ⟨66,2,grids0⟩,
  ⟨221,1,grids5⟩,
  ⟨92,3,grids2⟩,
  ⟨50,2,grids0⟩,
  ⟨51,2,grids0⟩,
  ⟨229,1,grids4⟩,
  ⟨46,1,grids4⟩,
  ⟨172,1,grids5⟩,
  ⟨112,3,grids2⟩,
  ⟨77,1,grids4⟩,
  ⟨59,2,grids0⟩,
  ⟨92,1,grids5⟩,
  ⟨80,3,grids2⟩,
  ⟨84,2,grids3⟩,
  ⟨50,2,grids0⟩,
  ⟨216,1,grids4⟩,
  ⟨236,1,grids5⟩,
  ⟨268,2,grids3⟩,
  ⟨77,2,grids5⟩]

def masks (x : Row) := 2^x.loads
def blocks (x : Row) := x.grids.sum * masks x
def total (f : Row → Nat) := (panel.map f).sum

theorem exactPanel :
    panel.length = 104 ∧
    total (fun x => x.grids.length) = 1516 ∧
    total (fun x => x.grids.length * masks x) = 4652 ∧
    total blocks = 22726016 ∧
    total (fun x => blocks x * (4*x.length)) = 12340543744 ∧
    total (fun x => blocks x * block x.length) = 12363269760 ∧
    total (fun x => blocks x * block (x.loads+1)) = 268442160 := by
  decide +kernel

theorem boundary :
    16192 * block 80 = 5197632 ∧
    16192 * block (3+1) = 275264 := by decide +kernel

#print axioms exactPanel
#print axioms boundary
#print axioms Launch.launch
#print axioms Launch.noInfinite
#print axioms Launch.sharedCount
end Workload

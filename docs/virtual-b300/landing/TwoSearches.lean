import OneChange
open OneChange
set_option maxRecDepth 4096
set_option maxHeartbeats 2000000
namespace B32
def readings : List (Nat × Int) := [(0,497714),(2194,497752),(3291,497663),(3565,497814),(3582,497814),(3583,497814),(3584,501105),(3586,501105),(3590,501105),(3599,501105),(3633,501105),(3702,501105),(3839,501105),(4388,501056),(8776,500854),(17552,500615),(35104,499901)]
def point (i : Nat) : Int := (readings.lookup i).getD 0
def sampled : List Nat := 0 :: 35104 :: probes point 0 35104 16
theorem trajectory : probes point 0 35104 16 = [17552, 8776, 4388, 2194, 3291, 3839, 3565, 3702, 3633, 3599, 3582, 3590, 3586, 3584, 3583] := by decide +kernel
theorem count : sampled.length = 17 := by rw [sampled,trajectory]; decide
theorem reached : seek point 0 35104 16 = 3583 := by decide +kernel
theorem visible : 3583 ∈ sampled ∧ 3584 ∈ sampled := by decide +kernel
theorem any_completion (f : Nat → Int) (h : ∀ i ∈ sampled, point i = f i) :
    seek f 0 35104 16 = 3583 ∧ f 3584 - f 3583 = 3291 := by
  have t : seek point 0 35104 16 = seek f 0 35104 16 :=
    enough point f 0 35104 16 (h _ (by simp [sampled])) (h _ (by simp [sampled]))
      (fun i m => h _ (by simp [sampled,m]))
  rw [← t,reached,← h _ visible.1,← h _ visible.2]
  decide
#print axioms any_completion
end B32
namespace B56
def readings : List (Nat × Int) := [(0,-519163),(1097,-519101),(1234,-519487),(1242,-519487),(1246,-519487),(1248,-519487),(1249,-518532),(1251,-518552),(1268,-518542),(1302,-518539),(1371,-518533),(1645,-518527),(2194,-518421),(4388,-518294),(8776,-517930),(17552,-517111),(35104,-516663)]
def point (i : Nat) : Int := (readings.lookup i).getD 0
def sampled : List Nat := 0 :: 35104 :: probes point 0 35104 16
theorem trajectory : probes point 0 35104 16 = [17552, 8776, 4388, 2194, 1097, 1645, 1371, 1234, 1302, 1268, 1251, 1242, 1246, 1248, 1249] := by decide +kernel
theorem count : sampled.length = 17 := by rw [sampled,trajectory]; decide
theorem reached : seek point 0 35104 16 = 1248 := by decide +kernel
theorem visible : 1248 ∈ sampled ∧ 1249 ∈ sampled := by decide +kernel
theorem any_completion (f : Nat → Int) (h : ∀ i ∈ sampled, point i = f i) :
    seek f 0 35104 16 = 1248 ∧ f 1249 - f 1248 = 955 := by
  have t : seek point 0 35104 16 = seek f 0 35104 16 :=
    enough point f 0 35104 16 (h _ (by simp [sampled])) (h _ (by simp [sampled]))
      (fun i m => h _ (by simp [sampled,m]))
  rw [← t,reached,← h _ visible.1,← h _ visible.2]
  decide
#print axioms any_completion
end B56

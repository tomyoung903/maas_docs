import Fleet
open ClusterPath WaitGraph
set_option maxRecDepth 20000
set_option maxHeartbeats 8000000
namespace PublishedClusters
def c2w0 : Route := ⟨253, 36, 162, 163, 180, 181, 182⟩
def c2w1 : Route := ⟨227, 22, 148, 149, 154, 155, 156⟩
def c2 : Program 2 where
  route _ w := if w.val = 0 then c2w0 else c2w1
  init _ := 29
  expect _ := 31
  arrive _ := 178
  send _ _ := 177
theorem checked2 : Valid c2 253 := by decide +kernel
theorem issued2 : issues c2 = 3684 := by decide +kernel
theorem runs2 {n z} (r : Schedule c2 (events c2) n z) {q : Queue 2}
    (f : Stuck (Needs c2 q) z) : z = [] ∧ n = 3693 := by
  simpa [issued2] using (all_choices c2 checked2 r f)
#print axioms runs2
theorem grid2 {n z} (r : Fleet.Schedule c2 (Fleet.events c2 32) n z)
    {q : Fleet.Priority 32 2} (f : Stuck (Fleet.Needs c2 q) z) :
    z = [] ∧ n = 118176 := by
  simpa [issued2] using (Fleet.no_cycle c2 q checked2 r f)
#print axioms grid2
def c4w0 : Route := ⟨247, 36, 154, 155, 178, 179, 180⟩
def c4w1 : Route := ⟨215, 22, 140, 141, 146, 147, 148⟩
def c4w2 : Route := ⟨157, 22, 99, 100, 105, 106, 107⟩
def c4 : Program 4 where
  route r w := if r.val = 3 then (if w.val = 0 then c4w0 else if w.val = 1 then c4w1 else if w.val = 2 then c4w1 else if w.val = 3 then c4w1 else c4w2) else (if w.val = 0 then c4w0 else c4w1)
  init _ := 29
  expect _ := 31
  arrive _ := 176
  send _ d := if d.val < 2 then 173 else 175
theorem checked4 : Valid c4 247 := by decide +kernel
theorem issued4 : issues c4 = 6776 := by decide +kernel
theorem runs4 {n z} (r : Schedule c4 (events c4) n z) {q : Queue 4}
    (f : Stuck (Needs c4 q) z) : z = [] ∧ n = 6801 := by
  simpa [issued4] using (all_choices c4 checked4 r f)
#print axioms runs4
theorem grid4 {n z} (r : Fleet.Schedule c4 (Fleet.events c4 64) n z)
    {q : Fleet.Priority 64 4} (f : Stuck (Fleet.Needs c4 q) z) :
    z = [] ∧ n = 435264 := by
  simpa [issued4] using (Fleet.no_cycle c4 q checked4 r f)
#print axioms grid4
theorem total :
    32 * (issues c2 + 2 + 1 + 2*2 + 2) + 64 * (issues c4 + 4 + 1 + 4*4 + 4) = 553440 := by
  rw [issued2,issued4]
#print axioms total
end PublishedClusters

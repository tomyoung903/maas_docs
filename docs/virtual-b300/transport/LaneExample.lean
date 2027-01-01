import LaneSlack
/-!
A transfer-only counterexample, with actual integer parameters of this
virtual chip. 360 distinct sectors arrive at time zero, and a three
tick consumer waits on the final sector. All nonservice dependencies
are held fixed. No claim about a specific compiled kernel or DRAM map.
-/
namespace SectorTransport.Example

def rate : Nat := 3996000 * 1920
def unitCost : Nat := 32 * 2032000
def tick (q : Nat) := (q + rate - 1) / rate
def indexOf (s : Nat) := (s ^^^ (s >>> 8) ^^^ (s >>> 16) ^^^ (s >>> 24) ^^^ (s >>> 32)) % 240
def ids : List Nat := List.range 239 ++ List.range' 240 120 ++ [239]
def jobs : List Job := ids.map (fun s => ⟨0,indexOf s,unitCost⟩)
def routed (j : Nat) := tick (finish (charge 240 j) jobs)
def common := tick (finish Job.cost jobs)
def endTime (service dependency : Nat) := max service (dependency + 3)

set_option maxHeartbeats 30000000
set_option maxRecDepth 30000

theorem shape : ids.length = 360 ∧ ids.getLast? = some 239 ∧ indexOf 239 = 239 ∧
    ids.Nodup ∧ common = 4 := by decide +kernel

theorem check_table : (List.range 240).all
    (fun i => routed i == (if i < 120 then 5 else 3)) = true := by
  decide +kernel

theorem service (j : Nat) (valid : j < 240) : routed j = if j < 120 then 5 else 3 := by
  have h := List.all_eq_true.mp check_table j (List.mem_range.mpr valid)
  exact beq_iff_eq.mp h

theorem slower_service_faster_consumer :
    (∀ j, j < 240 → routed j ≤ 5) ∧ routed 0 = 5 ∧ common < routed 0 ∧
    endTime (routed 0) (routed 239) = 6 ∧ endTime common common = 7 := by
  rw [service 0 (by decide),service 239 (by decide),shape.2.2.2.2]
  constructor
  · intro j hj;rw [service j hj];split <;> decide
  · decide +kernel

#print axioms slower_service_faster_consumer
end SectorTransport.Example

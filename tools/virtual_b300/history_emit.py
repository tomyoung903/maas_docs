"""Generate independent, lossless packed vectors and the two 155-block witnesses."""
from pathlib import Path
from collections import Counter
def literal(grids):
    # encode one byte per start ID and one per end ID for every block
    def packed(g):
        payload=bytes(x for a,b,*_ in g for x in (a,b))
        return '0x01'+payload[::-1].hex()
    return '[\n'+',\n'.join(map(packed,grids))+']'
def proofs(d,a,b,pred):
    first=[x[0]for x in a[0]]
    rest=[x[0]for x in a[69]]
    assert [i for i,(x,y)in enumerate(zip(first,rest))if x!=y]==list(range(88,154))
    assert Counter(first)==Counter(rest)
    code="""import PlacementHistory
set_option maxRecDepth 50000
set_option maxHeartbeats 20000000
namespace PlacementHistory
def early : Vec := """+str(first)+"""
def steady : Vec := """+str(rest)+"""
def middle : Vec := early.take 121 ++ steady.drop 121
def select (first : Bool) := if first then early else steady

theorem shape : early.length = 155 ∧ steady.length = 155 ∧
    err early steady = 66 ∧ early ≠ steady := by decide +kernel
theorem one_bit : select true = early ∧ select false = steady := by decide +kernel
theorem necessary {S : Type} (f : S → Vec) (i j : S) (a : f i = early)
    (b : f j = steady) : i ≠ j := by
  apply two_states f i j
  rw [a,b]
  exact shape.2.2.2
theorem unavoidable (p : Vec) (hp : p.length = 155) :
    66 ≤ err p early + 6 * err p steady ∧ 33 ≤ max (err p early) (err p steady) := by
  obtain ⟨f,s,g,_⟩ := shape
  have h := triangle early steady p (by omega) (by omega)
  omega
theorem sharp :
    steady.length = 155 ∧ err steady early + 6 * err steady steady = 66 ∧
    middle.length = 155 ∧ max (err middle early) (err middle steady) = 33 := by
  decide +kernel
-- middle is an unconstrained vector. It need not be a legal placement.
#print axioms shape
#print axioms necessary
#print axioms unavoidable
#print axioms sharp
end PlacementHistory
"""
    (d/'HistoryCosts.lean').write_text(code)
    ss="""import PlacementHistory
set_option maxRecDepth 50000
set_option maxHeartbeats 120000000
namespace PlacementHistory
"""
    for name,v in [('boardA',a),('boardB',b),('proposal',pred)]:
        ss+='def '+name+' : List Nat := '+literal(v)+'\n'
    ss+="""
theorem recorded : boardA = boardB ∧ boardB = proposal ∧ proposal.length = 1558 := by
  exact ⟨rfl,rfl,by decide +kernel⟩

theorem matching (a b p : List (List (Fin 256)))
    (ha : a.map code = boardA) (hb : b.map code = boardB)
    (hp : p.map code = proposal) : a = b ∧ b = p := by
  exact ⟨unpack a b (ha.trans (recorded.1.trans hb.symm)),
         unpack b p (hb.trans (recorded.2.1.trans hp.symm))⟩
#print axioms recorded
#print axioms matching
end PlacementHistory
"""
    (d/'HistoryLabels.lean').write_text(ss)

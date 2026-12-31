import VectorEdge
/-!
Address preconditions of the fully associative repeated-footprint test.
The arrays have distinct physical line ranges and 128-byte alignment. Each lane
transfers a single 16-byte vector. The compiler projection is a hypothesis.
-/
namespace VectorLayout
open VectorEdge VectorCycle StackLaw ReadRank StackLaw.Tree

/-- Store bases in whole 128-byte lines. -/
structure Layout (a n : Nat) where
  base : Nat → Nat
  disjoint : ∀ i ≤ a, ∀ j ≤ a, i ≠ j →
    base i + n*16 ≤ base j ∨ base j + n*16 ≤ base i
variable {a n : Nat}
def addr (d : Layout a n) (i block warp lane byte : Nat) :=
  128*d.base i + 2048*block + 512*warp + 16*lane + byte

/-- Eight neighbouring lanes per tag and four tags per 512-byte request. -/
theorem line (d : Layout a n) (i b w lane byte : Nat)
    (hw : w < 4) (hl : lane < 32) (hb : byte < 16) :
    addr d i b w lane byte / 128 = d.base i + 16*b + 4*w + lane/8 ∧
    4*w + lane/8 < 16 ∧
    addr d i b w lane byte % 128 = 16*(lane%8) + byte := by
  unfold addr
  omega

theorem complete (d : Layout a n) (i b w j z : Nat)
    (hj : j < 4) (hz : z < 128) :
    ∃ l < 32, ∃ byte < 16,
      addr d i b w l byte = (d.base i + 16*b + 4*w + j)*128 + z := by
  refine ⟨8*j+z/16,by omega,z%16,by omega,?_⟩
  unfold addr
  omega

def tagOf (d : Layout a n) (k : Nat) :=
  d.base (k / (n*16)) + k % (n*16)
def schedule (d : Layout a n) :=
  (List.range ((a+1)*(n*16))).map (tagOf d)

theorem injective (d : Layout a n) (hn : 0 < n) {x y : Nat}
    (hx : x < (a+1)*(n*16)) (hy : y < (a+1)*(n*16))
    (e : tagOf d x = tagOf d y) : x = y := by
  have hn' : 0 < n*16 := by omega
  have ax : x / (n*16) ≤ a := Nat.le_of_lt_succ ((Nat.div_lt_iff_lt_mul hn').mpr hx)
  have ay : y / (n*16) ≤ a := Nat.le_of_lt_succ ((Nat.div_lt_iff_lt_mul hn').mpr hy)
  have mx := Nat.mod_lt x hn'
  have my := Nat.mod_lt y hn'
  unfold tagOf at e
  have same : x / (n*16) = y / (n*16) := by
    apply Classical.byContradiction
    intro no
    rcases d.disjoint _ ax _ ay no with h|h <;> omega
  have rx := Nat.div_add_mod x (n*16)
  have ry := Nat.div_add_mod y (n*16)
  rw [same] at rx e
  omega

theorem counts (d : Layout a n) (hn : 0 < n) :
    (schedule d).Nodup ∧ (schedule d).length = allLines a n := by
  constructor
  · unfold schedule List.Nodup
    rw [List.pairwise_map]
    refine List.Pairwise.imp_of_mem ?_ List.nodup_range
    intro x y hx hy ne e
    exact ne (injective d hn (List.mem_range.mp hx) (List.mem_range.mp hy) e)
  · simp only [schedule,List.length_map,List.length_range,allLines]
    ac_rfl

theorem scan {α : Type} (d : Layout a n) (hn : 0 < n) (p : Program α)
    (cold : (schedule d).Perm (tags p))
    (warm : onPath (fun _ => tags p) p) (c r : Nat) :
    result p c (r+1) = if n ≤ c / (16 * (a+1)) then ideal p else miss p := by
  have h := counts d hn
  have count := cold.length_eq.symm.trans h.2
  rw [classify p (cold.nodup h.1) warm]
  simp only [count,allLines,Nat.le_div_iff_mul_le (show 0 < 16*(a+1) by omega)]
  rw [Nat.mul_comm (16*(a+1)) n]

#print axioms line
#print axioms complete
#print axioms injective
#print axioms counts
#print axioms scan
end VectorLayout

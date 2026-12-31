import Std
/-!
# One store stream and eight address orders

Each warp executes a square array of eight by eight stores. Within a tile
a warp changes a fixed fraction of each aligned sector, then comes back
for the next word. Transposing the two outer dimensions changes the issue
gap between updates. Every output word keeps its producer's payload rule.
-/
namespace Scatter

def admissible (s : Nat) : Prop := s = 1 ∨ s = 2 ∨ s = 4 ∨ s = 8
def word (s tile lane j : Nat) :=
  tile * 256 + j / s * (32*s) + lane*s + j%s
def decodeTile (x : Nat) := x / 256
def decodeLane (s x : Nat) := x % (32*s) / s
def decodeJ (s x : Nat) := x%256 / (32*s) * s + x%s
def sector (s tile lane j : Nat) :=
  tile*32 + j/s*(4*s) + lane/(8/s)
def position (spread : Bool) (tile j : Nat) :=
  if spread then j*8+tile else tile*8+j

theorem warpRange (s tile lane j : Nat) (hs : admissible s)
    (a : tile < 8) (b : lane < 32) (c : j < 8) :
    word s tile lane j < 2048 := by
  rcases hs with rfl|rfl|rfl|rfl <;> unfold word <;> omega

theorem inverse (s tile lane j : Nat) (hs : admissible s)
    (_a : tile < 8) (b : lane < 32) (c : j < 8) :
    let x := word s tile lane j
    decodeTile x = tile ∧ decodeLane s x = lane ∧ decodeJ s x = j := by
  rcases hs with rfl|rfl|rfl|rfl <;>
    simp only [word, decodeTile, decodeLane, decodeJ] <;> omega

theorem complete (s x : Nat) (hs : admissible s) (h : x < 2048) :
    decodeTile x < 8 ∧ decodeLane s x < 32 ∧ decodeJ s x < 8 ∧
    word s (decodeTile x) (decodeLane s x) (decodeJ s x) = x := by
  rcases hs with rfl|rfl|rfl|rfl <;>
    simp only [word, decodeTile, decodeLane, decodeJ] <;> omega

theorem noCollision (s tile lane j tile' lane' j' : Nat) (hs : admissible s)
    (a : tile < 8) (b : lane < 32) (c : j < 8)
    (d : tile' < 8) (e : lane' < 32) (f : j' < 8)
    (h : word s tile lane j = word s tile' lane' j') :
    tile = tile' ∧ lane = lane' ∧ j = j' := by
  have first := inverse s tile lane j hs a b c
  have last := inverse s tile' lane' j' hs d e f
  dsimp only at first last
  rw [h] at first
  exact ⟨first.1.symm.trans last.1, first.2.1.symm.trans last.2.1, first.2.2.symm.trans last.2.2⟩

theorem disjointWarps (w v i j : Nat) (a : i < 2048) (b : j < 2048)
    (h : w*2048+i = v*2048+j) : w=v ∧ i=j := by omega

theorem sectorIndex (s tile lane j : Nat) (hs : admissible s) :
    word s tile lane j / 8 = sector s tile lane j := by
  rcases hs with rfl|rfl|rfl|rfl <;> simp only [word,sector] <;> omega

-- One grant covers exactly 4*s sectors and 8/s words of each.
theorem lanePartition (s lane : Nat) (hs : admissible s) (a : lane < 32) :
    lane / (8/s) < 4*s ∧ lane % (8/s) < 8/s ∧
    lane / (8/s) * (8/s) + lane % (8/s) = lane := by
  rcases hs with rfl|rfl|rfl|rfl <;> omega

theorem allParts (s tile j v u : Nat) (hs : admissible s)
    (a : v < 4*s) (b : u < 8/s) :
    let lane := v * (8/s) + u
    lane < 32 ∧ lane / (8/s) = v ∧ lane % (8/s) = u ∧
    word s tile lane j / 8 = tile*32 + j/s*(4*s) + v ∧
    word s tile lane j % 8 = u*s+j%s := by
  rcases hs with rfl|rfl|rfl|rfl <;> simp only [word] <;> omega

theorem permutation (spread : Bool) (tile j : Nat) (a : tile < 8) (b : j < 8) :
    let n := position spread tile j
    n < 64 ∧ (if spread then n%8 else n/8) = tile ∧
             (if spread then n/8 else n%8) = j := by
  cases spread <;> simp [position] <;> omega

theorem distance (s tile lane j : Nat) (hs : admissible s)
    (h : j%s+1 < s) :
    word s tile lane (j+1) = word s tile lane j + 1 ∧
    sector s tile lane (j+1) = sector s tile lane j ∧
    position false tile (j+1) = position false tile j + 1 ∧
    position true tile (j+1) = position true tile j + 8 := by
  rcases hs with rfl|rfl|rfl|rfl <;> simp [word,sector,position] <;> omega

theorem requests (s warps : Nat) :
    warps * 64 * (4*s) * 32 = warps * 2048 * 4 * s := by
  simp only [Nat.mul_assoc]
  rw [Nat.mul_comm s 32, ←Nat.mul_assoc 4 32, ←Nat.mul_assoc 64 (4*32), ←Nat.mul_assoc 2048 4]

-- The two hypotheses below are offered as antecedents, not definitions
-- of a physical device. The clock and any missing traffic are explicit.
theorem serviceLimit (paidBytes perNS observed slack actual : Nat)
    (capacity : paidBytes ≤ actual * perNS) (precision : actual ≤ observed + slack) :
    paidBytes ≤ (observed + slack) * perNS :=
  Nat.le_trans capacity (Nat.mul_le_mul_right _ precision)
theorem reject (paidBytes perNS observed slack : Nat)
    (h : (observed + slack) * perNS < paidBytes) :
    ¬ ∃ actual : Nat, paidBytes ≤ actual * perNS ∧ actual ≤ observed + slack := by
  rintro ⟨actual,bound,precision⟩
  exact Nat.not_lt_of_ge (serviceLimit _ _ _ _ _ bound precision) h
-- 256 MiB, stride eight, one or two compulsory full-sector transfers
-- per update. The stated rate is 8,000 B/ns. Allow 1,024 ns of slack.
theorem threshold256 (t : Nat) :
    ((t+1024)*8000 < 268435456 * 8 ↔ t < 267412) ∧
    ((t+1024)*8000 < 268435456 * 8 * 2 ↔ t < 535847) := by omega

end Scatter

#print axioms Scatter.threshold256
#print axioms Scatter.warpRange
#print axioms Scatter.inverse
#print axioms Scatter.complete
#print axioms Scatter.noCollision
#print axioms Scatter.disjointWarps
#print axioms Scatter.sectorIndex
#print axioms Scatter.lanePartition
#print axioms Scatter.allParts
#print axioms Scatter.permutation
#print axioms Scatter.distance
#print axioms Scatter.requests
#print axioms Scatter.serviceLimit
#print axioms Scatter.reject

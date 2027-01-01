import LayerFootprint
namespace SectorLife
open StackLaw LRU
/-!
A 128-byte aligned base, one warp of 32 lanes and one eight-byte item
per lane. The two-byte scalar loads for scale and bias step by eight
bytes across lanes. In either case the vector of addresses touches the
same eight 32-byte sectors. lane / 4 is the sector within the packet.
-/
def address (base tile warp lane off byte : Nat) : Nat :=
  128*base + 1024*tile + 256*warp + 8*lane + off + byte

theorem packet {w off lane byte : Nat} (base tile warp : Nat)
    (vector : (w=8 ∧ off=0) ∨ (w=2 ∧ (off=0 ∨ off=2 ∨ off=4 ∨ off=6)))
    (active : lane < 32) (span : byte < w) :
    address base tile warp lane off byte / 32 =
      4*base + 32*tile + 8*warp + lane/4 ∧ lane/4 < 8 := by
  unfold address; omega

theorem allEight {w off : Nat} (base tile warp : Nat)
    (vector : (w=8 ∧ off=0) ∨ (w=2 ∧ (off=0 ∨ off=2 ∨ off=4 ∨ off=6))) (k : Nat) :
    (∃ l u, l < 32 ∧ u < w ∧
      address base tile warp l off u / 32 = 4*base + 32*tile + 8*warp + k) ↔ k < 8 := by
  constructor
  · rintro ⟨l,u,hl,hu,eq⟩
    obtain ⟨a,b⟩ := packet base tile warp vector hl hu
    omega
  · intro hk
    exact ⟨4*k,0,by omega,by omega,by unfold address; omega⟩

theorem allSectors {w off : Nat} (base : Nat)
    (vector : (w=8 ∧ off=0) ∨ (w=2 ∧ (off=0 ∨ off=2 ∨ off=4 ∨ off=6))) (i : Nat) :
    (∃ t y l u, t < 8 ∧ y < 4 ∧ l < 32 ∧ u < w ∧
      address base t y l off u / 32 = 4*base + i) ↔ i < 256 := by
  constructor
  · rintro ⟨t,y,l,u,ht,hy,hl,hu,eq⟩
    obtain ⟨a,b⟩ := packet base t y vector hl hu
    omega
  · intro hi
    obtain ⟨l,u,hl,hu,e⟩ := (allEight base (i/32) (i/8%4) vector (i%8)).mpr (by omega)
    exact ⟨i/32,i/8%4,l,u,by omega,by omega,hl,hu,by omega⟩

structure ReadHistory where
  line : Nat
  ops : Events
  path : Path line ops
  used : none ∈ ops

/-- There is one independent projection per different sector read.
    Each projection retains all other tag promotions as well. -/
def countMisses (c : Nat) (xs : List ReadHistory) :=
  (xs.map fun h => (run c h.line empty h.ops).misses).sum

theorem oneEach {c : Nat} (room : 690858 ≤ c) (xs : List ReadHistory) :
    countMisses c xs = xs.length := by
  induction xs with
  | nil => rfl
  | cons x xs ih =>
    unfold countMisses at *
    simp only [List.map_cons,List.sum_cons,List.length_cons]
    rw [coldRead x.path x.used room,ih,Nat.add_comm]

def laneReadBytes (rows : Nat) := rows*4*(2*(8*32*8)+2*(32*32*2))
def requested (rows : Nat) := rows*4*(2*8+2*32)*8
def paidWrites (rows : Nat) := rows*(4*8*8+2)
def distinctInputs (rows : Nat) := rows*256 + 2*256

theorem account {c n : Nat} (room : 690858 ≤ c) (xs : List ReadHistory)
    (layout : xs.length = distinctInputs n) :
    laneReadBytes n = n*32768 ∧
    32*requested n = n*81920 ∧
    32*(requested n + paidWrites n) = n*90176 ∧
    32*countMisses c xs = n*8192+16384 ∧
    32*(countMisses c xs + paidWrites n) = n*16448+16384 := by
  rw [oneEach room,layout]
  unfold distinctInputs laneReadBytes requested paidWrites
  omega

theorem biggest {c : Nat} (room : 690858 ≤ c) (xs : List ReadHistory)
    (layout : xs.length = distinctInputs 6048) :
    32*requested 6048 = 495452160 ∧
    32*countMisses c xs = 49561600 ∧
    32*(requested 6048 + paidWrites 6048) = 545384448 ∧
    32*(countMisses c xs + paidWrites 6048) = 99493888 := by
  rw [oneEach room,layout]
  decide

#print axioms packet
#print axioms allSectors
#print axioms account
#print axioms biggest
end SectorLife

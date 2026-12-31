import Std

/-!
 A device-independent falsification test. Each client can receive up to 128
 bytes per tick. The service trace need not be contiguous, FIFO, or work
 conserving. Hidden bytes and timestamp error are explicit.
-/
namespace Duplex
structure Slot where
  matrix : Nat
  other : Nat
  left : matrix ≤ 128
  right : other ≤ 128
def joint (s : Slot) : Nat := if s.matrix > 0 ∧ s.other > 0 then 1 else 0
def counted (f : Slot → Nat) (xs : List Slot) := (xs.map f).sum
def ma := counted Slot.matrix
def tr := counted Slot.other
def mix := counted joint
theorem one (s : Slot) : s.matrix + s.other ≤ 128 + 128 * joint s := by
  have := s.left
  have := s.right
  unfold joint
  split <;> omega
theorem capacity (xs : List Slot) :
    ma xs ≤ 128 * xs.length ∧ tr xs ≤ 128 * xs.length ∧
    ma xs + tr xs ≤ 128 * xs.length + 128 * mix xs := by
  induction xs with
  | nil => simp [ma,tr,mix,counted]
  | cons s xs ih =>
    have := s.left
    have := s.right
    have := one s
    simp only [ma,tr,mix,counted,List.map_cons,List.sum_cons,List.length_cons] at *
    omega

-- A matrix loop visits 8 commands. A transfer loop executes 4 warps,
-- 8 groups and 4 instructions per group. Both demand 65536 bytes.
def mmBytes (m : Nat) := m * 8 * ((128 + 128) * 16 * 2)
def ioBytes (c : Nat) := c * 4 * 8 * 4 * 32 * 16
theorem geometry (n : Nat) :
    mmBytes n = 65536 * n ∧ ioBytes n = 65536 * n := by
  unfold mmBytes ioBytes
  omega
def span (first last : Nat) := last + 1 - first
def Near (q a b : Nat) := a ≤ b+q ∧ b ≤ a+q
theorem enclosure {q a b x y : Nat} (lo : Near q a x) (hi : Near q b y) :
    span x y ≤ span a b + 2*q := by unfold Near at *; unfold span; omega
theorem compensation {xs : List Slot} {m c hm hc a b x y q : Nat}
    (moved : mmBytes m ≤ ma xs + hm) (copied : ioBytes c ≤ tr xs + hc)
    (clock : xs.length ≤ span x y) (lo : Near q a x) (hi : Near q b y) :
    128 * (512*(m+c) - (span a b + 2*q)) ≤ hm + hc + 128 * mix xs := by
  have := enclosure lo hi
  have := (capacity xs).2.2
  rw [(geometry m).1] at moved
  rw [(geometry c).2] at copied
  omega

def together : Slot := ⟨128,128,by decide,by decide⟩
def matrix : Slot := ⟨128,0,by decide,by decide⟩
def transfer : Slot := ⟨0,128,by decide,by decide⟩
def idle : Slot := ⟨0,0,by decide,by decide⟩
def build (a b t : Nat) :=
  let n := a + b - t
  List.replicate n together ++ List.replicate (a-n) matrix ++
    List.replicate (b-n) transfer ++ List.replicate (t-(a+b)) idle

theorem counted_append (f : Slot → Nat) (a b : List Slot) :
    counted f (a++b) = counted f a + counted f b := by
  simp [counted]
theorem counted_many (f : Slot → Nat) (n : Nat) (s : Slot) :
    counted f (List.replicate n s) = n * f s := by
  induction n with
  | zero => simp [counted]
  | succ n ih =>
    simp only [counted,List.replicate_succ,List.map_cons,List.sum_cons] at *
    rw [ih,Nat.succ_mul,Nat.add_comm]

theorem construction {a b t : Nat} (ha : a ≤ t) (hb : b ≤ t) :
    let xs := build a b t
    ma xs = 128*a ∧ tr xs = 128*b ∧ xs.length = t ∧ mix xs = a+b-t := by
  simp [build,ma,tr,mix,counted_append,counted_many,joint,together,matrix,transfer,idle]
  omega

-- Necessary and sufficient for the relaxed capacity calendar alone.
theorem fits (a b t k : Nat) :
    (∃ xs : List Slot, 128*a ≤ ma xs ∧ 128*b ≤ tr xs ∧ xs.length ≤ t ∧ mix xs ≤ k)
      ↔ a ≤ t ∧ b ≤ t ∧ a+b ≤ t+k := by
  constructor
  · rintro ⟨xs,ha,hb,ht,hk⟩
    have := capacity xs
    omega
  · rintro ⟨ha,hb,hk⟩
    refine ⟨build a b t,?_⟩
    have := construction ha hb
    dsimp only at this
    omega
theorem exclusive (m c t : Nat) :
    (∃ xs : List Slot, mmBytes m ≤ ma xs ∧ ioBytes c ≤ tr xs ∧ xs.length ≤ t ∧ mix xs ≤ 0)
      ↔ 512*(m+c) ≤ t := by
  have a : mmBytes m = 128 * (512*m) := by rw [(geometry m).1]; omega
  have b : ioBytes c = 128 * (512*c) := by rw [(geometry c).2]; omega
  rw [a,b,fits]
  omega
theorem nonidentification {m c t : Nat} (hm : 1 ≤ m) (hc : 1 ≤ c)
    (large : 512*(m+c) ≤ t) :
    ∃ s z : List Slot, ma s = mmBytes m ∧ ma z = mmBytes m ∧
      tr s = ioBytes c ∧ tr z = ioBytes c ∧ s.length = t ∧ z.length = t ∧
      mix s = 0 ∧ 0 < mix z := by
  let a := 512*m
  let b := 512*c
  have d : a+b ≤ t := by unfold a b;omega
  have e : a ≤ a+b-1 := by unfold a b;omega
  have f : b ≤ a+b-1 := by unfold a b;omega
  let n := a+b-1
  let r := List.replicate (t-n) idle
  refine ⟨build a b t, build a b n ++ r,?_⟩
  have h := construction (a:=a) (b:=b) (t:=t) (by omega) (by omega)
  have j := construction e f
  have q : ma r = 0 ∧ tr r = 0 ∧ mix r = 0 := by
    simp [ma,tr,mix,r,counted_many,joint,idle]
  have eq1 : mmBytes m = 128*a := by unfold a;rw [(geometry m).1];omega
  have eq2 : ioBytes c = 128*b := by unfold b;rw [(geometry c).2];omega
  have length : r.length = t-n := by simp [r]
  rw [eq1,eq2]
  dsimp only [n] at *
  simp only [ma,tr,mix,counted_append,List.length_append] at *
  omega

-- Smallest whole error allowance covering an exclusive path.
def budget (m c width : Nat) := (512*(m+c) - width + 1) / 2
theorem exact_budget (m c width q : Nat) :
    budget m c width ≤ q ↔ 512*(m+c) ≤ width+2*q := by unfold budget;omega
#print axioms geometry
#print axioms enclosure
#print axioms compensation
#print axioms fits
#print axioms exclusive
#print axioms nonidentification
#print axioms exact_budget
end Duplex

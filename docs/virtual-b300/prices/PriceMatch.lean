import PriceProofA
import PriceProofB
/-! Two complete shapes, each observed on its first and repeated launch.
    Each of the twelve alternatives works for both boards separately. -/
namespace PriceMatch
open DurationTable DurationOrder ClockEvidence PriceLedger PriceData PriceIntervals PriceLocal
set_option maxRecDepth 8192
set_option maxHeartbeats 30000000

structure Pair where
  cold : I
  hot : I

def examples : List Pair := [
  ⟨⟨r84,by decide +kernel⟩,⟨r85,by decide +kernel⟩⟩,
  ⟨⟨r86,by decide +kernel⟩,⟨r87,by decide +kernel⟩⟩,
  ⟨⟨r88,by decide +kernel⟩,⟨r89,by decide +kernel⟩⟩,
  ⟨⟨r108,by decide +kernel⟩,⟨r109,by decide +kernel⟩⟩,
  ⟨⟨r110,by decide +kernel⟩,⟨r111,by decide +kernel⟩⟩,
  ⟨⟨r112,by decide +kernel⟩,⟨r113,by decide +kernel⟩⟩,
  ⟨⟨r138,by decide +kernel⟩,⟨r139,by decide +kernel⟩⟩,
  ⟨⟨r140,by decide +kernel⟩,⟨r141,by decide +kernel⟩⟩,
  ⟨⟨r142,by decide +kernel⟩,⟨r143,by decide +kernel⟩⟩,
  ⟨⟨r168,by decide +kernel⟩,⟨r169,by decide +kernel⟩⟩,
  ⟨⟨r170,by decide +kernel⟩,⟨r171,by decide +kernel⟩⟩,
  ⟨⟨r172,by decide +kernel⟩,⟨r173,by decide +kernel⟩⟩]

def full (i j : I) := i.val.batch = j.val.batch ∧
  i.val.length = j.val.length ∧ i.val.again = false ∧ j.val.again = true
def rows (w : Pair) := [first,next,w.cold,w.hot]

def p (w : Pair) := M w.cold * 1000 / M first
def q (w : Pair) := (p w * 41503 + 40045) / 40046

def gapTest (t : Target) (w : Pair) :=
  q w * H t next + 1000 * H t w.cold < p w * L t first + 997 * L t w.hot

def check (w : Pair) : Bool :=
  (cols.all (fun k => decide (p w * coords first k ≤ q w * coords next k) &&
                      decide (997 * coords w.hot k ≤ 1000 * coords w.cold k))) &&
  decide (p w * M first + 997 * M w.hot ≤ q w * M next + 1000 * M w.cold) &&
  decide (q w * H .a next + 1000 * H .a w.cold < p w * L .a first + 997 * L .a w.hot) &&
  decide (q w * H .b next + 1000 * H .b w.cold < p w * L .b first + 997 * L .b w.hot) &&
  decide (w.cold.val.batch = w.hot.val.batch) &&
  decide (w.cold.val.length = w.hot.val.length) &&
  decide (w.cold.val.again = false) && decide (w.hot.val.again = true)

theorem checked : examples.all check = true := by decide +kernel
theorem distinct : examples.length = 12 ∧
    (examples.map (fun w => (w.cold.val.batch,w.cold.val.length))).Nodup := by decide +kernel

theorem block (w : Pair) (hp : ∀ k, p w * coords first k ≤ q w * coords next k)
    (hq : ∀ k, 997 * coords w.hot k ≤ 1000 * coords w.cold k)
    (mass : p w * M first + 997 * M w.hot ≤ q w * M next + 1000 * M w.cold)
    (t : Target) (fail : gapTest t w) : ¬ works t (rows w) := by
  rintro ⟨f,ok⟩
  have a := (ok first (by simp [rows])).1
  have b := (ok next (by simp [rows])).2
  have c := (ok w.hot (by simp [rows])).1
  have d := (ok w.cold (by simp [rows])).2
  have i := ratio f.base _ _ _ _ hp
  have j := ratio f.base _ _ _ _ hq
  have costs := Nat.mul_le_mul_left f.price mass
  have e := Nat.add_le_add (Nat.mul_le_mul_left (p w) a) (Nat.mul_le_mul_left 997 c)
  have u := Nat.add_le_add (Nat.mul_le_mul_left (q w) b) (Nat.mul_le_mul_left 1000 d)
  have bad := Nat.mul_lt_mul_of_pos_left fail f.positive
  rw [Nat.mul_add,Nat.mul_add] at costs bad
  simp only [Nat.mul_add] at e u
  rw [Nat.mul_left_comm (p w) f.den,Nat.mul_left_comm 997 f.den,
      Nat.mul_left_comm (p w) f.price,Nat.mul_left_comm 997 f.price] at e
  rw [Nat.mul_left_comm (q w) f.den,Nat.mul_left_comm 1000 f.den,
      Nat.mul_left_comm (q w) f.price,Nat.mul_left_comm 1000 f.price] at u
  omega

theorem matched (w : Pair) (mem : w ∈ examples) :
    full first next ∧ full w.cold w.hot ∧ ¬ works .a (rows w) ∧ ¬ works .b (rows w) := by
  have h := List.all_eq_true.mp checked w mem
  simp only [check,Bool.and_eq_true,decide_eq_true_eq] at h
  obtain ⟨⟨⟨⟨⟨⟨⟨base,mass⟩,a⟩,b⟩,batch⟩,len⟩,cold⟩,hot⟩ := h
  have col (k : Col) := List.all_eq_true.mp base k (List.mem_finRange k)
  simp only [Bool.and_eq_true,decide_eq_true_eq] at col
  have fails := block w (fun k => (col k).1) (fun k => (col k).2) mass
  exact ⟨by simp [full,first,next,r16,r17],⟨batch,len,cold,hot⟩,fails .a a,fails .b b⟩

theorem minimum (w : Pair) (h : w ∈ examples) :
    ((∀ i j k, works .a [i,j,k]) ∧ ¬ works .a (rows w)) ∧
    ((∀ i j k, works .b [i,j,k]) ∧ ¬ works .b (rows w)) :=
  ⟨⟨PriceProofA.sharp.1,(matched w h).2.2.1⟩,⟨PriceProofB.sharp.1,(matched w h).2.2.2⟩⟩

#print axioms checked
#print axioms distinct
#print axioms block
#print axioms matched
#print axioms minimum
end PriceMatch

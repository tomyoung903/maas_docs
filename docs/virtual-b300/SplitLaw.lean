import SplitGrid
/-!
  Ownership of the intermediate slabs. The lemmas refer directly to
  indexFor, the executable predicate used to accept global addresses.
-/
namespace SplitLaw
def line (t h part head row : Nat) := row + (head + part*h)*t
def inner (t head row : Nat) := row + head*t

theorem coordinates (t h part head row : Nat) (hh : head < h) (hr : row < t) :
    line t h part head row / t = head+part*h ∧
    line t h part head row % t = row ∧
    line t h part head row / (h*t) = part ∧
    line t h part head row % (h*t) = inner t head row ∧
    inner t head row < h*t := by
  have small : inner t head row < h*t := by
    have e := Nat.mul_le_mul_right t (show head+1 ≤ h by omega)
    rw [Nat.add_mul, Nat.one_mul] at e
    unfold inner
    omega
  have ht : 0 < t := by omega
  have hw : 0 < h*t := by omega
  have arrange : line t h part head row = inner t head row + part*(h*t) := by
    unfold line inner
    simp [Nat.add_mul,Nat.mul_assoc,Nat.add_assoc]
  constructor
  · simp [line,Nat.add_mul_div_right _ _ ht,Nat.div_eq_of_lt hr]
  constructor
  · simp [line,Nat.mod_eq_of_lt hr]
  rw [arrange]
  simp [Nat.add_mul_div_right _ _ hw,Nat.div_eq_of_lt small,Nat.mod_eq_of_lt small,small]

theorem injective (t h s z q s' z' q' : Nat)
    (hz : z < h) (hq : q < t) (hz' : z' < h) (hq' : q' < t)
    (e : line t h s z q = line t h s' z' q') :
    s = s' ∧ z = z' ∧ q = q' := by
  obtain ⟨a,b,c,_⟩ := coordinates t h s z q hz hq
  obtain ⟨a',b',c',_⟩ := coordinates t h s' z' q' hz' hq'
  rw [e] at a b c
  have hs : s = s' := by omega
  subst s'
  omega

theorem spans (t h s z q : Nat) (hz : z < h) (hq : q < t) (n : Nat)
    (hs : s < n) : line t h s z q < n*(h*t) := by
  have hw := Nat.mul_pos (show 0 < h by omega) (show 0 < t by omega)
  exact (Nat.div_lt_iff_lt_mul hw).mp (by rw [(coordinates _ _ _ _ _ hz hq).2.2.1];exact hs)

theorem onto (t h n i : Nat) (ok : i < n*(h*t)) :
    ∃ s z q, s < n ∧ z < h ∧ q < t ∧ line t h s z q = i := by
  have ht : 0 < t := Nat.pos_of_ne_zero (by intro e; simp [e] at ok)
  have hh : 0 < h := Nat.pos_of_ne_zero (by intro e; simp [e] at ok)
  refine ⟨i/t/h,i/t%h,i%t,?_,Nat.mod_lt _ hh,Nat.mod_lt _ ht,?_⟩
  · rw [Nat.div_div_eq_div_mul,Nat.mul_comm t h]
    exact (Nat.div_lt_iff_lt_mul (Nat.mul_pos hh ht)).mpr ok
  · unfold line
    rw [Nat.mul_comm (i/t/h),Nat.mod_add_div,Nat.mul_comm,Nat.mod_add_div]

theorem writer (a : Sizes) (part head row k : Nat) (hh : head < a.heads)
    (hr : row < a.tokens) (hk : k < 32) :
    let i := line a.tokens a.heads part head row
    let block := #[row/64,part,head]
    indexFor a false block 4 (k*16+i*512) 16 "gs" = some (row%64*32+k) ∧
    indexFor a false block 6 (i*4) 4 "gs" = some (row%64) := by
  obtain ⟨hd,hm,_⟩ := coordinates a.tokens a.heads part head row hh hr
  have q : k*16 < 512 := by omega
  have lo : row/64*64 ≤ row := by omega
  have hi : row < row/64*64+64 := by omega
  have eq : row - row/64*64 = row%64 := by omega
  simp [indexFor,guard, Nat.add_mul_div_right _ _ (show 0 < 512 by decide),
    Nat.div_eq_of_lt q,Nat.mod_eq_of_lt q,hd,hm,lo,hi,eq,Nat.add_comm head]
theorem reader (a : Sizes) (part head row k : Nat) (hh : head < a.heads)
    (hr : row < a.tokens) (hk : k < 32) :
    let i := line a.tokens a.heads part head row
    let j := inner a.tokens head row
    let block := #[j/4,0,0]
    indexFor a true block 4 (k*16+i*512) 16 "gl" = some ((part*4+j%4)*32+k) ∧
    indexFor a true block 6 (i*4) 4 "gl" = some (part*4+j%4) := by
  obtain ⟨_,_,hd,hm,_⟩ := coordinates a.tokens a.heads part head row hh hr
  have q : k*16 < 512 := by omega
  let j := inner a.tokens head row
  have lo : j/4*4 ≤ j := by omega
  have hi : j < j/4*4+4 := by omega
  have eq : part*4+j-j/4*4 = part*4+j%4 := by omega
  unfold j at *
  simp [indexFor,guard,Nat.add_mul_div_right _ _ (show 0 < 512 by decide),
    Nat.div_eq_of_lt q,Nat.mod_eq_of_lt q,hd,hm,lo,hi,eq]

theorem sizes (t h u v r : Nat) (hh : u < h)
    (hr : r < t) (hs : v < (t+127)/128) (multiple : t%4 = 0) :
    r/64 < (t+63)/64 ∧
    inner t u r / 4 < h*t/4 ∧
    line t h v u r < ((t+127)/128)*(h*t) := by
  have small := (coordinates t h v u r hh hr).2.2.2.2
  have d : h*t%4 = 0 := by simp [Nat.mul_mod,multiple]
  exact ⟨by omega,by omega,spans t h v u r hh hr _ hs⟩

theorem producer_unique (a : Sizes) (part head row k x y z n : Nat)
    (hh : head < a.heads) (hr : row < a.tokens) (hk : k < 32) (hz : z < a.heads)
    (ok : let i := line a.tokens a.heads part head row
          indexFor a false #[x,y,z] 4 (k*16+i*512) 16 "gs" = some n ∨
          indexFor a false #[x,y,z] 6 (i*4) 4 "gs" = some n) :
    x = row/64 ∧ y = part ∧ z = head := by
  obtain ⟨hd,hm,_⟩ := coordinates a.tokens a.heads part head row hh hr
  have q : k*16 < 512 := by omega
  simp [indexFor,guard,Nat.add_mul_div_right _ _ (show 0 < 512 by decide),
    Nat.div_eq_of_lt q,Nat.mod_eq_of_lt q,hd,hm] at ok
  have key : head + part*a.heads = y*a.heads+z ∧ row ≥ x*64 ∧ row < x*64+64 := by
    split at ok
    · rename_i r
      exact ⟨r.1.1,r.1.2,r.2⟩
    · rcases ok with e|e <;> cases e
  have e := key.1
  rw [Nat.add_comm (y*a.heads)] at e
  have e' := congrArg (· % a.heads) e
  simp [Nat.mod_eq_of_lt hh,Nat.mod_eq_of_lt hz] at e'
  have ym : y*a.heads = part*a.heads := by omega
  exact ⟨by omega,Nat.eq_of_mul_eq_mul_right (by omega) ym,e'.symm⟩

theorem consumer_unique (a : Sizes) (part head row k x n : Nat)
    (hh : head < a.heads) (hr : row < a.tokens) (hk : k < 32)
    (ok : let i := line a.tokens a.heads part head row
          indexFor a true #[x,0,0] 4 (k*16+i*512) 16 "gl" = some n ∨
          indexFor a true #[x,0,0] 6 (i*4) 4 "gl" = some n) :
    x = inner a.tokens head row / 4 := by
  obtain ⟨_,_,hd,hm,_⟩ := coordinates a.tokens a.heads part head row hh hr
  have q : k*16 < 512 := by omega
  simp [indexFor,guard,Nat.add_mul_div_right _ _ (show 0 < 512 by decide),
    Nat.div_eq_of_lt q,Nat.mod_eq_of_lt q,hd,hm] at ok
  split at ok
  · omega
  · rcases ok with e|e <;> cases e

#print axioms producer_unique
#print axioms consumer_unique
#print axioms coordinates
#print axioms injective
#print axioms spans
#print axioms onto
#print axioms writer
#print axioms reader
#print axioms sizes
end SplitLaw

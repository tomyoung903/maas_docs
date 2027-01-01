import WarmClock

/-! If two completed times are forced to agree, any incompatible pair
of observed bands rules out a precision target for this entire class.
Times and tolerance use integer numerators and arbitrary positive
denominators. The predictor may return a fractional nanosecond. -/
namespace SectorLife.WarmClock
structure Band where
  low : Nat
  high : Nat

def near (err denom scale value : Nat) (band : Band) :=
  scale*((denom-err)*band.low) ≤ denom*value ∧
  denom*value ≤ scale*((denom+err)*band.high)

def separates (err denom : Nat) (slow fast : Band) : Prop :=
  (denom+err)*fast.high < (denom-err)*slow.low

theorem noOverlap {err denom scale v : Nat} {slow fast : Band}
    (pos : 0 < scale) (sep : separates err denom slow fast)
    (a : near err denom scale v slow) (b : near err denom scale v fast) : False :=
  Nat.not_le_of_lt (Nat.mul_lt_mul_of_pos_left sep pos) (Nat.le_trans a.1 b.2)

theorem cutoff {err denom : Nat} {slow fast : Band} (budget : err ≤ denom) :
    separates err denom slow fast ↔
      err * (fast.high + slow.low) + denom * fast.high < denom * slow.low := by
  have h : (denom-err)*slow.low + err*slow.low = denom*slow.low := by
    rw [← Nat.add_mul,Nat.sub_add_cancel budget]
  rw [separates,Nat.add_mul,Nat.mul_add]
  omega

theorem incompatible {S I : Type} (m : Machine S I) (c : Nat) (s : S) (n : Nat)
    (a b : I → Sector) (u v : Hist I)
    (va : ∀ i, LRU.Valid c (a i).order) (vb : ∀ i, LRU.Valid c (b i).order)
    (pu : ∀ i, none ∈ u i) (pv : ∀ i, none ∈ v i)
    (fu : Fits m s c u n) (fv : Fits m s c v n)
    {err denom scale : Nat} {slow fast : Band}
    (pos : 0 < scale) (sep : separates err denom slow fast)
    (readout : S → Nat) :
    ¬(near err denom scale (readout (walk m c a s u n).1) slow ∧
      near err denom scale (readout (walk m c b s v n).1) fast) := by
  rw [invariant m c s n a b u v va vb pu pv fu fv]
  exact fun h => noOverlap pos sep h.1 h.2

#print axioms cutoff
#print axioms incompatible
end SectorLife.WarmClock

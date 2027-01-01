import ShapeCounts
namespace StackLaw.Copies
set_option maxHeartbeats 2000000

structure ErrorRow where
  prior : Int
  proposed : Int
  aMin : Int
  aMedian : Int
  aMax : Int
  bMin : Int
  bMedian : Int
  bMax : Int

def gain (r : ErrorRow) (t : Int) : Int :=
  max (r.prior-t) (t-r.prior) - max (r.proposed-t) (t-r.proposed)

def low (r : ErrorRow) (b : Bool) := if b then r.bMin else r.aMin
def middle (r : ErrorRow) (b : Bool) := if b then r.bMedian else r.aMedian
def high (r : ErrorRow) (b : Bool) := if b then r.bMax else r.aMax

def improving (r : ErrorRow) (b : Bool) : Prop :=
  r.prior < r.proposed ∧ low r b ≤ middle r b ∧ middle r b ≤ high r b ∧
  0 < gain r (low r b)

theorem monotone {r : ErrorRow} (b : Bool) (h : improving r b)
    (t : Int) (ht : low r b ≤ t ∧ t ≤ high r b) :
    0 < gain r (low r b) ∧ gain r (low r b) ≤ gain r t ∧
    gain r t ≤ gain r (high r b) ∧ gain r t ≤ r.proposed-r.prior := by
  unfold improving gain at *
  omega

def fmax : ErrorRow := ⟨7830,13155,13664,13824,14879,13568,13792,14273⟩
def fmin : ErrorRow := ⟨7830,13155,13695,13824,14400,13568,13856,14240⟩
def lerp : ErrorRow := ⟨7605,13157,13153,13312,13825,13024,13216,13824⟩
def mse : ErrorRow := ⟨7877,13154,14591,14911,15520,14720,14816,15680⟩

def totalAt (f : ErrorRow → Int) :=
  gain fmax (f fmax) + gain fmin (f fmin) + gain lerp (f lerp) + gain mse (f mse)

theorem alwaysBetter (b : Bool) :
    improving fmax b ∧ improving fmin b ∧ improving lerp b ∧ improving mse b := by
  cases b <;> unfold improving <;> decide +kernel

theorem panel (b : Bool) (f : ErrorRow → Int)
    (h : ∀ r ∈ [fmax,fmin,lerp,mse], low r b ≤ f r ∧ f r ≤ high r b) :
    (if b then 21213 else 21471) ≤ totalAt f ∧ totalAt f ≤ 21479 := by
  obtain ⟨p,q,r,s⟩ := alwaysBetter b
  have m := monotone b p _ (h fmax (by simp))
  have n := monotone b q _ (h fmin (by simp))
  have o := monotone b r _ (h lerp (by simp))
  have u := monotone b s _ (h mse (by simp))
  have l : totalAt (fun z => low z b) = (if b then 21213 else 21471) := by cases b <;> decide +kernel
  have a : totalAt (fun z => high z b) = 21479 := by cases b <;> decide +kernel
  rw [←l,←a]
  unfold totalAt
  dsimp only
  omega

theorem medianGain (b : Bool) : totalAt (fun z => middle z b) = 21479 := by
  cases b <;> decide +kernel

#print axioms panel
#print axioms medianGain
end StackLaw.Copies

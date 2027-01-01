import Rates
namespace Strips
set_option maxHeartbeats 3200000
set_option maxRecDepth 4000

structure Line where
  c : Int
  m : Int

def Line.val (l : Line) (r : Rate) := l.c*r.den - l.m*r.num

structure Strip where
  bottom : Line
  top : Line

variable {α : Type} {xs : List α} {S : α → Strip}

def Contains (s : Strip) (r : Rate) (v : Int) :=
  s.bottom.val r ≤ v ∧ v ≤ s.top.val r

def compatible (S : α → Strip) (p : α × α) : Need :=
  ⟨(S p.1).bottom.c-(S p.2).top.c, (S p.1).bottom.m-(S p.2).top.m⟩

theorem order {x y : α} {r : Rate} :
    Holds (compatible S (x,y)) r ↔ (S x).bottom.val r ≤ (S y).top.val r := by
  simp only [Holds,compatible,Line.val,Int.sub_mul]
  omega

theorem contact {x y : α} (h : Active (compatible S (x,y))) :
    (S x).bottom.val (cut _ h) = (S y).top.val (cut _ h) := by
  have k := atCut _ h
  simp only [Line.val]
  generalize cut (compatible S (x,y)) h = v at *
  simp only [compatible,Int.sub_mul] at k
  omega

theorem common {r : Rate}
    (h : ∀ x ∈ xs, ∀ y ∈ xs, (S x).bottom.val r ≤ (S y).top.val r) :
    ∃ g, ∀ t ∈ xs, Contains (S t) r g := by
  induction xs with
  | nil => exact ⟨0,by simp⟩
  | cons x ys ih =>
    obtain ⟨w,v⟩ := ih (fun y hy z hz => h y (.tail _ hy) z (.tail _ hz))
    have u := h x (.head _)
    have z := u x (.head _)
    refine ⟨max ((S x).bottom.val r) (min w ((S x).top.val r)),?_⟩
    intro a ha
    rcases List.mem_cons.mp ha with d|d
    · subst a
      unfold Contains
      omega
    · have h₁ := u a (.tail _ d)
      have h₂ := h a (.tail _ d) x (.head _)
      have h₃ := v a d
      unfold Contains at *
      omega

def pairs (xs : List α) := xs.flatMap (fun i => xs.map (fun j => (i,j)))

theorem inPairs {x y : α} : (x,y) ∈ pairs xs ↔ x ∈ xs ∧ y ∈ xs := by
  simp [pairs]

def Three (xs : List α) (S : α → Strip) :=
  ∀ x ∈ xs, ∀ y ∈ xs, ∀ z ∈ xs, ∃ (r : Rate) (g : Int),
    Contains (S x) r g ∧ Contains (S y) r g ∧ Contains (S z) r g

def Joint (xs : List α) (S : α → Strip) :=
  ∃ (r : Rate) (g : Int), ∀ x ∈ xs, Contains (S x) r g

/-- Helly's property for affine strips over the positive rational axis.
If no lower bound on the rate is active, a finite list of two-row
witnesses supplies a small positive rate. Otherwise choose the largest
active lower bound. Two edges meet there, pinning down g. A triple
with those two edges places each remaining strip over that point. -/
theorem threeSuffice : Joint xs S ↔ Three xs S := by
  constructor
  · rintro ⟨r,g,k⟩ x hx y hy z hz
    exact ⟨r,g,k x hx,k y hy,k z hz⟩
  intro h
  have single : ∀ p ∈ pairs xs, ∃ r, Holds (compatible S p) r := by
    rintro ⟨x,y⟩ hp
    obtain ⟨hx,hy⟩ := inPairs.mp hp
    obtain ⟨r,g,k,l,_⟩ := h x hx y hy y hy
    exact ⟨r,order.mpr (Int.le_trans k.1 l.2)⟩
  obtain ⟨b,hb⟩ := floorFor single
  obtain ⟨t,f,m⟩ := highest (compatible S) (pairs xs) b
  rcases m with d|⟨⟨x,y⟩,hxy,a,d⟩
  · subst t
    refine ⟨b,common ?_⟩
    intro x hx y hy
    have w := inPairs.mpr (And.intro hx hy)
    obtain ⟨s,v,k⟩ := hb (x,y) w
    exact order.mp (between (f _ w) v k)
  · have equal : (S x).bottom.val t = (S y).top.val t := d.symm ▸ contact a
    obtain ⟨hx,hy⟩ := inPairs.mp hxy
    refine ⟨t,(S y).top.val t,?_⟩
    intro z hz
    obtain ⟨s,g,k,l,v⟩ := h x hx y hy z hz
    have step : Prior t s := by
      rw [d]
      exact (before a s).mpr (order.mpr (Int.le_trans k.1 l.2))
    have lo := between (f (z,y) (inPairs.mpr ⟨hz,hy⟩)) step
       (order.mpr (Int.le_trans v.1 l.2))
    have hi := between (f (x,z) (inPairs.mpr ⟨hx,hz⟩)) step
       (order.mpr (Int.le_trans k.1 v.2))
    exact ⟨order.mp lo,equal ▸ order.mp hi⟩
end Strips

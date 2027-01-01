import Sweep
namespace Sweep
set_option maxHeartbeats 4500000

-- Constraints on three unknown times after arbitrary row shifts:
-- a ... f follow directed edges 01 10 02 20 12 21.
structure Edges where
  a : Int
  b : Int
  c : Int
  d : Int
  e : Int
  f : Int

def legal (g : Edges) (x y z : Int) : Prop :=
  y-x ≤ g.a ∧ x-y ≤ g.b ∧ z-x ≤ g.c ∧ x-z ≤ g.d ∧ z-y ≤ g.e ∧ y-z ≤ g.f

def cycles (g : Edges) : Prop :=
  0 ≤ g.a + g.b ∧ 0 ≤ g.c + g.d ∧ 0 ≤ g.e + g.f ∧
  0 ≤ g.a + g.e + g.d ∧ 0 ≤ g.c + g.f + g.b

def pathY (g : Edges) := min g.a (g.c + g.f)
def pathZ (g : Edges) := min g.c (g.a + g.e)

theorem distance (g : Edges) : (∃ x y z, legal g x y z) ↔ cycles g := by
  unfold legal cycles
  constructor
  · rintro ⟨x,y,z,h⟩;omega
  · intro h;exact ⟨0, pathY g, pathZ g, by unfold pathY pathZ;omega⟩

structure Window where
  l : Int
  u : Int

structure Trace where
  x : Window
  y : Window
  z : Window

def consistent (v : Trace) := v.x.l ≤ v.x.u ∧ v.y.l ≤ v.y.u ∧ v.z.l ≤ v.z.u
def okAt (v : Window) (e t : Int) := v.l - e ≤ t ∧ t ≤ v.u + e

def fit (v : Trace) (e x y z : Int) : Prop :=
  ∃ a : Int, okAt v.x e (x+a) ∧ okAt v.y e (y+a) ∧ okAt v.z e (z+a)

def edges (v : Trace) : Edges :=
  ⟨v.y.u-v.x.l,v.x.u-v.y.l,v.z.u-v.x.l,v.x.u-v.z.l,v.z.u-v.y.l,v.y.u-v.z.l⟩

def pad (g : Edges) (n : Int) : Edges :=
  ⟨g.a+2*n,g.b+2*n,g.c+2*n,g.d+2*n,g.e+2*n,g.f+2*n⟩

theorem eliminated (v : Trace) (e x y z : Int) (h : consistent v) (n : 0 ≤ e) :
    fit v e x y z ↔ legal (pad (edges v) e) x y z := by
  simp only [fit,okAt,legal,pad,edges]
  unfold consistent at h
  constructor
  · rintro ⟨a,d⟩;omega
  · intro d
    exact ⟨max (v.x.l-e-x) (max (v.y.l-e-y) (v.z.l-e-z)),by omega⟩

def tighten (g h : Edges) : Edges :=
  ⟨min g.a h.a,min g.b h.b,min g.c h.c,min g.d h.d,min g.e h.e,min g.f h.f⟩

def joint (g : Edges) : List Trace → Edges
  | [] => g
  | t::ts => tighten (edges t) (joint g ts)

theorem reduce (g : Edges) (v : List Trace) (e x y z : Int)
    (c : ∀ t ∈ v, consistent t) (n : 0 ≤ e) :
    legal (pad (joint g v) e) x y z ↔
      legal (pad g e) x y z ∧ ∀ t ∈ v, fit t e x y z := by
  induction v with
  | nil => simp [joint]
  | cons a v ih =>
    have h := ih (fun r hv => c r (List.mem_cons_of_mem _ hv))
    have l := eliminated a e x y z (c a (by simp)) n
    rw [joint]
    have m (a b : Edges) : legal (pad (tighten a b) e) x y z ↔
        legal (pad a e) x y z ∧ legal (pad b e) x y z := by
      simp only [legal,pad,tighten]
      omega
    rw [m,h,←l]
    simp [and_left_comm]

def twelve (g : Edges) :=
  max 0 (max (max (-3*(g.a+g.b)) (max (-3*(g.c+g.d)) (-3*(g.e+g.f))))
        (max (-2*(g.a+g.e+g.d)) (-2*(g.c+g.f+g.b))))

theorem critical (g : Edges) (e : Int) :
    (0 ≤ e ∧ cycles (pad g e)) ↔ twelve g ≤ 12*e := by
  simp only [cycles,pad,twelve];omega

theorem exactFit (t : Trace) (v : List Trace) (c : ∀ r ∈ t::v, consistent r) (e : Int) :
    (0 ≤ e ∧ ∃ x y z, ∀ r ∈ t::v, fit r e x y z) ↔ twelve (joint (edges t) v) ≤ 12*e := by
  rw [←critical,←distance]
  by_cases pos : 0 ≤ e
  · refine and_congr_right fun _ => ?_
    simp only [reduce (edges t) v e _ _ _ (fun a h => c a (List.mem_cons_of_mem _ h)) pos,
      List.forall_mem_cons,eliminated t e _ _ _ (c t (by simp)) pos]
  · simp [pos]

#print axioms exactFit
end Sweep

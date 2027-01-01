import Eliminate
namespace Inversion.Placement.Reduction
open Pulse
set_option maxHeartbeats 1400000
set_option maxRecDepth 8192

structure Book where
  n : Nat
  x : Samples
  K : List Nat
  lo : Nat
  hi : Nat

def price (b : Book) (t last i : Nat) (ys : List Deal) : Bool :=
  match ys with
  | [] => false
  | z::zs =>
    let c := chargeDiff b.n b.x t z
    legalDeal b.K z &&
    (if zs.isEmpty then (List.range (b.hi-i)).all (fun j => eliminates c z (i+j) last)
    else eliminates c z i last && price b t last (i+1) zs)

theorem validPrice {b : Book} {d : Nat} (rel : represents b.x d) (sz : short b.x)
    {f : Choice} {t last T i : Nat} {ys : List Deal}
    (given : pass (completeGrid b.n d f).outs (keepOnly b.K) T)
    (above : 3408 ≤ T) (start : i ≤ T) (stop : T < b.hi)
    (cert : price b t last i ys = true) :
    tail t (completeGrid b.n d f).outs ≤ possible T last := by
  induction ys generalizing i with
  | nil => simp [price] at cert
  | cons z rest ih =>
    rw [price] at cert
    simp only [Bool.and_eq_true] at cert
    have ok := cert
    by_cases done : rest.isEmpty = true
    · have step := ok.2
      simp only [done,ite_true] at step
      have h := List.all_eq_true.mp step (T-i) (List.mem_range.mpr (by omega))
      rw [Nat.add_sub_of_le start] at h
      exact removeRow rel sz given above ok.1 h
    · have step := ok.2
      simp only [done,Bool.false_eq_true,ite_false,Bool.and_eq_true] at step
      have p := step
      by_cases h : i = T
      · rw [h] at p
        exact removeRow rel sz given above ok.1 p.1
      · exact ih (by omega) p.2

structure Slice where
  last : Nat
  proof : List Deal

def step (b : Book) (t : Nat) (z : Slice) :=
  decide (t ≤ z.last ∧ z.last < 3408) &&
    (if z.proof.isEmpty then decide (t=z.last) && b.K.contains t
     else price b t z.last b.lo z.proof)

theorem validStep {b : Book} {d : Nat} (rel : represents b.x d) (sz : short b.x)
    {f : Choice} {t T : Nat} {z : Slice}
    (given : pass (completeGrid b.n d f).outs (keepOnly b.K) T)
    (above : 3408 ≤ T) (start : b.lo ≤ T) (stop : T < b.hi)
    (cert : step b t z = true) :
    ∀ u, t ≤ u → u ≤ z.last → withinTime T u (tail u (completeGrid b.n d f).outs) := by
  intro u tu uz
  simp only [step,Bool.and_eq_true,decide_eq_true_eq] at cert
  by_cases e : z.proof.isEmpty = true
  · have kept := cert.2
    simp only [e,ite_true,Bool.and_eq_true,decide_eq_true_eq,List.contains_iff_mem] at kept
    have eq : u = t := by omega
    rw [eq]
    exact given t (by omega) kept.2
  · have proof := cert.2
    simp only [e] at proof
    have bound := validPrice rel sz given above start stop proof
    have cap := (unitCap above cert.1.2).mpr bound
    exact Nat.le_trans (Nat.add_le_add (Nat.add_le_add_right (Nat.mul_le_mul_right den uz) L)
      (Nat.mul_le_mul_right H (earlier _ tu))) cap

def sequence (b : Book) (bound : Nat) : Nat → List Slice → Bool
  | t,[] => decide (bound ≤ t)
  | t,z::zs => step b t z && sequence b bound (z.last+1) zs

def coversSegment (b : Book) (q : Config) (a h : Nat) :=
  ∀ f : Choice, ∀ T : Nat, 3408 ≤ T → b.lo ≤ T → T < b.hi →
    pass (completeGrid b.n q.latency f).outs (keepOnly b.K) T →
    ∀ u, a ≤ u → u < h → withinTime T u (tail u (completeGrid b.n q.latency f).outs)

theorem segment {b : Book} {q : Config} {t bound : Nat} {s : List Slice}
    (rel : represents b.x q.latency) (sz : short b.x)
    (cert : sequence b bound t s = true) : coversSegment b q t bound := by
  intro f T above start stop given
  induction s generalizing t with
  | nil => simp only [sequence,decide_eq_true_eq] at cert;intros;omega
  | cons z rest ih =>
    simp only [sequence,Bool.and_eq_true] at cert
    intro u g v
    by_cases ok : u ≤ z.last
    · exact validStep rel sz given above start stop cert.1 u g ok
    · exact ih cert.2 u (by omega) v

theorem stitch {b : Book} {q : Config} {a c h : Nat}
    (first : coversSegment b q a c) (second : coversSegment b q c h) :
    coversSegment b q a h := by
  intro f T above start stop given u g v
  by_cases ok : u < c
  · exact first f T above start stop given u g ok
  · exact second f T above start stop given u (by omega) v

theorem complete {b : Book} {q : Config} {low : Test}
    (rel : represents b.x q.latency) (sz : short b.x)
    (hn : fits b.n) (model : selectedPlan q)
    (cert : lowCheck b.n b.x b.K low b.lo = true)
    (limit : sharp b.n q .free 3408 b.lo b.hi)
    (whole : coversSegment b q 0 3408) :
    precise b.n q (keepOnly b.K) := by
  intro f p hp T
  constructor
  · intro h t ht _
    exact (clockFromStores hn model hp T).mp h t ht
  · intro h
    by_cases done : b.hi ≤ T
    · exact Nat.le_trans (limit.2.1 f trivial p hp).2 done
    have lowT := lowerBudget rel sz h cert
    simp only [lowCheck,Bool.and_eq_true,decide_eq_true_eq] at cert
    have a : 3408 ≤ b.lo := Nat.le_of_lt cert.1.2
    apply (clockFromStores hn model hp T).mpr
    intro t ht
    exact whole f T (Nat.le_trans a lowT) lowT (by omega) h t (Nat.zero_le _) ht

#print axioms segment
#print axioms complete
end Inversion.Placement.Reduction

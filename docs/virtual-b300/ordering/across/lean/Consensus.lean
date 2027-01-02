import Std
/- Count witnesses for full-capacity integer clocks. A row gives a
   source order and its completion time under four alternative machines.
   The time vector for each native machine comes from its own order. -/
namespace Consensus
structure Run where
  pooled : Nat
  pooledWithFloor : Nat
  split : Nat
  splitWithFloor : Nat
  deriving Repr
structure Program where
  ident : Nat
  base : Run
  orders : List Run

def saves (b r : Run) (d : Nat) :=
  r.pooled+d ≤ b.pooled ∧ r.pooledWithFloor+d ≤ b.pooledWithFloor ∧
  r.split+d ≤ b.split ∧ r.splitWithFloor+d ≤ b.splitWithFloor

def gain (b r : Run) :=
  min (min (b.pooled-r.pooled) (b.pooledWithFloor-r.pooledWithFloor))
      (min (b.split-r.split) (b.splitWithFloor-r.splitWithFloor))

def margin (b : Run) : List Run → Nat
  | [] => 0
  | r :: rest => max (gain b r) (margin b rest)

theorem exact (b r : Run) (d : Nat) (positive : 0 < d) :
    d ≤ gain b r ↔ saves b r d := by
  unfold saves gain
  omega

theorem has_order (b : Run) (rs : List Run) (d : Nat) (positive : 0 < d) :
    d ≤ margin b rs ↔ ∃ r ∈ rs, saves b r d := by
  induction rs with
  | nil => simp [margin]; omega
  | cons x xs ih =>
    have hh : d ≤ max (gain b x) (margin b xs) ↔ d ≤ gain b x ∨ d ≤ margin b xs := by omega
    rw [margin, hh, exact b x d positive, ih]
    simp

theorem no_better (b : Run) (rs : List Run) (r : Run) (source : r ∈ rs)
    (d : Nat) (works : saves b r d) : d ≤ margin b rs := by
  by_cases pos : 0 < d
  · exact (has_order b rs d pos).mpr ⟨r,source,works⟩
  omega

def someFaster (b r : Run) :=
  r.pooled < b.pooled || r.pooledWithFloor < b.pooledWithFloor ||
  r.split < b.split || r.splitWithFloor < b.splitWithFloor

def safe (b r : Run) :=
  r.pooled ≤ b.pooled && r.pooledWithFloor ≤ b.pooledWithFloor &&
  r.split ≤ b.split && r.splitWithFloor ≤ b.splitWithFloor

def improves (b r : Run) := safe b r && someFaster b r

theorem weak (b r : Run) : improves b r = true ↔
    saves b r 0 ∧ ¬ saves r b 0 := by
  simp [improves, safe, saves, someFaster]
  omega

def original (p : Program) := (p.orders.drop 1).take 2

def selected (p : Program) :=
  (original p).any (fun r => r.pooled < p.base.pooled)

def nativeOK (p : Program) :=
  match p.orders with
  | a :: _ :: _ :: d :: _ :: _ :: g :: _ :: _ :: j :: _ :: _ :: [] =>
    a.pooled == p.base.pooled && d.pooledWithFloor == p.base.pooledWithFloor &&
    g.split == p.base.split && j.splitWithFloor == p.base.splitWithFloor
  | _ => false

structure Tally where
  cases : Nat
  first : Nat
  both : Nat
  strict : Nat
  weakCount : Nat
  safeCount : Nat
  someCount : Nat
  below : Nat
  above : Nat
  largest : Nat
  faults : Nat
  deriving BEq, DecidableEq, Repr

def zero : Tally := ⟨0,0,0,0,0,0,0,0,0,0,0⟩
def merge (s t : Tally) : Tally :=
  ⟨s.cases+t.cases,s.first+t.first,s.both+t.both,s.strict+t.strict,
   s.weakCount+t.weakCount,s.safeCount+t.safeCount,s.someCount+t.someCount,
   s.below+t.below,s.above+t.above,max s.largest t.largest,s.faults+t.faults⟩

def row (p : Program) : Tally :=
  let top := margin p.base p.orders
  let old := margin p.base (original p)
  ⟨1,(selected p).toNat,(0 < old : Bool).toNat,(0 < top : Bool).toNat,
   (p.orders.any (improves p.base)).toNat,(p.orders.any (safe p.base)).toNat,
   (p.orders.any (someFaster p.base)).toNat, (0 < top && top < 65).toNat,
   (65 < top : Bool).toNat,top,(!nativeOK p).toNat⟩

def all : List Program → Tally
  | [] => zero
  | p :: ps => merge (row p) (all ps)

theorem join (xs ys : List Program) : all (xs ++ ys) = merge (all xs) (all ys) := by
  induction xs with
  | nil => simp [all, merge, zero]
  | cons x xs ih =>
    simp only [List.cons_append,all,ih]
    simp [merge,Nat.add_assoc, Nat.max_assoc]

end Consensus
#print axioms Consensus.exact
#print axioms Consensus.has_order
#print axioms Consensus.no_better
#print axioms Consensus.weak
#print axioms Consensus.join

import DurationSignal
/-!
Use a compact certificate for all ordered pairs. A tenable pair needs
only one witness column. The lower-bound pair is checked against every
column. No assumption is made that the witness supplied is best.
-/
namespace DurationTable
open DurationOrder

structure Row where
  id : Nat
  batch : Nat
  length : Nat
  again : Bool
  misses : Nat
  amin : Nat
  amid : Nat
  amax : Nat
  bmin : Nat
  bmid : Nat
  bmax : Nat
  packed : Nat
  hints : Nat
  deriving DecidableEq

abbrev Col := Fin 105
def cols : List Col := List.finRange 105

/-- Entry zero is a constant. All entries are unsigned, with 20 bits each.
    Each eight-bit hint selects one coordinate, modulo the row width. -/
def atCol (r : Row) (k : Col) : Nat :=
  (r.packed >>> (20*k.val)) % 1048576
def choose (i j : Row) : Col :=
  ⟨((i.hints >>> (8*j.id)) % 256) % 105, Nat.mod_lt _ (by decide)⟩

abbrev Index (rs : List Row) := {r // r ∈ rs}
def world (rs : List Row) (ne : rs ≠ []) : Domain (Index rs) Col where
  rows := rs.attach
  cols := cols
  someRow := by
    cases rs with
    | nil => contradiction
    | cons r rs => simp
  someCol := by decide +kernel
  allRow := List.mem_attach rs
  allCol := List.mem_finRange

inductive Target
  | a | b | both | aMedian | bMedian | bothMedian
  deriving DecidableEq
def Target.lo : Target → Row → Nat
  | .a,r => r.amin
  | .b,r => r.bmin
  | .both,r => max r.amin r.bmin
  | .aMedian,r => r.amid
  | .bMedian,r => r.bmid
  | .bothMedian,r => max r.amid r.bmid
def Target.hi : Target → Row → Nat
  | .a,r => r.amax
  | .b,r => r.bmax
  | .both,r => min r.amax r.bmax
  | .aMedian,r => r.amid
  | .bMedian,r => r.bmid
  | .bothMedian,r => min r.amid r.bmid

structure Claim where
  target : Target
  e : Nat
  d : Nat
  p : Nat
  q : Nat
  deriving DecidableEq

def phase (c : Claim) (r : Row) := if r.again then c.q else c.p
def traffic (r : Row) := 1+r.misses

def valid (i : Row) : Bool :=
  cols.all fun k => decide (0 < atCol i k)

def passed (c : Claim) (i j : Row) : Bool :=
  let k := choose i j
  let l := c.target.lo i
  let h := c.target.hi j
  let u := atCol i k
  let v := atCol j k
  decide ((c.d-c.e)*l*v ≤ (c.d+c.e)*h*u) &&
    (decide (97*l*v ≤ 103*h*u) ||
    (decide (97*l*phase c j ≤ 103*h*phase c i) &&
     decide (97*l*traffic j ≤ 103*h*traffic i)))

def ticket (c : Claim) (i j : Row) (k : Col) : Bool :=
  let t := c.target.lo i * atCol j k
  let u := c.target.hi j * atCol i k
  decide (0 < t+u) && decide (c.e*(t+u) ≤ c.d*(t-u))

def blocks (c : Claim) (i j : Row) (k : Col) : Bool :=
  decide (103*c.target.hi j * atCol i k < 97*c.target.lo i * atCol j k)

def result (rs : List Row) (c : Claim) : Prop :=
  let x := fun i : Index rs => atCol i.val
  let lo := fun i : Index rs => c.target.lo i.val
  let hi := fun i : Index rs => c.target.hi i.val
  let bit := fun i : Index rs => phase c i.val
  let count := fun i : Index rs => traffic i.val
  (∀ e d, Within x lo hi e d ↔ d*c.e ≤ c.d*e) ∧
  (¬ Within x lo hi 3 100) ∧
  Within (withOne x bit) lo hi 3 100 ∧
  (∀ i j, c.q*bit i ≤ c.p*bit j) ∧
  Within (withOne x count) lo hi 3 100 ∧
  (∃ i j, ∀ (K : Type) (z : Index rs → Vec K), (∀ r k, 0 < z r k) →
     ∀ extra : List K, (∀ k, k ∈ extra) → Within (extend x z) lo hi 3 100 →
     ∃ k, c.p*z j k ≤ c.q*z i k)

theorem accept (rs : List Row) (c : Claim) (pos : rs.all valid = true)
    (all : ∀ i ∈ rs, ∀ j ∈ rs, passed c i j = true)
    (bounds : 0 < c.d ∧ 0 < c.q ∧ c.q ≤ c.p ∧ c.d*3 < 100*c.e)
    (a b : Index rs) (cost : cols.all (ticket c a.val b.val) = true)
    (u v : Index rs) (loss : cols.all (blocks c u.val v.val) = true)
    (price : c.q*(97*c.target.lo u.val) = c.p*(103*c.target.hi v.val))
    (hp : 0 < 103*c.target.hi v.val) : result rs c := by
  let x := fun i : Index rs => atCol i.val
  let lo := fun i : Index rs => c.target.lo i.val
  let hi := fun i : Index rs => c.target.hi i.val
  let bit := fun i : Index rs => phase c i.val
  let count := fun i : Index rs => traffic i.val
  have ne : rs ≠ [] := List.ne_nil_of_mem a.property
  let A := world rs ne
  have live (r : Index rs) (k : Col) : 0 < x r k :=
    of_decide_eq_true (List.all_eq_true.mp (List.all_eq_true.mp pos _ r.property)
      k (List.mem_finRange k))
  have get (i j : Index rs) :
      (∃ k, admits x lo hi c.e c.d i j k) ∧
      ((∃ k, admits x lo hi 3 100 i j k) ∨
        (rescue lo hi 3 100 i j bit ∧ rescue lo hi 3 100 i j count)) := by
    have t := all _ i.property _ j.property
    simp only [passed,Bool.and_eq_true,Bool.or_eq_true,decide_eq_true_eq] at t
    constructor
    · refine ⟨choose i.val j.val,(gap _ _ _ _).mp ?_⟩
      rw [left,right,← Nat.mul_assoc,← Nat.mul_assoc]
      exact t.1
    · rcases t.2 with h|h
      · left
        refine ⟨choose i.val j.val,(gap _ _ _ _).mp ?_⟩
        rw [left,right,← Nat.mul_assoc,← Nat.mul_assoc]
        exact h
      · exact .inr h
  have threshold : ∀ e d, Within x lo hi e d ↔ d*c.e ≤ c.d*e := by
    apply sharp A x lo hi live c.e c.d bounds.1 a b _ (fun i j => (get i j).1)
    intro k
    have t := List.all_eq_true.mp cost k (List.mem_finRange k)
    simp only [ticket,Bool.and_eq_true,decide_eq_true_eq] at t
    exact t
  have block (k : Col) : ¬ admits x lo hi 3 100 u v k := by
    intro test
    have t := List.all_eq_true.mp loss k (List.mem_finRange k)
    simp only [blocks,decide_eq_true_eq] at t
    have w := (gap _ _ _ _).mpr test
    rw [left,right,← Nat.mul_assoc,← Nat.mul_assoc] at w
    exact Nat.not_le_of_lt t w
  refine ⟨threshold,fun bad => (Nat.not_le_of_lt bounds.2.2.2) ((threshold _ _).mp bad),
    enough A x lo hi 3 100 bit live ?_ ?_,?_,
    enough A x lo hi 3 100 count live ?_ ?_,u,v,?_⟩
  · intro i
    unfold bit phase
    split <;> omega
  · exact fun i j => (get i j).2.imp_right And.left
  · intro i j
    have le := bounds.2.2.1
    have b1 : bit i ≤ c.p := by unfold bit phase;split <;> omega
    have b2 : c.q ≤ bit j := by unfold bit phase;split <;> omega
    rw [Nat.mul_comm c.p]
    exact Nat.mul_le_mul b2 b1
  · intro i; unfold count traffic;omega
  · exact fun i j => (get i j).2.imp_right And.right
  · intro K z good extra cover fits
    exact spanNeeded A x lo hi z 3 100 u v c.p c.q block live good extra cover price hp fits

#print axioms accept
end DurationTable

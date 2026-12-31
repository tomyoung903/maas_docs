import Std

/-!
An intentionally generous relaxation. Every archived launch may choose
its own predicted time from the full menu of eligibility policies.
Truncating the loss is always in the direction favorable to the model.
All scores use integer nanoseconds and parts per trillion.
-/
namespace FreeChoice
structure Trial where
  lo : Nat
  mid : Nat
  hi : Nat
  menu : List Nat
  deriving Repr

def scale : Nat := 1000000000000
def delta (m x : Nat) := (m - x) + (x - m)
def loss (m x : Nat) := (delta m x * scale) / m
def hit (q : Trial) (x : Nat) : Nat := if q.lo ≤ x && x ≤ q.hi then 1 else 0
def close (q : Trial) (x : Nat) : Nat := if 10 * delta q.mid x ≤ q.mid then 1 else 0

def valid (q : Trial) : Bool :=
  q.lo > 0 && q.lo ≤ q.mid && q.mid ≤ q.hi && !q.menu.isEmpty && q.menu.all (· > 0)

def worstFloor (q : Trial) :=
  (q.menu.map (loss q.mid)).min?.getD 0
def sometimes (g : Trial → Nat → Nat) (q : Trial) :=
  (q.menu.map (g q)).max?.getD 0
def total (rows : List Trial) (f : Trial → Nat) := (rows.map f).sum

theorem truncated {x y v : Nat} (positive : 0 < y) (h : v ≤ loss y x) :
    v * y ≤ delta y x * scale :=
  (Nat.le_div_iff_mul_le positive).mp h

theorem floor_le {q : Trial} {x : Nat} (m : x ∈ q.menu) :
    worstFloor q ≤ loss q.mid x := by
  unfold worstFloor
  generalize h : (q.menu.map (loss q.mid)).min? = a
  cases a with
  | none => exact Nat.zero_le _
  | some r =>
    exact (List.min?_eq_some_iff.mp h).2 _ (List.mem_map_of_mem m)

theorem ceiling {q : Trial} {x : Nat} (m : x ∈ q.menu)
    (g : Trial → Nat → Nat) : g q x ≤ sometimes g q := by
  unfold sometimes
  generalize h : (q.menu.map (g q)).max? = a
  cases a with
  | none =>
    have : g q x ∈ q.menu.map (g q) := List.mem_map_of_mem m
    rw [List.max?_eq_none_iff.mp h] at this
    contradiction
  | some r => exact (List.max?_eq_some_iff.mp h).2 _ (List.mem_map_of_mem m)

structure Outcome where
  loss : Nat
  inside : Nat
  ten : Nat

inductive admissible : List Trial → List Nat → Prop
  | nil : admissible [] []
  | cons {q : Trial} {x : Nat} {qs : List Trial} {xs : List Nat} :
      x ∈ q.menu → admissible qs xs → admissible (q::qs) (x::xs)

def observe : List Trial → List Nat → Outcome
  | q::qs, x::xs =>
    let later := observe qs xs
    ⟨loss q.mid x + later.loss, hit q x + later.inside, close q x + later.ten⟩
  | _,_ => ⟨0,0,0⟩

theorem best_case {rows : List Trial} {choices : List Nat} (h : admissible rows choices) :
    total rows worstFloor ≤ (observe rows choices).loss ∧
    (observe rows choices).inside ≤ total rows (sometimes hit) ∧
    (observe rows choices).ten ≤ total rows (sometimes close) := by
  induction h with
  | nil => exact ⟨Nat.le_refl _,Nat.le_refl _,Nat.le_refl _⟩
  | cons m _ ih =>
    simp only [total,List.map_cons,List.sum_cons,observe]
    exact ⟨Nat.add_le_add (floor_le m) ih.1,Nat.add_le_add (ceiling m hit) ih.2.1,
           Nat.add_le_add (ceiling m close) ih.2.2⟩

#print axioms best_case
#print axioms truncated
end FreeChoice

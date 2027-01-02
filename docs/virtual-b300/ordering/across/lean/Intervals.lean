import Consensus
import ServiceBand

/- A positive saving is required for each alternative route pair.
   The baseline may be any of the four recorded native scripts, with
   optional extra issue delays. The candidate replays its order ASAP. -/
namespace CrossLimit
open OrderTransfer ReadRank ServiceOrder.Vary

abbrev Template := Consensus.Run
abbrev Job := Consensus.Program
abbrev Script := List (List Grant)

def endpoint (x : Template) (side floorOn : Bool) : Nat :=
  if side then
    if floorOn then x.splitWithFloor else x.split
  else
    if floorOn then x.pooledWithFloor else x.pooled

def references (j : Job) : List Template :=
  match j.orders with
  | a :: _ :: _ :: b :: _ :: _ :: c :: _ :: _ :: d :: _ :: _ :: [] => [a,b,c,d]
  | _ => [j.base]

def minimum (side : Bool) (acc : Nat) : List Template → Nat
  | [] => acc
  | x :: xs => min (endpoint x side false) (minimum side acc xs)

theorem minimum_ok (s : Bool) (acc : Nat) (xs : List Template) (n : Nat) :
    n ≤ minimum s acc xs ↔ n ≤ acc ∧ ∀ x ∈ xs, n ≤ endpoint x s false := by
  induction xs with
  | nil => simp [minimum]
  | cons x xs ih =>
    rw [minimum, Nat.le_min, ih]
    simp only [List.forall_mem_cons]
    exact and_left_comm

def best (j : Job) (s : Bool) :=
  match references j with
  | [] => 0
  | x :: xs => minimum s (endpoint x s false) xs

theorem best_ok (j : Job) (s : Bool) (n : Nat) :
    n ≤ best j s ↔ ∀ x ∈ references j, n ≤ endpoint x s false := by
  unfold best
  cases e : references j with
  | nil =>
    unfold references at e
    split at e <;> contradiction
  | cons x xs =>
    simp [minimum_ok]

def slack (common split : Nat) (r : Template) (change : Bool) :=
  if change then min common split - max r.pooledWithFloor r.splitWithFloor
  else min (common-r.pooledWithFloor) (split-r.splitWithFloor)

def admissible (j : Job) (r : Template) (change : Bool) (d : Nat) :=
  ∀ s t : Bool, (change = true ∨ s = t) →
    ∀ b ∈ references j, endpoint r s true + d ≤ endpoint b t false

theorem sharp (j : Job) (r : Template) (change : Bool) (d : Nat) (hp : 0 < d) :
    d ≤ slack (best j false) (best j true) r change ↔ admissible j r change d := by
  unfold admissible
  simp only [← best_ok]
  cases change <;> simp [slack, endpoint, Bool.forall_bool] <;> omega

def pick (common split : Nat) (change : Bool) : List Template → Nat
  | [] => 0
  | y :: ys => max (slack common split y change) (pick common split change ys)

theorem exists_order (j : Job) (ys : List Template) (change : Bool) (d : Nat) (hp : 0 < d) :
    d ≤ pick (best j false) (best j true) change ys ↔
      ∃ r ∈ ys, admissible j r change d := by
  induction ys with
  | nil => simp [pick]; omega
  | cons y ys ih =>
    have h (a b : Nat) : d ≤ max a b ↔ d ≤ a ∨ d ≤ b := by omega
    rw [pick, h, ih, sharp j y change d hp]
    simp

def realizes (r : Template) (script : Script) : Prop :=
  ∀ s : Bool,
   ServiceOrder.time (lower s) asap 1036288 initial script = endpoint r s false ∧
   ServiceOrder.time (upper s) asap 1036288 initial script = endpoint r s true

def always (j : Job) (a : Script) (change : Bool) (d : Nat) :=
  ∀ s t : Bool, (change = true ∨ s = t) → ∀ b ∈ references j,
    ∀ g, realizes b g → ∀ P Q, InBand s P → InBand t Q → ∀ delay,
    total P asap 1036288 initial a + d ≤ total Q delay 1036288 initial g

theorem intervals (j : Job) (r : Template) (a : Script) (ha : realizes r a)
    (base : ∀ b ∈ references j, ∃ g, realizes b g) (change : Bool) (d : Nat) :
    admissible j r change d ↔ always j a change d := by
  constructor
  · intro h s t e b be g hg
    apply (exact_margin (s₁:=s) (s₂:=t) a g 1036288 d).mpr
    rw [(ha s).2, (hg t).1]
    exact h s t e b be
  · intro h s t e b be
    obtain ⟨g,hg⟩ := base b be
    have q := (exact_margin (s₁:=s) (s₂:=t) a g 1036288 d).mp (h s t e b be g hg)
    rw [(ha s).2, (hg t).1] at q
    exact q

def limit (j : Job) (change : Bool) :=
  pick (best j false) (best j true) change j.orders

theorem universal (j : Job) (valid : ∀ r ∈ j.orders, ∃ a, realizes r a)
    (base : ∀ b ∈ references j, ∃ g, realizes b g)
    (change : Bool) (d : Nat) (hp : 0 < d) :
    d ≤ limit j change ↔ ∃ r ∈ j.orders, ∃ a, realizes r a ∧ always j a change d := by
  rw [limit, exists_order j j.orders change d hp]
  constructor
  · rintro ⟨r,hr,q⟩
    obtain ⟨a,ha⟩ := valid r hr
    exact ⟨r,hr,a,ha,(intervals j r a ha base change d).mp q⟩
  · rintro ⟨r,hr,a,ha,q⟩
    exact ⟨r,hr,(intervals j r a ha base change d).mpr q⟩

theorem stronger (j : Job) : limit j true ≤ limit j false := by
  by_cases h : 0 < limit j true
  · obtain ⟨r,hr,hp⟩ := (exists_order j j.orders true _ h).mp (Nat.le_refl _)
    exact (exists_order j j.orders false _ h).mpr ⟨r,hr,fun s t _ => hp s t (Or.inl rfl)⟩
  omega

def winners (xs : List Job) : List (Nat × Nat × Nat) :=
  xs.filterMap (fun x => if 0 < limit x false then some (x.ident,limit x false,limit x true) else none)

theorem append (xs ys : List Job) : winners (xs ++ ys) = winners xs ++ winners ys := by
  simp only [winners, List.filterMap_append]

end CrossLimit
#print axioms CrossLimit.sharp
#print axioms CrossLimit.exists_order
#print axioms CrossLimit.intervals
#print axioms CrossLimit.universal
#print axioms CrossLimit.stronger
#print axioms CrossLimit.append

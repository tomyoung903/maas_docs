import MemoryData
/-!
Theorems about the information in a sequence of observations. No numbers
from this file enter a simulator. A model carries a state at launch
boundaries, sees the current graph identity, and has an arbitrary rational
output for that pair. A hidden sequence number, measurement, or a clock
would be additional state. We test worst-case relative error on the
recorded durations. These are not generalization or hardware claims.
-/
namespace MemoryLimit
set_option maxRecDepth 12000
set_option maxHeartbeats 12000000
abbrev Shot := Bool × Nat
def pair (r : Round) : List Shot :=
  let a := r.a.map (fun t => (true,t))
  let b := r.b.map (fun t => (false,t))
  if r.firstA then a++b else b++a
def shots := rounds.flatMap pair
theorem records : rounds.length = 41 ∧
    (rounds.all fun r => r.a.length == 6 && r.b.length == 6) = true ∧
    warmupFirstA = false ∧ shots.length = 492 ∧
    (shots.filter fun r => r.1).length = 246 ∧
    (false, 10048) ∈ shots ∧ (false, 10848) ∈ shots ∧
    (false, 12448) ∈ shots ∧ (false, 15777) ∈ shots := by decide +kernel

structure Ratio where
  n : Nat
  d : Nat
  pos : 0 < d

variable {κ : Type}
abbrev Step (κ : Type) := κ → Bool → κ
abbrev Decoder (κ : Type) := κ → Bool → Ratio

def annotate (next : Step κ) : κ → List Shot → List (κ × Shot)
  | _, [] => []
  | s, x::rest => (s,x)::annotate next (next s x.1) rest

theorem tagged (next : Step κ) (s : κ) {xs : List Shot} {x : Shot} (h : x ∈ xs) :
    ∃ t, (t,x) ∈ annotate next s xs := by
  induction xs generalizing s with
  | nil => simp at h
  | cons y ys ih =>
    rcases List.mem_cons.mp h with e|m
    · exact ⟨s, List.mem_cons.mpr (Or.inl (by rw [e]))⟩
    · obtain ⟨t, ht⟩ := ih (next s y.1) m
      exact ⟨t,List.mem_cons_of_mem _ ht⟩

def closer (p q : Nat) (x : Ratio) (t : Nat) :=
  (q-p)*t*x.d < q*x.n ∧ q*x.n < (q+p)*t*x.d

def improvement (p q : Nat) (next : Step κ) (start : κ) (read : Decoder κ) :=
  ∀ z ∈ annotate next start shots, closer p q (read z.1 z.2.1) z.2.2

theorem forces {p q a b : Nat} {price : κ → Ratio} {i j : κ}
    (gap : (q+p)*a ≤ (q-p)*b)
    (u : closer p q (price i) a) (v : closer p q (price j) b) : i ≠ j := by
  intro e
  subst j
  have k := Nat.mul_le_mul_right (price i).d gap
  exact Nat.not_lt_of_le k (Nat.lt_trans v.1 u.2)

theorem oneLower (next : Step (Fin 1)) (s) (r : Decoder (Fin 1)) :
    ¬ improvement 5729 25825 next s r := by
  intro h
  obtain ⟨_,_,_,_,_,w,_,_,z⟩ := records
  obtain ⟨i,hi⟩ := tagged next s w
  obtain ⟨j,hj⟩ := tagged next s z
  have c := forces (price := fun t => r t false) (i:=i) (j:=j)
    (p:=5729) (q:=25825) (a:=10048) (b:=15777) (by decide) (h _ hi) (h _ hj)
  exact c (by omega)

theorem twoLower (next : Step (Fin 2)) (s) (r : Decoder (Fin 2)) :
    ¬ improvement 75 703 next s r := by
  intro h
  obtain ⟨_,_,_,_,_,w,_,y,z⟩ := records
  obtain ⟨i,hi⟩ := tagged next s w
  obtain ⟨j,hj⟩ := tagged next s y
  obtain ⟨k,hk⟩ := tagged next s z
  have a : closer 75 703 (r i false) 10048 := h _ hi
  have b : closer 75 703 (r j false) 12448 := h _ hj
  have c : closer 75 703 (r k false) 15777 := h _ hk
  have ij := forces (price:=fun t => r t false) (i:=i) (j:=j) (by decide) a b
  have ik := forces (price:=fun t => r t false) (i:=i) (j:=k) (by decide) a c
  have jk := forces (price:=fun t => r t false) (i:=j) (j:=k) (by decide) b c
  omega

theorem threeLower (next : Step (Fin 3)) (s) (r : Decoder (Fin 3)) :
    ¬ improvement 25 653 next s r := by
  intro h
  obtain ⟨_,_,_,_,_,w,x,y,z⟩ := records
  obtain ⟨i,hi⟩ := tagged next s w
  obtain ⟨j,hj⟩ := tagged next s x
  obtain ⟨k,hk⟩ := tagged next s y
  obtain ⟨l,hl⟩ := tagged next s z
  have a : closer 25 653 (r i false) 10048 := h _ hi
  have b : closer 25 653 (r j false) 10848 := h _ hj
  have c : closer 25 653 (r k false) 12448 := h _ hk
  have d : closer 25 653 (r l false) 15777 := h _ hl
  have ij := forces (price:=fun t => r t false) (i:=i) (j:=j) (by decide) a b
  have ik := forces (price:=fun t => r t false) (i:=i) (j:=k) (by decide) a c
  have il := forces (price:=fun t => r t false) (i:=i) (j:=l) (by decide) a d
  have jk := forces (price:=fun t => r t false) (i:=j) (j:=k) (by decide) b c
  have jl := forces (price:=fun t => r t false) (i:=j) (j:=l) (by decide) b d
  have kl := forces (price:=fun t => r t false) (i:=k) (j:=l) (by decide) c d
  omega

/-- Interval feasibility for validation only. An arbitrary common rational
    exists when the observations' acceptable intervals intersect. The
    endpoints below are certificates, never a deployed decoder. -/
def within (p q : Nat) (x : Ratio) (t : Nat) :=
  (q-p)*t*x.d ≤ q*x.n ∧ q*x.n ≤ (q+p)*t*x.d

def possible (p q : Nat) (next : Step κ) (s : κ) :=
  ∃ read : Decoder κ,
    ∀ z ∈ annotate next s shots, within p q (read z.1 z.2.1) z.2.2

def overlap (p q : Nat) (lo : κ → Bool → Nat) (z : κ × Shot) :=
  let u := lo z.1 z.2.1
  decide (u ≤ z.2.2 ∧ (q-p)*z.2.2 ≤ (q+p)*u)

theorem resolve {p q : Nat} (pos : 0 < q) (next : Step κ) (s : κ) (lo : κ → Bool → Nat)
    (ok : (annotate next s shots).all (overlap p q lo) = true) :
    possible p q next s := by
  refine ⟨fun i b => ⟨(q+p)*lo i b,q,pos⟩,?_⟩
  intro z h
  have good := of_decide_eq_true (List.all_eq_true.mp ok z h)
  let u := lo z.1 z.2.1
  change (q-p)*z.2.2*q ≤ q*((q+p)*u) ∧ q*((q+p)*u) ≤ (q+p)*z.2.2*q
  rw [Nat.mul_comm q ((q+p)*u)]
  exact ⟨Nat.mul_le_mul_right q good.2,
    Nat.mul_le_mul_right q (Nat.mul_le_mul_left (q+p) good.1)⟩

/-- The warmup ends with six A launches. The one-state machine ignores
    this. Two states remember the previous input. Three distinguish
    steady A, a change, and steady B. No observation enters a transition. -/
def discard : Step (Fin 1) := fun _ _ => 0
def lastOnly : Step (Fin 2) := fun _ b => if b then 0 else 1
def steady : Step (Fin 3) := fun i b =>
  if b then (if i == 2 then 1 else 0) else (if i == 0 then 1 else 2)

theorem oneUpper : possible 5729 25825 discard 0 :=
  resolve (by decide) _ _ (fun _ b => if b then 16608 else 10048) (by decide +kernel)
theorem twoUpper : possible 75 703 lastOnly 0 :=
  resolve (by decide) _ _
    (fun i b => if b then (if i == 0 then 16608 else 18591)
                          else (if i == 0 then 14752 else 10048)) (by decide +kernel)
theorem threeUpper : possible 25 653 steady 0 :=
  resolve (by decide) _ _ (fun i b =>
    if b then (if i == 0 then 16608 else if i == 1 then 17184 else 18591)
    else (if i == 0 then 14752 else if i == 1 then 11680 else 10048)) (by decide +kernel)

#print axioms oneUpper
#print axioms twoUpper
#print axioms threeUpper
#print axioms records
#print axioms oneLower
#print axioms twoLower
#print axioms threeLower
end MemoryLimit

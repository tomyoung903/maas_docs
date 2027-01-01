import Std
namespace IssueCache
set_option maxHeartbeats 2000000

-- Each lane is the head instruction of a live warp. A private issue can
-- only touch its own scheduling port and that port's local resource.
structure Lane where
  port : Nat
  unit : Nat
  eligible : Nat
  read : Bool
  age : Nat
  slot : Nat

structure State where
  now : Nat
  ports : Nat → Nat
  pipes : Nat → Nat → Nat
  memory : Nat
  completions : List Nat

def outstanding (t : Nat) (xs : List Nat) := xs.filter (fun u => decide (t < u))
def gate (xs : List Nat) :=
  if xs.length = 21 then xs.headD 0 else 0

theorem shortened (xs : List Nat) (h : xs.length ≤ 21)
    (hs : xs.Pairwise (· ≤ ·)) (t : Nat) :
    max t (gate (outstanding t xs)) = max t (gate xs) := by
  have h₀ : (outstanding t xs).Sublist xs := List.filter_sublist
  have h₁ := h₀.length_le
  by_cases hf : (outstanding t xs).length = xs.length
  · rw [h₀.eq_of_length_le (by omega)]
  have hv : gate (outstanding t xs) = 0 := by
    unfold gate
    rw [ite_eq_right (by omega)]
  rw [hv]
  by_cases he : xs.length = 21
  · cases xs with
    | nil => simp at he
    | cons x ys =>
      by_cases hx : t < x
      · have hkeep : ∀ y ∈ ys, t < y := by
          exact fun y hy => Nat.lt_of_lt_of_le hx ((List.pairwise_cons.mp hs).1 y hy)
        have heq : outstanding t (x::ys) = x::ys := by
          exact List.filter_eq_self.mpr (by simp [hx]; exact hkeep)
        exact False.elim (hf (by rw [heq]))
      · simp only [gate,he,ite_true,List.headD_cons]
        omega
  · simp [gate,he]

def resource (s : State) (w : Lane) :=
  if w.unit = 8 then s.memory else s.pipes w.port w.unit

def clock (s : State) (w : Lane) :=
  max (max s.now w.eligible) (max (s.ports w.port)
    (max (resource s w) (if w.read then gate s.completions else 0)))

def laneKey (t : Nat) (w : Lane) := 4294967296*t + (w.age+1)*64 + w.slot

def issue (s : State) (p u t d : Nat) : State :=
  { now := t
    ports := fun i => if i = p then t+1 else s.ports i
    pipes := fun i j => if i = p ∧ j = u then t+d else s.pipes i j
    memory := s.memory
    completions := outstanding t s.completions }

def keep (p u t d : Nat) (w : Lane) (saved : Nat) :=
  if w.port = p then max saved (max (t+1) (if w.unit = u then t+d else 0)) else saved

theorem privateStep (s : State) (w : Lane) (p u t d : Nat)
    (hm : u < 8) (hp : s.ports p ≤ t) (hu : s.pipes p u ≤ t)
    (hc : s.completions.length ≤ 21) (hs : s.completions.Pairwise (· ≤ ·)) (ht : s.now ≤ t) (hmin : t ≤ clock s w) :
    clock (issue s p u t d) w = keep p u t d w (clock s w) := by
  have q := shortened s.completions hc hs t
  simp only [issue,clock,resource,keep] at *
  grind

-- The just-issued warp may have a new eligible time, read flag and
-- instruction resource. It is refreshed from the updated state.
def refresh (s : State) (w : Lane) :=
  max w.eligible (max (resource s w) (if w.read then gate s.completions else 0))

theorem refreshHead (s : State) (w : Lane) (p u t d : Nat)
    (hm : u < 8) (hw : w.port = p) :
    let s' := issue s p u t d
    keep p u t d w (refresh s' w) = clock s' w := by
  simp only [issue,keep,refresh,resource,clock]
  grind

-- The optimized update agrees with a full refresh across all active
-- heads, including the newly marked head at the issuing slot. After a
-- shared transaction a full refresh is needed.
def replace (s : State) (p u t d : Nat) (fresh : Option Lane) (w : Lane) :=
  match fresh with
  | none => (w, keep p u t d w (clock s w))
  | some w' => (w', keep p u t d w' (refresh (issue s p u t d) w'))

def heads (slots : List (Lane × Option Lane)) :=
  slots.map fun z => z.2.getD z.1

theorem rebuild (s : State) (p u t d : Nat) (slots : List (Lane × Option Lane))
    (hm : u < 8) (hp : s.ports p ≤ t) (hu : s.pipes p u ≤ t)
    (hc : s.completions.length ≤ 21) (hs : s.completions.Pairwise (· ≤ ·)) (ht : s.now ≤ t)
    (hmin : ∀ z ∈ slots, t ≤ clock s z.1)
    (hf : ∀ z ∈ slots, ∀ w, z.2 = some w → w.port = p) :
    (slots.map fun z => replace s p u t d z.2 z.1) =
    ((heads slots).map fun w => (w, clock (issue s p u t d) w)) := by
  rw [heads,List.map_map]
  apply List.map_congr_left
  rintro ⟨w, _ | w'⟩ h
  · exact congrArg (Prod.mk w) (privateStep s w p u t d hm hp hu hc hs ht (hmin _ h)).symm
  · exact congrArg (Prod.mk w') (refreshHead s w' p u t d hm (hf _ h w' rfl))
#print axioms rebuild

-- SIMD reduction. Filtering on the minimum time before minimizing rank
-- is equivalent to minimizing the 64-bit local key. An idle column has
-- no scheduled event even if a stale rank remains in every lane.
abbrev Limit := 2147483647
abbrev All := 4294967295
abbrev NoneKey := 18446744073709551615
def firstTime : List (Nat × Nat) → Nat
  | [] => Limit
  | (t,_)::xs => min t (firstTime xs)
def atTime (q : Nat) : List (Nat × Nat) → Nat
  | [] => All
  | (t,r)::xs => min (if t = q then r else All) (atTime q xs)
def packed (t r : Nat) := if t = Limit then NoneKey else 4294967296*t+r
def scalar : List (Nat × Nat) → Nat
  | [] => NoneKey
  | (t,r)::xs => min (packed t r) (scalar xs)

theorem atMost (xs : List (Nat × Nat)) (t : Nat) : atTime t xs ≤ All := by
  induction xs with
  | nil => exact Nat.le_refl _
  | cons p xs ih =>
    cases p
    exact Nat.le_trans (Nat.min_le_right _ _) ih

theorem noRank (xs : List (Nat × Nat)) (q : Nat) (h : q < firstTime xs) :
    atTime q xs = All := by
  induction xs with
  | nil => rfl
  | cons p xs ih =>
    rcases p with ⟨t,r⟩
    simp only [firstTime] at h
    rw [atTime,ite_eq_right (by omega),ih (by omega),Nat.min_self]

theorem splitMin (xs : List (Nat × Nat))
    (h : ∀ p ∈ xs, p.1 ≤ Limit ∧ p.2 ≤ All) :
    packed (firstTime xs) (atTime (firstTime xs) xs) = scalar xs := by
  induction xs with
  | nil => rfl
  | cons p xs ih =>
    rcases p with ⟨t,r⟩
    simp only [List.forall_mem_cons] at h
    have hv := atMost xs (firstTime xs)
    have hm : firstTime xs ≤ Limit := by
      cases xs with
      | nil => exact Nat.le_refl _
      | cons a xs =>
        rcases a with ⟨v,j⟩
        exact Nat.le_trans (Nat.min_le_left v _) (h.2 _ (List.mem_cons_self ..)).1
    rw [scalar,← ih h.2,firstTime,atTime]
    rcases Nat.lt_trichotomy t (firstTime xs) with hl|he|hg
    · rw [Nat.min_eq_left (by omega),noRank xs t hl]
      simp only [packed,Limit,NoneKey,All] at *
      split <;> grind
    · subst t
      simp only [Nat.min_self,packed,Limit,NoneKey,All] at *
      split <;> grind
    · rw [Nat.min_eq_right (by omega)]
      simp only [packed,Limit,NoneKey,All] at *
      split <;> grind

-- A slot breaks ties only locally. A retiring block has ordinal zero.
def event (t rank slot : Nat) := 4294967296*t + rank*64 + slot
def global (v sm : Nat) := (v/64)*256+sm

theorem encode (t age slot sm : Nat) (ht : t < 1073741824)
    (ha : age < 33554432) (hw : slot < 64) (hi : sm < 148) :
    let v := event t (age+1) slot
    v < NoneKey ∧ v / 4294967296 = t ∧ v % 64 = slot ∧ v % 4294967296 ≥ 64 ∧
    global v sm = t*17179869184 + (age+1)*256 + sm ∧ global v sm < NoneKey := by
  simp only [global,event,NoneKey]
  omega

theorem order (t r w s u a z i : Nat)
    (hr : r ≤ 33554432) (hw : w < 64) (hs : s < 148)
    (ha : a ≤ 33554432) (hz : z < 64) (hi : i < 148) :
    (event t r w < event u a z ↔ t < u ∨ t = u ∧ (r < a ∨ r = a ∧ w < z)) ∧
    (global (event t r w) s < global (event u a z) i ↔
      t < u ∨ t = u ∧ (r < a ∨ r = a ∧ s < i)) := by
  simp only [global,event]
  constructor <;> omega

#print axioms privateStep
#print axioms splitMin
#print axioms encode
#print axioms order
end IssueCache

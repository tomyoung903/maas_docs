import ServiceClock
/-!
Use one tail coordinate per address for the proof. A charge increments
every coordinate on the same route, so equal routes can store just one
coordinate. Splitting a route removes blockers and neither requires nor
implies a change in the price of one sector.
-/
namespace ServiceOrder
open OrderTransfer ReadRank

def address : Access → Nat
  | .read k | .write k => k

structure Fabric where
  lane : Nat → Nat
  cost : Nat
  hit : Nat
  miss : Nat

def charge (v : Fabric) (z : Access) (t : Nat) (x : Board) : Board := fun i =>
  if v.lane i = v.lane (address z) then max (x i) (t * board.den) + v.cost
  else x i

def response (v : Fabric) (t : Nat) : Access → Nat
  | .read _ => t + v.miss
  | .write _ => t

def machine (v : Fabric) : Device where
  book := charge v
  due := fun z t y => max (ceilTick board (y (address z))) (response v t z)
  ready := fun _ t => t + v.hit

/-- Storing one tail per lane gives the same transition on every address. -/
def compress (v : Fabric) (z : Access) (t : Nat) (y : Board) : Board := fun i =>
  if i = v.lane (address z) then max (y i) (t * board.den) + v.cost else y i

theorem compressed (v : Fabric) (t : Nat) (z : Access) (y : Board) :
    charge v z t (y ∘ v.lane) = compress v z t y ∘ v.lane := by
  funext i
  rfl

structure Refines (u v : Fabric) : Prop where
  noMerge : ∀ i j, u.lane i = u.lane j → v.lane i = v.lane j
  cost : u.cost ≤ v.cost
  hit : u.hit ≤ v.hit
  miss : u.miss ≤ v.miss
  skip : u.hit ≤ v.miss

variable {u v : Fabric} {x y : Board} {a b : Nat}
theorem charge_grows (v : Fabric) (z : Access) (t : Nat) (x : Board) :
    Precedes x (charge v z t x) := by
  intro i
  unfold charge
  split
  · exact Nat.le_trans (Nat.le_max_left _ _) (Nat.le_add_right _ _)
  · exact Nat.le_refl _

theorem charge_le (h : Refines u v) (z : Access) (t : a ≤ b) (e : Precedes x y) :
    Precedes (charge u z a x) (charge v z b y) := by
  intro i
  by_cases g : u.lane i = u.lane (address z)
  · simp only [charge,g,h.noMerge _ _ g,ite_true]
    exact Nat.add_le_add (max_mono (e i) (Nat.mul_le_mul_right _ t)) h.cost
  · simpa [charge,g] using Nat.le_trans (e i) (charge_grows v z b y i)

theorem compare (h : Refines u v) : Comparison (machine u) (machine v) := by
  constructor
  · exact charge_grows u
  · intro k a b x y t e
    exact max_mono (ceil_mono _ (e k)) (Nat.add_le_add_right t _)
  · intro z a b x y t e
    exact charge_le h z t e
  · intro z a b x y t e
    apply max_mono (ceil_mono board (e (address z)))
    cases z with
    | read k => exact Nat.add_le_add t h.miss
    | write k => exact t
  · intro k a b t
    exact Nat.add_le_add t h.hit
  · intro k a b t y
    exact Nat.le_trans (Nat.add_le_add t h.skip) (Nat.le_max_right _ _)

/-- No assumption about a router beyond stable sector identity. -/
def pooled (v : Fabric) : Fabric := {v with lane := fun _ => 0}
def separated (v : Fabric) : Fabric := {v with lane := id}

theorem envelope (v : Fabric) (floor : v.hit ≤ v.miss)
    (c : Nat) (w : List (List Grant)) :
    time (machine (separated v)) asap c initial w ≤ time (machine v) asap c initial w ∧
    time (machine v) asap c initial w ≤ time (machine (pooled v)) asap c initial w := by
  have lo : Refines (separated v) v :=
    ⟨fun _ _ h => congrArg v.lane h,Nat.le_refl _,Nat.le_refl _,Nat.le_refl _,floor⟩
  have hi : Refines v (pooled v) :=
    ⟨fun _ _ _ => rfl,Nat.le_refl _,Nat.le_refl _,Nat.le_refl _,floor⟩
  exact ⟨free_idle (compare lo) asap (Nat.le_refl _) w,
         free_idle (compare hi) asap (Nat.le_refl _) w⟩

def xorLane (s : Nat) :=
  (s ^^^ (s >>> 8) ^^^ (s >>> 16) ^^^ (s >>> 24) ^^^ (s >>> 32)) % 240

def transport (stripe lag : Bool) : Fabric :=
  ⟨if stripe then xorLane else fun _ => 0,
   board.cost * (if stripe then 240 else 1),
   if lag then 294 else 0,if lag then 434 else 0⟩

theorem machine_constants :
    board.den = 14985 * 512000 ∧ board.cost = 127 * 512000 ∧
    (transport true true).cost = 30480 * 512000 ∧
    (transport false true).hit = 294 ∧ (transport true true).miss = 434 ∧
    132644864 / 128 = 1036288 := by decide +kernel

theorem same (stripe lag : Bool) :
    Comparison (machine (transport stripe lag)) (machine (transport stripe lag)) := by
  apply compare
  refine ⟨fun _ _ h => h,Nat.le_refl _,Nat.le_refl _,Nat.le_refl _,?_⟩
  cases lag <;> cases stripe <;> decide

theorem floors (stripe : Bool) :
    Comparison (machine (transport stripe false)) (machine (transport stripe true)) := by
  apply compare
  refine ⟨fun _ _ h => h,Nat.le_refl _,?_,?_,?_⟩ <;> cases stripe <;> decide

theorem floor_delay (stripe : Bool) (c : Nat) (w : List (List Grant)) :
    time (machine (transport stripe false)) asap c initial w ≤
    time (machine (transport stripe true)) asap c initial w :=
  free_idle (floors stripe) asap (Nat.le_refl _) w

theorem four (stripe lag : Bool) (c : Nat) (room : c ≤ 1036288)
    (policy : Grant → Nat) (w : List (List Grant)) :
    let p := machine (transport stripe lag)
    time p asap 1036288 initial w ≤ time p policy c initial w :=
  free_idle (same stripe lag) policy room w

#print axioms compressed
#print axioms envelope
#print axioms machine_constants
#print axioms floor_delay
#print axioms four
end ServiceOrder

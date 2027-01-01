import ServiceVary
/-!
A worst-case upper replay of one proposed order may beat the best-case
lower replay of another. The read floors may vary independently by
occurrence, with no assumption of a stationary distribution or even that
the two runs choose matching delays.
-/
namespace ServiceOrder.Vary
open OrderTransfer ReadRank

def withFloors (route : Bool) (h m : Nat) : Fabric :=
  {transport route false with hit := h,miss := m}

theorem ordered {h m H M : Nat} (s : Bool) (e : h ≤ H) (g : m ≤ M) :
    Ordered (machine (withFloors s h m)) (machine (withFloors s H M)) := by
  constructor
  · intro z a b x y t r
    exact (same s false).reserve z t r
  · intro z a b x y t r
    apply max_mono (ceil_mono board (r (address z)))
    cases z with
    | write k => exact t
    | read k => exact Nat.add_le_add t g
  · intro k a b t
    exact Nat.add_le_add t e

def InBand (s : Bool) (P : Program) : Prop :=
  ∀ i j k, ∃ h m : Nat, h ≤ 294 ∧ m ≤ 434 ∧ P i j k = machine (withFloors s h m)

def lower (s : Bool) := machine (transport s false)
def upper (s : Bool) := machine (transport s true)

theorem lo {s : Bool} {P : Program} (ok : InBand s P) (i j k : Nat) :
    Ordered (lower s) (P i j k) := by
  obtain ⟨h,m,_,_,r⟩ := ok i j k
  rw [r]
  exact ordered s (Nat.zero_le h) (Nat.zero_le m)

theorem hi {s : Bool} {P : Program} (ok : InBand s P) (i j k : Nat) :
    Ordered (P i j k) (upper s) := by
  obtain ⟨h,m,hb,mb,r⟩ := ok i j k
  rw [r]
  exact ordered s hb mb

theorem bounds {s : Bool} {P : Program} (ok : InBand s P) (c : Nat) (o : Oracle)
    (ws : List (List Grant)) (delay : Grant → Nat) :
    ServiceOrder.time (lower s) asap c o ws ≤ total P delay c o ws ∧
    total P asap c o ws ≤ ServiceOrder.time (upper s) asap c o ws := by
  rw [← total_eq,← total_eq]
  exact ⟨total_le (P:=fixed (lower s)) (lo ok) (fun _ => Nat.zero_le _) o c ws,
         total_le (Q:=fixed (upper s)) (hi ok) (fun _ => Nat.le_refl _) o c ws⟩

theorem robust {s₁ s₂ : Bool} {alt base : List (List Grant)} {c gap : Nat}
    (margin : ServiceOrder.time (upper s₁) asap c initial alt + gap ≤
              ServiceOrder.time (lower s₂) asap c initial base)
    {P Q : Program} (a : InBand s₁ P) (b : InBand s₂ Q) (delay : Grant → Nat) :
    total P asap c initial alt + gap ≤ total Q delay c initial base := by
  have l := (bounds a c initial alt asap).2
  have r := (bounds b c initial base delay).1
  exact Nat.le_trans (Nat.le_trans (Nat.add_le_add_right l gap) margin) r

/-- The endpoints themselves are admissible. This makes the worst-case
    certificate necessary as well as sufficient if the two schedules'
    floors may be picked independently. -/
theorem allows_lower (s : Bool) : InBand s (fixed (lower s)) :=
  fun _ _ _ => ⟨0,0,Nat.zero_le _,Nat.zero_le _,rfl⟩

theorem allows_upper (s : Bool) : InBand s (fixed (upper s)) :=
  fun _ _ _ => ⟨294,434,Nat.le_refl _,Nat.le_refl _,rfl⟩

theorem exact_margin {s₁ s₂ : Bool} (alt base : List (List Grant)) (c gap : Nat) :
    (∀ P Q, InBand s₁ P → InBand s₂ Q → ∀ delay,
       total P asap c initial alt + gap ≤ total Q delay c initial base) ↔
    ServiceOrder.time (upper s₁) asap c initial alt + gap ≤
    ServiceOrder.time (lower s₂) asap c initial base := by
  constructor
  · intro all
    simpa only [total_eq] using
      all _ _ (allows_upper s₁) (allows_lower s₂) asap
  · intro g P Q a b delay
    exact robust g a b delay

#print axioms bounds
#print axioms robust
#print axioms exact_margin
end ServiceOrder.Vary

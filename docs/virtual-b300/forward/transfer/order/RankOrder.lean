import MedianPhase

/-! Order test with no specified mapping of model ticks to hardware
counter periods. Each board and grid size can have its own monotone
function and time denominator. No time is pooled across these groups. -/
namespace RankStudy
open Stamp
set_option maxHeartbeats 1800000
set_option maxRecDepth 14000

variable {α : Type}

def Respects (l : List α) (group code score : α → Nat) :=
  ∀ a ∈ l, ∀ b ∈ l, group a = group b → code b+2 ≤ code a → score b < score a

def Explains (l : List α) (group : α → Nat) (series : α → List Nat) (score : α → Nat) :=
  ∃ (d : Nat → Nat) (f : Nat → Nat → Nat), (∀ i, 0 < d i) ∧
    (∀ i x y, x ≤ y → f i x ≤ f i y) ∧
    ∀ a ∈ l, RealMedian (d (group a)) (series a) (f (group a) (score a))

theorem phaseOrder {d x y a b : Nat} (hd : 0 < d)
    (k : recorded d x a) (m : recorded d y b) (gap : b+2 ≤ a) : y < x := by
  have s := ((possible hd _ _).mp k).1
  have t := ((possible hd _ _).mp m).2
  have p := Nat.mul_le_mul_right d gap
  rw [Nat.add_mul] at p t
  omega

def edge (g k t : α → Nat) (i x : Nat) (a : α) :=
  if g a = i ∧ t a ≤ x then 2*k a - 1 else 0

def envelope (g k t : α → Nat) (i x : Nat) : List α → Nat
  | [] => 0
  | a::l => max (edge g k t i x a) (envelope g k t i x l)

theorem monoEnvelope (l : List α) (g k t : α → Nat) (i x y : Nat) (h : x ≤ y) :
    envelope g k t i x l ≤ envelope g k t i y l := by
  induction l with
  | nil => exact Nat.le_refl _
  | cons a l ih =>
    have u : edge g k t i x a ≤ edge g k t i y a := by
      unfold edge
      split
      · rename_i hx
        rw [ite_eq_left (And.intro hx.1 (Nat.le_trans hx.2 h))]
        exact Nat.le_refl _
      · exact Nat.zero_le _
    rw [envelope,envelope]
    omega

theorem included {l : List α} {a : α} (ha : a ∈ l) (g k t : α → Nat) :
    2*k a - 1 ≤ envelope g k t (g a) (t a) l := by
  induction l with
  | nil => contradiction
  | cons b l ih =>
    rw [envelope]
    rcases List.mem_cons.mp ha with e|h
    · subst b
      simp [edge];omega
    · have := ih h
      omega

theorem bounded {g k t : α → Nat} {l : List α} (i x v : Nat)
    (h : ∀ b ∈ l, g b = i → t b ≤ x → k b ≤ v+1) :
    envelope g k t i x l ≤ 2*v+1 := by
  induction l with
  | nil => exact Nat.zero_le _
  | cons b l ih =>
    have hl := ih (fun c hc => h c (List.mem_cons_of_mem _ hc))
    have hb : edge g k t i x b ≤ 2*v+1 := by
      unfold edge
      split
      · rename_i w
        have := h b (by simp) w.1 w.2
        omega
      · exact Nat.zero_le _
    rw [envelope]
    omega

theorem equivalence {l : List α} {g k t : α → Nat} {ys : α → List Nat}
    (m : ∀ a ∈ l, Middle (ys a) id (k a)) :
    Explains l g ys t ↔ Respects l g k t := by
  constructor
  · rintro ⟨d,f,pos,mono,obs⟩ a ha b hb group gap
    have u := (attainable (pos _) (m a ha)).mp (obs a ha)
    have v := (attainable (pos _) (m b hb)).mp (obs b hb)
    rw [group] at u
    have z := phaseOrder (pos _) u v gap
    exact Nat.lt_of_not_ge (fun le => (Nat.not_le.mpr z) (mono _ _ _ le))
  · intro w
    refine ⟨fun _ => 2,fun i x => envelope g k t i x l,fun _ => (by decide : 0 < 2),
      monoEnvelope l g k t,?_⟩
    intro a ha
    have lower := included ha g k t
    have upper : envelope g k t (g a) (t a) l ≤ 2*k a+1 := by
      apply bounded
      intro b hb eq le
      by_cases h : k a+2 ≤ k b
      · have := w b hb a ha eq h
        omega
      · omega
    apply (attainable (by decide : 0<2) (m a ha)).mpr
    rw [possible (by decide : 0<2)]
    dsimp only
    omega

theorem shift {l : List α} {g k t : α → Nat} (p : Nat → Nat) :
    Respects l g k (fun i => t i + p (g i)) ↔ Respects l g k t := by
  unfold Respects
  constructor <;> intro w a ha b hb h q <;>
    have z := w a ha b hb h q <;> simp only [h] at z ⊢ <;> omega

#print axioms equivalence
#print axioms shift
end RankStudy

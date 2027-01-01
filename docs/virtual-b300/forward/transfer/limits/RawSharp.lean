import RawFloor
namespace RankStudy.Units
set_option maxHeartbeats 100000000
set_option maxRecDepth 46000

/-- An existence example. The three delays never enter a forecast. -/
def joint : Delays := ⟨25,30,29⟩
def localOffset := costs 516111 517996 514008 513755 481853 485484 506115 503984
def commonOffset (i : Nat) := if i = 0 then 516111 else 494978

def upper (g : Sample → Nat) (f : Nat → Nat) (ea eb : Nat) :=
  panel.all (fun a => decide (
    ns a*508 ≤ estimate joint a*250+f (g a)+cap ea eb a ∧
    estimate joint a*250+f (g a) ≤ ns a*508+cap ea eb a))

theorem perGrid : upper group localOffset 18639 18012 = true := by decide +kernel
theorem perCard : upper board commonOffset 18639 27018 = true := by decide +kernel

theorem canScale {g : Sample → Nat} {f : Nat → Nat} {a b : Nat}
    (h : upper g f a b = true) {m ea eb : Nat} (i : a*m ≤ ea) (j : b*m ≤ eb) :
    Raw joint g m ea eb := by
  refine ⟨fun z => f z*m,fun _ => 0,?_⟩
  intro x hx
  have u := List.all_eq_true.mp h x hx
  rw [decide_eq_true_eq] at u
  have v := Nat.mul_le_mul_right m u.1
  have t := Nat.mul_le_mul_right m u.2
  have c : cap a b x*m ≤ cap ea eb x := by
    unfold cap
    split <;> assumption
  simp only [Nat.add_mul] at v t
  dsimp only
  omega

theorem sharpGrid {m ea eb : Nat} :
    RawSome group m ea eb ↔ 18639*m ≤ ea ∧ 18012*m ≤ eb := by
  constructor
  · rintro ⟨_,_,u⟩
    exact ⟨floorA u rfl,floorB u rfl⟩
  · rintro ⟨i,j⟩
    exact ⟨joint,by unfold Positive;decide,canScale perGrid i j⟩

theorem sharpCard {m ea eb : Nat} :
    RawSome board m ea eb ↔ 18639*m ≤ ea ∧ 27018*m ≤ eb := by
  constructor
  · rintro ⟨_,_,u⟩
    exact ⟨floorA u rfl,floorAcross u rfl⟩
  · rintro ⟨i,j⟩
    exact ⟨joint,by unfold Positive;decide,canScale perCard i j⟩

/-- A fully path-independent correction cannot reach a 32 ns
maximum absolute error on the entire raw panel at the nominal clock.
In this corollary even zero instruction delays are allowed. -/
theorem cannot32 (d : Delays) (m : Nat) (p : 0 < m) :
    ¬ Raw d group m (32*508*m) (32*508*m) := by
  intro h
  have := floorA h rfl
  omega

#print axioms sharpGrid
#print axioms sharpCard
#print axioms cannot32
end RankStudy.Units

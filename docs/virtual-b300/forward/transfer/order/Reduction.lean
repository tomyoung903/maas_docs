import Sufficient

/-! A box is resolved if one of the eight requirements fails throughout
or all five additional inequalities hold throughout. Monotonicity of
each compiled time is sufficient to use opposite corners. -/
namespace RankStudy
set_option maxHeartbeats 2400000
set_option maxRecDepth 18000

def impossible (a b : Delays) (r : Rule) := decide (T b r.i < T a r.j + r.gap)
def guaranteed (a b : Delays) (r : Rule) := decide (T b r.j + r.gap ≤ T a r.i)

def box (a b : Delays) := basis.any (impossible a b) || extra.all (guaranteed a b)

theorem fromBox {a b d : Delays} (h : box a b = true)
    (l : Under a d) (u : Under d b) (z : All d basis) : All d extra := by
  rcases Bool.or_eq_true_iff.mp h with h|h
  · obtain ⟨r,v,t⟩ := List.any_eq_true.mp h
    have p := of_decide_eq_true t
    have f := increases l r.j
    have g := increases u r.i
    have m := z r v
    unfold Holds at m
    omega
  · intro r hr
    have p := of_decide_eq_true (List.all_eq_true.mp h r hr)
    have f := increases l r.i
    have g := increases u r.j
    unfold Holds
    omega

def halves (a b : Delays) : Delays × Delays :=
  let x := b.e-a.e
  let y := b.r-a.r
  let z := b.s-a.s
  if y ≤ x ∧ z ≤ x then
    let k := (a.e+b.e)/2
    ({b with e := k},{a with e := k+1})
  else if z ≤ y then
    let k := (a.r+b.r)/2
    ({b with r := k},{a with r := k+1})
  else
    let k := (a.s+b.s)/2
    ({b with s := k},{a with s := k+1})

theorem splitCovers {a b d : Delays} (l : Under a d) (u : Under d b) :
    Under d (halves a b).1 ∨ Under (halves a b).2 d := by
  unfold Under at *
  unfold halves
  dsimp only
  repeat' split
  all_goals simp only
  all_goals omega

def checkCover : Nat → Delays → Delays → Bool
  | 0,a,b => box a b
  | k+1,a,b =>
    box a b || (checkCover k a (halves a b).1 && checkCover k (halves a b).2 b)

theorem cover {a b d : Delays} {n : Nat} (ok : checkCover n a b = true)
    (l : Under a d) (u : Under d b) (z : All d basis) : All d extra := by
  induction n generalizing a b with
  | zero => exact fromBox ok l u z
  | succ n ih =>
    rw [checkCover] at ok
    rcases Bool.or_eq_true_iff.mp ok with h|h
    · exact fromBox h l u z
    · obtain ⟨r,s⟩ := Bool.and_eq_true_iff.mp h
      rcases splitCovers l u with v|v
      · exact ih r l v
      · exact ih s v u

set_option maxHeartbeats 90000000 in
theorem boxes : checkCover 10 zero ceiling = true := by decide +kernel

theorem rules {d : Delays} (z : All d basis) : All d reduced := by
  have a := cover boxes (d := d) ⟨Nat.zero_le _,Nat.zero_le _,Nat.zero_le _⟩ (limited z) z
  intro r hr
  rcases List.mem_append.mp hr with hr|hr
  · exact z r hr
  · exact a r hr

theorem fromEight (d : Delays) : Ordered eight d ↔ Pass panel d :=
  ⟨fun h => allOrders (rules (necessary h)),
   fun h => more extracted ((passIff _ _).mp h)⟩

theorem fromThirteen (d : Delays) : Pass thirteen d ↔ Pass panel d :=
  ⟨fun h => (fromEight d).mp (more witnesses ((passIff _ _).mp h)),
   fun h => (passIff _ _).mpr (more (moreSamples smallSet) ((passIff _ _).mp h))⟩

theorem transformed (d : Delays) : Pass panel d ↔ All d basis :=
  ⟨fun h => necessary ((fromEight d).mpr h),fun h => allOrders (rules h)⟩

theorem exactReduction (d : Delays) (p : Nat → Nat) :
    Explains panel group history (fun a => ticks d a.body a.n + p (group a)) ↔
      Ordered eight d :=
  (explainPanel d p).trans (fromEight d).symm

#print axioms boxes
#print axioms exactReduction
#print axioms fromThirteen
end RankStudy

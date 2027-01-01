import WarmLimit

/-! The scratch count p is the number of distinct promoted scratch tags.
T counts the promoted tags of the priming pass. C is arbitrary.
The cost decoder only gets the number left. For a fixed C and T this
also determines which suffix of a known last-use order is retained.
Possible fits use integer observed times and rational predictions.
Here Entry.need means p, not T+p. -/
namespace Retained
open SectorLife.WarmClock
def key (T C p : Nat) := min T (C-p)

theorem same {T C a b : Nat} (lt : a < b) (nz : 0 < T) :
    key T C a = key T C b ↔ C ≤ a ∨ T+b ≤ C := by
  unfold key;omega

theorem either {T C a b r s : Nat} (space : T+b ≤ r) (a1 : a ≤ b) (a2 : r ≤ s) :
    key T C a = key T C b ∨ key T C r = key T C s := by
  unfold key; omega

structure Case where
  tags : Nat
  arms : Group
  deriving DecidableEq

def fits (w : Case) (c e d : Nat) :=
  ∃ (f : Nat → Nat) (s : Nat), 0 < s ∧
  ∀ r ∈ w.arms, ∃ y, r.lo ≤ y ∧ y ≤ r.hi ∧
    near e d s (f (key w.tags c r.need)) ⟨y,y⟩

def accepts (table : List Case) (c e d : Nat) :=
  ∀ w ∈ table, fits w c e d

theorem must {w : Case} {c e d : Nat} (ok : fits w c e d)
    {a b : Entry} (left : a ∈ w.arms) (right : b ∈ w.arms)
    (eq : key w.tags c a.need = key w.tags c b.need) :
    (d-e)*a.lo ≤ (d+e)*b.hi := by
  obtain ⟨f,s,pos,prices⟩ := ok
  obtain ⟨x,h,_,l,_⟩ := prices a left
  obtain ⟨y,_,k,_,r⟩ := prices b right
  rw [eq] at l
  have p : (d-e)*x ≤ (d+e)*y :=
    Nat.le_of_mul_le_mul_left (Nat.le_trans l r) pos
  exact Nat.le_trans (Nat.mul_le_mul_left _ h)
    (Nat.le_trans p (Nat.mul_le_mul_left _ k))

/-- To reject every capacity it suffices to give two pairs. The
smaller pair is forced warm when the larger pair is no longer cold. -/
theorem obstruction {w : Case} {c e d : Nat} (ok : fits w c e d)
    {a b r s : Entry} (aa : a ∈ w.arms) (bb : b ∈ w.arms)
    (rr : r ∈ w.arms) (ss : s ∈ w.arms)
    (fill : w.tags + b.need ≤ r.need) (x : a.need ≤ b.need) (y : r.need ≤ s.need) :
    (d-e)*b.lo ≤ (d+e)*a.hi ∨ (d-e)*s.lo ≤ (d+e)*r.hi := by
  rcases either (C:=c) fill x y with h|h
  · exact .inl (must ok bb aa h.symm)
  · exact .inr (must ok ss rr h.symm)

def label (l h T p : Nat) := if l ≤ p then 0 else if p+T ≤ h then 1 else p+2

def recover (l h T c k : Nat) :=
  if k = 0 then 0 else if k = T then 1 else label l h T (c-k)

theorem recoverKey {l h T c : Nat} (lo : l ≤ c) (hi : c ≤ h)
    (narrow : h < l+T) (p : Nat) :
    recover l h T c (key T c p) = label l h T p := by
  unfold recover key label
  split
  · rw [ite_eq_left (by omega : l ≤ p)]
  · split
    · rw [ite_eq_right (by omega : ¬l ≤ p),ite_eq_left (by omega : p+T ≤ h)]
    · rw [show c - min T (c-p) = p by omega]

abbrev Book := List (Nat × Nat)
def lookup (i : Nat) : Book → Nat
  | [] => 0
  | (j,v)::xs => if i=j then v else lookup i xs

def good (l h p q : Nat) (w : Case) (v : Book) : Bool :=
  decide (h < l+w.tags) && w.arms.all fun r =>
    let k := lookup (label l h w.tags r.need) v
    let y := min k r.hi
    decide (r.lo ≤ y ∧ y ≤ r.hi ∧ (q-p)*y ≤ (q-p)*k ∧ (q-p)*k ≤ (q+p)*y)

theorem give {l h p q c e d : Nat} {w : Case} {v : Book}
    (checked : good l h p q w v = true) (lo : l ≤ c) (hi : c ≤ h)
    (pos : 0 < q) (budget : p*d ≤ e*q) : fits w c e d := by
  simp only [good,Bool.and_eq_true,List.all_eq_true,decide_eq_true_eq] at checked
  let f := fun k => (q-p)*lookup (recover l h w.tags c k) v
  refine ⟨f,q,pos,fun r hr => ?_⟩
  obtain ⟨l1,h1,small,big⟩ := checked.2 r hr
  refine ⟨_,l1,h1,?_⟩
  unfold f
  rw [recoverKey lo hi checked.1]
  exact weaken budget small big

def check (l h p q : Nat) : List Case → List Book → Bool
  | [],[] => true
  | w::ws,v::vs => good l h p q w v && check l h p q ws vs
  | _,_ => false

theorem attain {l h p q c e d : Nat} {ws : List Case} {vs : List Book}
    (checked : check l h p q ws vs = true) (lo : l ≤ c) (hi : c ≤ h)
    (pos : 0 < q) (budget : p*d ≤ e*q) : accepts ws c e d := by
  induction ws generalizing vs with
  | nil => simp [accepts]
  | cons w xs ih =>
    cases vs with
    | nil => contradiction
    | cons v ys =>
      simp only [check,Bool.and_eq_true] at checked
      intro t ht
      rcases List.mem_cons.mp ht with h1|h2
      · subst t; exact give checked.1 lo hi pos budget
      · exact ih checked.2 t h2

#print axioms same
#print axioms obstruction
#print axioms attain
end Retained

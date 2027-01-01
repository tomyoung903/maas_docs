import EqualTimes
/-! One target can have many intervention histories. When the working
set fits in C tags, one nominal value must serve all such histories.
Each observation may range from the smallest recorded time to the largest
in integer ns. Predicted values are arbitrary nonnegative rationals.
Histories that overflow C have no constraints here. This is the exact
cost of the equality restriction alone. -/
namespace SectorLife.WarmClock
structure Entry where
  need : Nat
  lo : Nat
  hi : Nat
  deriving DecidableEq
abbrev Group := List Entry
abbrev Panel := List Group

def possible (data : Panel) (c e d : Nat) :=
  ∀ g ∈ data, ∃ v s : Nat, 0 < s ∧ ∀ r ∈ g, r.need ≤ c →
    ∃ y, r.lo ≤ y ∧ y ≤ r.hi ∧ near e d s v ⟨y,y⟩

theorem weaken {p q e d y v : Nat}
    (more : p*d ≤ e*q)
    (lower : (q-p)*y ≤ v) (upper : v ≤ (q+p)*y) :
    near e d q v ⟨y,y⟩ := by
  have a : q*(d-e) ≤ d*(q-p) := by
    rw [Nat.mul_sub,Nat.mul_sub,Nat.mul_comm q d,Nat.mul_comm q e,Nat.mul_comm d p]
    omega
  have b : d*(q+p) ≤ q*(d+e) := by
    rw [Nat.mul_add,Nat.mul_add,Nat.mul_comm q d,Nat.mul_comm q e,Nat.mul_comm d p]
    omega
  constructor
  · change q*((d-e)*y) ≤ d*v
    rw [← Nat.mul_assoc]
    exact Nat.le_trans (Nat.mul_le_mul_right _ a)
      (by rw [Nat.mul_assoc];exact Nat.mul_le_mul_left _ lower)
  · change d*v ≤ q*((d+e)*y)
    rw [← Nat.mul_assoc]
    exact Nat.le_trans (Nat.mul_le_mul_left d upper)
      (by rw [← Nat.mul_assoc];exact Nat.mul_le_mul_right _ b)

def permits (g : Group) (c p q x : Nat) :=
  g.all fun r =>
    let y := min x r.hi
    decide (r.need ≤ c → r.lo ≤ y ∧ y ≤ r.hi ∧ (q-p)*y ≤ (q-p)*x ∧ (q-p)*x ≤ (q+p)*y)

def passes (c p q : Nat) : Panel → List Nat → Bool
  | [],[] => true
  | g::gs,x::xs => permits g c p q x && passes c p q gs xs
  | _,_ => false

theorem sufficient {data : Panel} {w : List Nat} {c C p q e d : Nat}
    (ok : passes C p q data w = true) (size : c ≤ C)
    (pos : 0 < q) (more : p*d ≤ e*q) :
    possible data c e d := by
  induction data generalizing w with
  | nil => simp [possible]
  | cons g gs ih =>
    cases w with
    | nil => contradiction
    | cons x xs =>
      simp only [passes,Bool.and_eq_true] at ok
      intro h mem
      rcases List.mem_cons.mp mem with eq|tail
      · subst h
        refine ⟨(q-p)*x,q,pos,fun r hr need => ?_⟩
        have a := ok.1
        simp only [permits,List.all_eq_true,decide_eq_true_eq] at a
        obtain ⟨a,b,f,k⟩ := a r hr (Nat.le_trans need size)
        exact ⟨_,a,b,weaken more f k⟩
      · exact ih ok.2 _ tail

theorem necessary {data : Panel} {g : Group} {slow fast : Entry} {c e d : Nat}
    (feasible : possible data c e d)
    (group : g ∈ data) (left : slow ∈ g) (right : fast ∈ g)
    (a : slow.need ≤ c) (b : fast.need ≤ c) :
    (d-e)*slow.lo ≤ (d+e)*fast.hi := by
  obtain ⟨v,s,pos,all⟩ := feasible _ group
  obtain ⟨y,l,_,yl,_⟩ := all _ left a
  obtain ⟨x,_,u,_,xu⟩ := all _ right b
  have bound : (d-e)*y ≤ (d+e)*x := by
    exact Nat.le_of_mul_le_mul_left (Nat.le_trans yl xu) pos
  exact Nat.le_trans (Nat.mul_le_mul_left _ l)
    (Nat.le_trans bound (Nat.mul_le_mul_left _ u))

def limited (groups : Panel) (C : Nat) :=
  groups.all fun g => g.all fun r => decide (r.need ≤ C)

theorem above {data : Panel} {C e d : Nat}
    (limit : limited data C = true) (ok : possible data C e d)
    (c : Nat) : possible data c e d := by
  simp only [limited,List.all_eq_true,decide_eq_true_eq] at limit
  intro g hg
  obtain ⟨v,s,hs,f⟩ := ok _ hg
  exact ⟨v,s,hs,fun r hr _ => f r hr (limit _ hg _ hr)⟩

#print axioms sufficient
#print axioms necessary
end SectorLife.WarmClock

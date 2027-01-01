import UniqueCodes
namespace Stamp
set_option maxHeartbeats 2000000

structure Price where
  first : Nat
  middle : Nat
  last : Nat
  period : Ratio
  error : Nat
  a : Nat
  b : Nat
  deriving Repr

def accepts (xs : List Point) (t : Ratio) :=
  ∃ r e, valid r ∧ 17*r.bot ≤ r.top ∧ e*t.bot ≤ r.bot*t.top ∧ observed xs r e

def Price.radius (p : Price) := Ratio.mk p.error p.period.bot

def Price.aligned (p : Price) (xs : List Point) :=
  let r := p.period
  (origin :: xs).all (fun x => decide
    (r.bot*x.time+p.a ≤ r.top*x.code+p.b+p.error ∧
     r.top*x.code+p.b ≤ r.bot*x.time+p.a+p.error))

def Price.high (p : Price) (xs : List Point) :=
  decide (0 < p.period.top ∧ 0 < p.period.bot ∧ 17*p.period.bot ≤ p.period.top ∧
          p.error ≤ p.period.bot) && p.aligned xs

def diff (u v : Nat) := u-v+(v-u)

def Price.low (p : Price) (xs : List Point) :=
  let x := readAt xs p.first
  let y := readAt xs p.middle
  let z := readAt xs p.last
  let a := y.time-x.time
  let b := z.time-y.time
  let i := y.code-x.code
  let j := z.code-y.code
  decide (p.period.bot = 2*(i+j) ∧ p.error = diff (a*j) (b*i))

def costOK (xs : List Point) (p : Price) :=
  order origin xs && p.high xs && p.low xs

theorem priceHigh {xs : List Point} {p : Price} (g : p.high xs = true)
    {t : Ratio} (v : below p.radius t) : accepts xs t := by
  simp only [Price.high,Price.aligned,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at g
  obtain ⟨⟨x,y,z,_⟩,k⟩ := g
  exact ⟨p.period,p.error,⟨x,y⟩,z,v,p.a,p.b,fun i u => ⟨i.code,k _ u⟩⟩

theorem spanCost {r : Ratio} {x y : Point} {a b e k : Nat}
    (u : aligns r a b e x.time (k+x.code)) (v : aligns r a b e y.time (k+y.code)) :
    near (r.bot*(y.time-x.time)) (r.top*(y.code-x.code)) (2*e) := by
  simp only [aligns,near,Nat.mul_sub,Nat.mul_add] at u v ⊢
  omega

theorem unequalGaps {a b i j e : Nat} {r : Ratio}
    (u : near (r.bot*a) (r.top*i) (2*e))
    (v : near (r.bot*b) (r.top*j) (2*e)) :
    diff (a*j) (b*i)*r.bot ≤ 2*(i+j)*e := by
  have p := Nat.mul_le_mul_right j u.1
  have q := Nat.mul_le_mul_right j u.2
  have t := Nat.mul_le_mul_right i v.1
  have z := Nat.mul_le_mul_right i v.2
  simp only [diff,Nat.add_mul,Nat.mul_add,Nat.mul_sub,Nat.mul_comm,Nat.mul_left_comm] at p q t z ⊢
  omega

theorem differenceLower {xs : List Point} {p : Price} {r : Ratio} {a b k e : Nat}
    (g : p.low xs = true)
    (u : ∀ x ∈ origin :: xs, aligns r a b e x.time (k+x.code)) :
    p.error*r.bot ≤ p.period.bot*e := by
  have l := u _ (contains xs p.first)
  have m := u _ (contains xs p.middle)
  have h := u _ (contains xs p.last)
  simp only [Price.low,decide_eq_true_eq] at g
  rw [g.1,g.2]
  exact unequalGaps (spanCost l m) (spanCost m h)

theorem exactPrice {w : Windows} {p : Price}
    (d : verified w = true) (h : near32 w = true)
    (g : costOK w.main.points p = true) (t : Ratio) :
    accepts w.main.points t ↔ below p.radius t := by
  simp only [costOK,Bool.and_eq_true] at g
  refine ⟨?_,priceHigh g.1.2⟩
  rintro ⟨r,e,v,y,f,a,b,u⟩
  have z : p.error*r.bot ≤ p.period.bot*e := by
    by_cases k : e ≤ r.bot
    · obtain ⟨c,m⟩ := sameLabels d h g.1.1 v y k u
      exact differenceLower g.2 m
    · have a0 := g.1.2
      simp only [Price.high,Bool.and_eq_true,decide_eq_true_eq] at a0
      exact Nat.mul_le_mul a0.1.2.2.2 (by omega)
  exact compareChain (y:=⟨e,r.bot⟩) v.2 z f

#print axioms exactPrice
end Stamp

import Series
namespace Stamp
set_option maxRecDepth 28000
set_option maxHeartbeats 1600000

def aligns (r : Ratio) (a b e t k : Nat) :=
  near (r.bot*t+a) (r.top*k+b) e

def observed (xs : List Point) (r : Ratio) (e : Nat) :=
  ∃ a b, ∀ x ∈ origin :: xs, ∃ k, aligns r a b e x.time k

theorem fit {r : Ratio} {xs : List Point} {e : Nat}
    (v : valid r) (m : e ≤ r.bot) (h : observed xs r e) : compatible xs r := by
  obtain ⟨a,b,u⟩ := h
  refine ⟨v,1,a,b,by decide,?_⟩
  intro x i
  obtain ⟨k,w⟩ := u x i
  refine ⟨k,?_⟩
  simp only [aligns,entry,scale,Nat.one_mul,near] at w ⊢
  omega

def almost (r : Ratio) := 31997*r.bot ≤ r.top*1000 ∧ r.top*1000 ≤ 32004*r.bot

theorem roundGap {r : Ratio} {d c : Nat}
    (v : valid r) (b : almost r) (small : d ≤ 80000)
    (x : r.top*c ≤ r.bot*d + r.bot*2)
    (y : r.bot*d ≤ r.top*c + r.bot*2) : c = (d+16)/32 := by
  have first : 31997*c ≤ 1000*(d+2) := by
    have i := Nat.mul_le_mul_right c b.1
    have j := Nat.mul_le_mul_right 1000 x
    rw [←Nat.mul_add] at j
    apply (Nat.mul_le_mul_left_iff v.2).mp
    simp only [Nat.mul_assoc,Nat.mul_comm,Nat.mul_left_comm] at i j ⊢
    exact Nat.le_trans i j
  have second : 1000*d ≤ 32004*c+2000 := by
    have i := Nat.mul_le_mul_right c b.2
    have j := Nat.mul_le_mul_right 1000 y
    apply (Nat.mul_le_mul_left_iff v.2).mp
    rw [Nat.add_mul] at j
    rw [Nat.mul_add]
    rw [show 2000 = (2:Nat)*1000 by decide]
    simp only [Nat.mul_assoc,Nat.mul_comm,Nat.mul_left_comm] at i j ⊢
    exact Nat.le_trans j (Nat.add_le_add_right i _)
  omega

def next (x y : Point) :=
  x.time ≤ y.time ∧ y.time-x.time ≤ 80000 ∧
  y.code = x.code + (y.time-x.time+16)/32

instance (x y : Point) : Decidable (next x y) := by unfold next;infer_instance

def order : Point → List Point → Bool
  | _,[] => true
  | x,y::xs => decide (next x y) && order y xs

theorem fixedNext {r : Ratio} {x y : Point} {i j a b e : Nat}
    (v : valid r) (h : almost r) (step : next x y) (m : e ≤ r.bot)
    (u : aligns r a b e x.time i) (w : aligns r a b e y.time j) :
    j = i+(y.time-x.time+16)/32 := by
  have t : i ≤ j := by
    have t := Nat.mul_le_mul_left r.bot step.1
    by_cases l : i ≤ j
    · exact l
    have larger := Nat.mul_le_mul_left r.top (by omega : j+1 ≤ i)
    rw [Nat.mul_add,Nat.mul_one] at larger
    have g := h.1
    have p := v.2
    simp only [aligns,near] at u w
    omega
  have f : j-i = (y.time-x.time+16)/32 := by
    apply roundGap v h step.2.1 <;> rw [Nat.mul_sub,Nat.mul_sub] <;>
      simp only [aligns,near] at u w <;> omega
  omega

theorem continueCodes {r : Ratio} {x : Point} {xs : List Point} {a b e c : Nat}
    (v : valid r) (h : almost r) (m : e ≤ r.bot) (p : order x xs = true)
    (u : aligns r a b e x.time (c+x.code))
    (w : ∀ y ∈ xs, ∃ j, aligns r a b e y.time j) :
    ∀ y ∈ xs, aligns r a b e y.time (c+y.code) := by
  induction xs generalizing x with
  | nil => simp
  | cons y ys ih =>
    simp only [order,Bool.and_eq_true,decide_eq_true_eq] at p
    obtain ⟨k,g⟩ := w y (List.mem_cons_self ..)
    have t := fixedNext v h p.1 m u g
    have kEq : k = c+y.code := by rw [t,p.1.2.2,Nat.add_assoc]
    rw [kEq] at g
    intro z hz
    rcases List.mem_cons.mp hz with eq|l
    · rw [eq]
      exact g
    · exact ih p.2 g (fun j s => w j (List.mem_cons_of_mem _ s)) _ l

/-- When the period is at least 17 ns, the only free label in a verified
trace is its origin. All differences are forced. -/
theorem sameLabels {w : Windows} {r : Ratio} {a b e : Nat}
    (d : verified w = true) (q : near32 w = true)
    (o : order origin w.main.points = true)
    (v : valid r) (l : 17*r.bot ≤ r.top) (m : e ≤ r.bot)
    (u : ∀ x ∈ origin :: w.main.points, ∃ i, aligns r a b e x.time i) :
    ∃ c, ∀ x ∈ origin :: w.main.points, aligns r a b e x.time (c+x.code) := by
  have p := fit v m (xs:=w.main.points) ⟨a,b,u⟩
  have z := nearNominal d q p l
  obtain ⟨c,h⟩ := u origin (List.mem_cons_self ..)
  refine ⟨c,?_⟩
  intro x hx
  rcases List.mem_cons.mp hx with eq|i
  · subst x;exact h
  · exact continueCodes (c:=c) v z m o h (fun j t => u j (List.mem_cons_of_mem _ t)) _ i

#print axioms sameLabels
end Stamp

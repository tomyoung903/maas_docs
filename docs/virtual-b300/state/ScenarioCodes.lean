import MaskCut
/-!
Count message states, with no assumption that the message is formed by
remembering a literal subset of the input bits. After receiving one
history symbol, the decoder learns which group of measurements to answer.
The decoder may use a different nonnegative rational value for each
symbol and group. These are bounds on representation, not predictions.
-/
namespace ScenarioCodes
open MaskCut (Band Meets)
abbrev Group := List Band
abbrev Table := List Group

def Realizable (ls : List Band) (code : Nat → Nat) (d e : Nat) : Prop :=
  ∃ (k : Nat) (f : Nat → Nat), 0 < k ∧
    ∀ x ∈ ls, Meets d e k (f (code x.key)) x

def Compatible (ls : List Band) (code : Nat → Nat) (d e : Nat) : Prop :=
  ∀ a ∈ ls, ∀ b ∈ ls, code a.key = code b.key →
    (d-e)*a.lo ≤ (d+e)*b.hi

theorem necessary {ls : List Band} {m : Nat → Nat} {d e : Nat}
    (h : Realizable ls m d e) : Compatible ls m d e := by
  obtain ⟨k,f,hk,fits⟩ := h
  intro x hx y hy same
  have lo := (fits x hx).1
  have hi := (fits y hy).2
  rw [same] at lo
  exact Nat.le_of_mul_le_mul_left (Nat.le_trans lo hi) hk

/-- The highest lower endpoint among all observations with this projection. -/
def choose (m : Nat → Nat) (d e q : Nat) : List Band → Nat
  | [] => 0
  | a :: t => max (if m a.key = q then (d-e)*a.lo else 0) (choose m d e q t)

theorem dominates (ls : List Band) (m : Nat → Nat) (d e : Nat)
    (a : Band) (ha : a ∈ ls) : (d-e)*a.lo ≤ choose m d e (m a.key) ls := by
  induction ls with
  | nil => contradiction
  | cons h t ih =>
    rw [choose]
    rcases List.mem_cons.mp ha with rfl | hin
    · simpa using (Nat.le_max_left ((d-e)*a.lo) (choose m d e (m a.key) t))
    · exact Nat.le_trans (ih hin) (Nat.le_max_right _ _)

theorem bounded (ls : List Band) (m : Nat → Nat) (d e q v : Nat)
    (bound : ∀ x ∈ ls, m x.key = q → (d-e)*x.lo ≤ v) :
    choose m d e q ls ≤ v := by
  induction ls with
  | nil => exact Nat.zero_le _
  | cons h t ih =>
    rw [choose]
    apply Nat.max_le.mpr
    constructor
    · split
      · exact bound h (List.mem_cons_self) ‹_›
      · exact Nat.zero_le _
    · exact ih (fun x hx => bound x (List.mem_cons_of_mem h hx))

theorem sufficient {ls : List Band} {m : Nat → Nat} {d e : Nat}
    (hd : 0 < d) (h : Compatible ls m d e) : Realizable ls m d e := by
  refine ⟨d, fun q => choose m d e q ls, hd, ?_⟩
  intro y hy
  exact ⟨Nat.mul_le_mul_left _ (dominates ls m d e y hy),
    Nat.mul_le_mul_left _ (bounded ls m d e _ _ (fun x hx => h x hx y hy))⟩

theorem exact_test {ls : List Band} {m : Nat → Nat} {d e : Nat} (hd : 0 < d) :
    Realizable ls m d e ↔ Compatible ls m d e :=
  ⟨necessary, sufficient hd⟩

theorem lower {ls : List Band} {m : Nat → Nat} {d e : Nat} {x y : Band}
    (h : Realizable ls m d e) (hx : x ∈ ls) (hy : y ∈ ls)
    (same : m x.key = m y.key) :
    d*(x.lo-y.hi) ≤ e*(x.lo+y.hi) := by
  have a := necessary h x hx y hy same
  rw [Nat.sub_mul,Nat.add_mul] at a
  rw [Nat.mul_sub,Nat.mul_add]
  omega


def Budget (data : Table) (n d e : Nat) : Prop :=
  ∃ f : Nat → Nat, (∀ i, f i < n) ∧ ∀ g ∈ data, Realizable g f d e

def Possible (data : Table) (vary : Bool) (n d e : Nat) : Prop :=
  if vary then ∀ g ∈ data, Budget [g] n d e else Budget data n d e

structure Edge where
  first : Nat
  second : Nat
  group : Nat
  lhs : Nat
  rhs : Nat
  deriving DecidableEq, Repr

structure Cut where
  symbols : Nat
  num : Nat
  den : Nat
  words : List Nat
  focus : Nat
  clique : List Nat
  edges : List Edge
  deriving Inhabited, DecidableEq, Repr

def Edge.works (w : Edge) (data : Table) (p q : Nat) : Bool :=
  match data[w.group]? with
  | none => false
  | some g =>
    match g[w.lhs]?, g[w.rhs]? with
    | some x, some y =>
      decide (x.key = w.first ∧ y.key = w.second ∧ 0 < x.lo + y.hi ∧
        p*(x.lo+y.hi) ≤ q*(x.lo-y.hi))
    | _, _ => false

def Has (edges : List Edge) (i j : Nat) : Bool :=
  edges.any (fun w => decide ((w.first = i ∧ w.second = j) ∨
                               (w.first = j ∧ w.second = i)))

def pairs (edges : List Edge) : List Nat → Bool
  | [] => true
  | i::xs => xs.all (Has edges i) && pairs edges xs

def refuses (c : Cut) (data : Table) : Bool :=
  decide (c.num = 0) ||
  (c.edges.all (fun w => w.works data c.num c.den) &&
    (c.edges.any (fun w => decide (w.first = w.second)) ||
      (decide (c.symbols < c.clique.length) && pairs c.edges c.clique)))

def encode (n word key : Nat) : Nat := ((word >>> (5*key)) % 32) % n

def accept (c : Cut) (word : Nat) (ls : Group) : Bool :=
  let f := encode c.symbols word
  ls.all fun x => ls.all fun y =>
    decide (f x.key ≠ f y.key ∨
      (c.den-c.num)*x.lo ≤ (c.den+c.num)*y.hi)

def varyOK (c : Cut) : List Nat → Table → Bool
  | [],[] => true
  | k::ks,g::gs => accept c k g && varyOK c ks gs
  | _,_ => false

def Check (data : Table) (vary : Bool) (c : Cut) : Bool :=
  decide (0 < c.symbols ∧ c.num < c.den) &&
  if vary then
    varyOK c c.words data &&
    match data[c.focus]? with
    | none => false
    | some g => refuses c [g]
  else data.all (accept c (c.words.headD 0)) && refuses c data

variable {data : Table} {n d e p q : Nat} {c : Cut} {f : Nat → Nat}

theorem separation {w : Edge} (ok : ∀ g ∈ data, Realizable g f d e)
    (bad : e*q < d*p) (hw : w.works data p q = true) :
    f w.first ≠ f w.second := by
  unfold Edge.works at hw
  split at hw
  · contradiction
  · rename_i g hg
    split at hw
    · rename_i x y hx hy
      obtain ⟨u,v,pos,cross⟩ := of_decide_eq_true hw
      intro collide
      have a := lower (ok g (List.mem_of_getElem? hg)) (List.mem_of_getElem? hx)
        (List.mem_of_getElem? hy) (by rw [u,v]; exact collide)
      have h : d*p*(x.lo+y.hi) ≤ e*q*(x.lo+y.hi) := by
        calc
          _ = d*(p*(x.lo+y.hi)) := Nat.mul_assoc _ _ _
          _ ≤ d*(q*(x.lo-y.hi)) := Nat.mul_le_mul_left _ cross
          _ = q*(d*(x.lo-y.hi)) := Nat.mul_left_comm _ _ _
          _ ≤ q*(e*(x.lo+y.hi)) := Nat.mul_le_mul_left _ a
          _ = e*(q*(x.lo+y.hi)) := Nat.mul_left_comm _ _ _
          _ = _ := (Nat.mul_assoc _ _ _).symm
      exact Nat.not_le_of_gt bad (Nat.le_of_mul_le_mul_right h pos)
    · contradiction

theorem distinct {edges : List Edge} (all : ∀ w ∈ edges, f w.first ≠ f w.second)
    {ks : List Nat} (complete : pairs edges ks = true) :
    (ks.map f).Nodup := by
  induction ks with
  | nil => simp
  | cons k ks ih =>
    simp only [pairs, Bool.and_eq_true,List.all_eq_true] at complete
    rw [List.map_cons,List.nodup_cons]
    refine ⟨?_, ih complete.2⟩
    intro h
    obtain ⟨j,hj,eq⟩ := List.mem_map.mp h
    have wit := complete.1 j hj
    simp only [Has,List.any_eq_true,decide_eq_true_eq] at wit
    obtain ⟨w,hw,⟨a,b⟩|⟨a,b⟩⟩ := wit
    · exact all w hw (by rw [a,b,eq])
    · exact all w hw (by rw [a,b,eq])

theorem obstruction (cert : refuses c data = true)
    (ok : Budget data c.symbols d e) : d*c.num ≤ e*c.den := by
  apply Nat.le_of_not_lt
  intro bad
  obtain ⟨f,bound,feasible⟩ := ok
  simp only [refuses,Bool.or_eq_true,Bool.and_eq_true,List.all_eq_true,
    List.any_eq_true,decide_eq_true_eq] at cert
  rcases cert with zero | ⟨edges,fail⟩
  · simp [zero] at bad
  have apart := fun w hw => separation feasible bad (edges w hw)
  rcases fail with ⟨w,hw,u⟩|⟨size,spec⟩
  · exact apart w hw (by rw [u])
  have uniq := distinct apart spec
  have sub : c.clique.map f ⊆ List.range c.symbols := by
    intro i hi
    obtain ⟨j,_,rfl⟩ := List.mem_map.mp hi
    exact List.mem_range.mpr (bound j)
  have h := uniq.length_le_of_subset sub
  simp only [List.length_map,List.length_range] at h
  exact Nat.not_le_of_gt size h

theorem monotone {g : Group} (base : Realizable g f q p) (pos : 0 < q)
    (hd : 0 < d) (weak : d*p ≤ e*q) : Realizable g f d e := by
  apply sufficient hd
  intro x hx y hy same
  have one := lower base hx hy same
  have h : q*(d*(x.lo-y.hi)) ≤ q*(e*(x.lo+y.hi)) := by
    calc
      _ = d*(q*(x.lo-y.hi)) := Nat.mul_left_comm _ _ _
      _ ≤ d*(p*(x.lo+y.hi)) := Nat.mul_le_mul_left _ one
      _ = d*p*(x.lo+y.hi) := (Nat.mul_assoc _ _ _).symm
      _ ≤ e*q*(x.lo+y.hi) := Nat.mul_le_mul_right _ weak
      _ = e*(q*(x.lo+y.hi)) := Nat.mul_assoc _ _ _
      _ = q*(e*(x.lo+y.hi)) := Nat.mul_left_comm _ _ _
  have l := Nat.le_of_mul_le_mul_left h pos
  rw [Nat.mul_sub,Nat.mul_add] at l
  rw [Nat.sub_mul,Nat.add_mul]
  omega

theorem accepted {word : Nat} {g : Group} (ok : accept c word g = true) (pos : 0 < c.den)
    (hd : 0 < d) (weak : d*c.num ≤ e*c.den) :
    Realizable g (encode c.symbols word) d e := by
  simp only [accept,List.all_eq_true,decide_eq_true_eq] at ok
  apply monotone _ pos hd weak
  apply sufficient pos
  intro x hx y hy same
  exact (ok x hx y hy).resolve_left (fun ne => ne same)

theorem flexible {words : List Nat} (ok : varyOK c words data = true)
    (pos : 0 < c.den) (count : 0 < c.symbols)
    (hd : 0 < d) (weak : d*c.num ≤ e*c.den) :
    ∀ g ∈ data, Budget [g] c.symbols d e := by
  induction data generalizing words with
  | nil => simp
  | cons g gs ih =>
    cases words with
    | nil => simp [varyOK] at ok
    | cons word ws =>
      simp only [varyOK,Bool.and_eq_true] at ok
      intro k h
      rcases List.mem_cons.mp h with rfl | tail
      · refine ⟨encode c.symbols word, (fun _ => Nat.mod_lt _ count), ?_⟩
        intro one ho
        obtain rfl := List.mem_singleton.mp ho
        exact accepted ok.1 pos hd weak
      · exact ih ok.2 k tail

/-- A direct and converse theorem. The code can be any function, including
    a function that is not a coordinate projection. The decoder is allowed
    to change between groups in both versions. -/
theorem sharp {vary : Bool} (cert : Check data vary c = true) (hd : 0 < d) :
    Possible data vary c.symbols d e ↔ d*c.num ≤ e*c.den := by
  unfold Check at cert
  rw [Bool.and_eq_true] at cert
  obtain ⟨z,u⟩ := cert
  unfold Possible
  obtain ⟨count,lt⟩ := of_decide_eq_true z
  have pos : 0 < c.den := by omega
  cases vary with
  | false =>
    simp only [Bool.false_eq_true,ite_false,Bool.and_eq_true,List.all_eq_true] at u
    refine ⟨fun existsCode => obstruction u.2 existsCode,?_⟩
    intro weak
    refine ⟨encode c.symbols (c.words.headD 0),fun _ => Nat.mod_lt _ count,?_⟩
    intro g h
    exact accepted (u.1 g h) pos hd weak
  | true =>
    simp only [ite_true,Bool.and_eq_true] at u
    refine ⟨?_,fun weak => flexible u.1 pos count hd weak⟩
    intro existsCode
    have ob := u.2
    split at ob
    · contradiction
    · rename_i g hg
      exact obstruction ob (existsCode g (List.mem_of_getElem? hg))

theorem enlarge {vary : Bool} {m : Nat} (h : Possible data vary n d e) (inc : n ≤ m) :
    Possible data vary m d e := by
  have pad {x} (v : Budget x n d e) : Budget x m d e := by
    obtain ⟨enc,bound,check⟩ := v
    exact ⟨enc,fun i => Nat.lt_of_lt_of_le (bound i) inc,check⟩
  cases vary
  · exact pad h
  · exact fun g hg => pad (h g hg)

theorem threshold {vary : Bool} {a b : Cut} (low : Check data vary a = true)
    (high : Check data vary b = true) (touch : a.symbols+1 = b.symbols)
    (hd : 0 < d) (h : e*a.den < d*a.num) (v : d*b.num ≤ e*b.den) (k : Nat) :
    Possible data vary k d e ↔ b.symbols ≤ k := by
  constructor
  · intro fit
    apply Nat.le_of_not_lt
    intro lt
    have ub : k ≤ a.symbols := by omega
    exact Nat.not_le_of_gt h ((sharp low hd).mp (enlarge fit ub))
  · intro ok
    exact enlarge ((sharp high hd).mpr v) ok
#print axioms threshold
#print axioms obstruction
#print axioms sharp
end ScenarioCodes

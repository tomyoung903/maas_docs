import ServiceBand
/- A one-tick increase at ONE grant cannot grow into a larger increase
   downstream within a fixed wave. Floors for that grant may change
   together, provided the two response thresholds only grow by one.
   All subsequent issue times may also change. -/
namespace ServiceOrder.Vary.One
open OrderTransfer ReadRank

def Close (x y : Board) := ∀ i, x i ≤ y i + 1
structure BankClose (x y : Memory) : Prop where
  lanes : ∀ i, x.lanes i ≤ y.lanes i + board.den
  stamp : Close x.stamp y.stamp

structure ClockClose (x y : Clock) : Prop where
  last : x.last ≤ y.last + 1
  finish : x.finish ≤ y.finish + 1
  table : Close x.table y.table
  bank : BankClose x.mem y.mem

theorem refl (x : Clock) : ClockClose x x :=
  ⟨Nat.le_add_right _ _,Nat.le_add_right _ _,fun _ => Nat.le_add_right _ _,
    ⟨fun _ => Nat.le_add_right _ _,fun _ => Nat.le_add_right _ _⟩⟩

variable {x y : Board} {a b h H m M : Nat}

theorem ceil_one (r : a ≤ b + board.den) : ceilTick board a ≤ ceilTick board b + 1 := by
  have t := ceil_mono board r
  have u : ceilTick board (b + board.den) = ceilTick board b + 1 := by
    unfold ceilTick
    rw [Nat.add_right_comm b, Nat.add_div_right _ (show 0 < board.den by decide)]
  exact Nat.le_trans t (Nat.le_of_eq u)

theorem max_one {a b c d n : Nat} (u : a ≤ b+n) (v : c ≤ d+n) :
    max a c ≤ max b d+n := by omega

theorem acq (w : Close x y) (ks : List Nat) : acquire x ks ≤ acquire y ks + 1 := by
  induction ks with
  | nil => exact Nat.zero_le _
  | cons k ks ih => exact max_one (w k) ih

theorem rel (w : Close x y) (r : a ≤ b+1) (ks : List (Nat × Nat)) :
    Close (release x a ks) (release y b ks) := by
  induction ks generalizing x y with
  | nil => exact w
  | cons k ks ih =>
    apply ih
    intro i
    have t := w i
    unfold raise
    split <;> omega

structure FloorStep (a b h H m M : Nat) : Prop where
  start : a ≤ b+1
  reused : a+h ≤ b+H+1
  fresh : a+m ≤ b+M+1

theorem reserve (s : Bool) (z : Access) (r : FloorStep a b h H m M)
    (w : ∀ i, x i ≤ y i + board.den) (i : Nat) :
    (machine (withFloors s h m)).book z a x i ≤
    (machine (withFloors s H M)).book z b y i + board.den := by
  have t := Nat.mul_le_mul_right board.den r.start
  rw [Nat.add_mul,Nat.one_mul] at t
  simp only [machine,charge,withFloors]
  split
  · have p := max_one (w i) t
    omega
  · exact w i

theorem due (s : Bool) (z : Access) (r : FloorStep a b h H m M)
    (w : ∀ i, x i ≤ y i + board.den) :
    (machine (withFloors s h m)).due z a x ≤ (machine (withFloors s H M)).due z b y + 1 := by
  apply max_one (ceil_one (w (address z)))
  cases z with
  | read _ => exact r.fresh
  | write _ => exact r.start

theorem each (s : Bool) (o : Oracle) (c : Nat) {p q : Memory} (w : BankClose p q)
    (r : FloorStep a b h H m M) (z : Access) :
    let v := access (machine (withFloors s h m)) o c a p z
    let u := access (machine (withFloors s H M)) o c b q z
    BankClose v.1 u.1 ∧ v.2 ≤ u.2 + 1 := by
  have l := reserve s z r w.lanes
  have d := due s z r l
  cases z with
  | write _ => exact ⟨⟨l,w.stamp⟩,d⟩
  | read k =>
    by_cases e : hit (render c o) k = true
    · simp only [access,e,ite_true]
      exact ⟨w,max_one r.reused (w.stamp k)⟩
    · simp only [access,e]
      refine ⟨⟨l,?_⟩,d⟩
      intro i
      by_cases v : i = k
      · simpa [load,v] using d
      · simpa [load,v] using w.stamp i

abbrev dev (s : Bool) (h m : Nat) := machine (withFloors s h m)
theorem all (s : Bool) (o : Oracle) (c : Nat) {p q : Memory} (w : BankClose p q)
    (r : FloorStep a b h H m M) (zs : List Access) :
    let v := request (dev s h m) o c a p zs
    let u := request (dev s H M) o c b q zs
    BankClose v.1 u.1 ∧ v.2 ≤ u.2 + 1 := by
  induction zs generalizing p q o with
  | nil => exact ⟨w,Nat.zero_le _⟩
  | cons z zs ih =>
    have d := each s o c w r z
    have e := ih (update o z) d.1
    exact ⟨e.1,max_one d.2 e.2⟩

theorem grant (s : Bool) (o : Oracle) (c : Nat) {p q : Clock}
    (w : ClockClose p q) (r : FloorStep a b h H m M) (g : Grant) :
    ClockClose (issue (dev s h m) o c p g a).1 (issue (dev s H M) o c q g b).1 := by
  have k := all s o c w.bank r g.ops
  have t : a + g.localTicks ≤ b + g.localTicks + 1 := by have z := r.start; omega
  have e := max_one t k.2
  exact ⟨r.start,max_one w.finish e,rel (rel w.table r.start g.issue) e _,k.1⟩

theorem rest (s : Bool) (h m c : Nat) (o : Oracle) {p q : Clock}
    (w : ClockClose p q) (gs : List Grant) :
    (ServiceOrder.wave (dev s h m) asap c o p gs).duration ≤
    (ServiceOrder.wave (dev s h m) asap c o q gs).duration + 1 := by
  induction gs generalizing p q o with
  | nil => exact w.finish
  | cons g gs ih =>
    have t : atTime asap p g ≤ atTime asap q g + 1 :=
      max_one w.last (acq w.table g.requires)
    have e : FloorStep (atTime asap p g) (atTime asap q g) h h m m :=
      ⟨t,by omega,by omega⟩
    exact ih (walk o g.ops) (grant s o c w e g)

theorem rise (s : Bool) (c : Nat) (o : Oracle) (p : Clock) (g : Grant) (gs : List Grant)
    (i : Nat) :
    let f := fun n => (ServiceOrder.wave (lower s) asap c (walk o g.ops)
        (issue (dev s (min n 294) n) o c p g (atTime asap p g)).1 gs).duration
    f (i+1) ≤ f i + 1 := by
  have e : FloorStep (atTime asap p g) (atTime asap p g)
      (min (i+1) 294) (min i 294) (i+1) i := ⟨by omega,by omega,by omega⟩
  exact rest s 0 0 c (walk o g.ops) (grant s o c (refl p) e g) gs

end ServiceOrder.Vary.One
#print axioms ServiceOrder.Vary.One.grant
#print axioms ServiceOrder.Vary.One.rest
#print axioms ServiceOrder.Vary.One.rise

import ServiceFabric
/-!
For a fixed grant order and capacity, every execution visits exactly the
same sector sequence and answers each tag query the same way. This
allows unrelated choices of hit and miss floors at every occurrence,
even on different visits to one sector. No interpolation is used.
-/
namespace ServiceOrder.Vary
open OrderTransfer ReadRank

/-- These three comparisons suffice for equal capacities. A hit cost
    need not be bounded by the miss cost of the same realization. -/
structure Ordered (p q : Device) : Prop where
  book : ∀ z {a b x y}, a ≤ b → Precedes x y →
    Precedes (p.book z a x) (q.book z b y)
  reply : ∀ z {a b x y}, a ≤ b → Precedes x y →
    p.due z a x ≤ q.due z b y
  reuse : ∀ k {a b}, a ≤ b → p.ready k a ≤ q.ready k b

structure Ahead (x y : Memory) : Prop where
  lanes : Precedes x.lanes y.lanes
  stamp : Precedes x.stamp y.stamp

def Before (x y : Memory × Nat) := Ahead x.1 y.1 ∧ x.2 ≤ y.2

variable {p q : Device} {x y : Memory} {a b : Nat}

theorem access_le (d : Ordered p q) (o : Oracle) (c : Nat)
    (e : Ahead x y) (t : a ≤ b) (z : Access) :
    Before (access p o c a x z) (access q o c b y z) := by
  have l := d.book z t e.lanes
  have done := d.reply z t l
  cases z with
  | write k => exact ⟨⟨l,e.stamp⟩,done⟩
  | read k =>
    by_cases g : hit (render c o) k = true
    · simp only [access,g,ite_true]
      exact ⟨e,max_mono (d.reuse k t) (e.stamp k)⟩
    · simp only [access,g]
      refine ⟨⟨l,?_⟩,done⟩
      intro i
      by_cases f : i = k
      · simpa [load,f] using done
      · simpa [load,f] using e.stamp i

abbrev Packet := Nat → Device
abbrev Wave := Nat → Packet
abbrev Program := Nat → Wave

/-- The device selection is indexed first by wave, then by grant,
    then by sector within a grant. Unused coordinates do not matter. -/
def drop {α : Type} (u : Nat → α) : Nat → α := fun k => u (k+1)

theorem drop_const {α : Type} (a : α) : drop (fun _ => a) = fun _ => a := rfl

def many (P : Packet) (o : Oracle) (c t : Nat) (x : Memory) :
    List Access → Memory × Nat
  | [] => (x,0)
  | z::zs =>
    let u := access (P 0) o c t x z
    let v := many (drop P) (update o z) c t u.1 zs
    (v.1,max u.2 v.2)

theorem many_le {P Q : Packet} (d : ∀ i, Ordered (P i) (Q i)) (o : Oracle) (c : Nat)
    (e : Ahead x y) (t : a ≤ b) (zs : List Access) :
    Before (many P o c a x zs) (many Q o c b y zs) := by
  induction zs generalizing P Q o x y with
  | nil => exact ⟨e,Nat.le_refl _⟩
  | cons z zs ih =>
    have h := access_le (d 0) o c e t z
    have u := ih (P:=drop P) (Q:=drop Q) (fun i => d (i+1)) (update o z) h.1
    exact ⟨u.1,max_mono h.2 u.2⟩

structure Faster (x y : Clock) : Prop where
  last : x.last ≤ y.last
  finish : x.finish ≤ y.finish
  table : Precedes x.table y.table
  mem : Ahead x.mem y.mem

def one (P : Packet) (o : Oracle) (c : Nat) (x : Clock) (g : Grant) (t : Nat) :=
  let u := many P o c t x.mem g.ops
  let d := max (t+g.localTicks) u.2
  let board := release (release x.table t g.issue) d (g.complete.map (fun k => (k,0)))
  (Clock.mk t (max x.finish d) board u.1,d)

theorem one_le {P Q : Packet} (d : ∀ i, Ordered (P i) (Q i)) (o : Oracle) (c : Nat)
    {x y : Clock} (e : Faster x y) (t : a ≤ b) (g : Grant) :
    Faster (one P o c x g a).1 (one Q o c y g b).1 ∧
    (one P o c x g a).2 ≤ (one Q o c y g b).2 := by
  have u := many_le d o c e.mem t g.ops
  have done := max_mono (Nat.add_le_add_right t g.localTicks) u.2
  exact ⟨⟨t,max_mono e.finish done,release_le (release_le e.table t g.issue) done _,u.1⟩,done⟩

def visit (P : Wave) (policy : Grant → Nat) (c : Nat) (o : Oracle) (x : Clock) :
    List Grant → Outcome
  | [] => ⟨[],x.finish⟩
  | g::gs =>
    let t := atTime policy x g
    let y := one (P 0) o c x g t
    prepend t y.2 (visit (drop P) policy c (walk o g.ops) y.1 gs)

theorem visit_le {P Q : Wave} (d : ∀ i j, Ordered (P i j) (Q i j))
    {l r : Grant → Nat} (delay : ∀ g, l g ≤ r g) (o : Oracle) (c : Nat)
    {x y : Clock} (e : Faster x y) (gs : List Grant) :
    Dominates (visit P l c o x gs) (visit Q r c o y gs) := by
  induction gs generalizing P Q x y o with
  | nil => exact ⟨.nil,e.finish⟩
  | cons g gs ih =>
    have early : ServiceOrder.earliest x g ≤ ServiceOrder.earliest y g :=
      max_mono e.last (acquire_le e.table g.requires)
    have t : atTime l x g ≤ atTime r y g := Nat.add_le_add early (delay g)
    have h := one_le (d 0) o c e t g
    have u := ih (P:=drop P) (Q:=drop Q) (fun i => d (i+1)) (walk o g.ops) h.1
    exact ⟨.cons t h.2 u.1,u.2⟩

def total (P : Program) (policy : Grant → Nat) (c : Nat) (o : Oracle) :
    List (List Grant) → Nat
  | [] => 0
  | gs::ws => (visit (P 0) policy c o blank gs).duration +
      total (drop P) policy c (carry o gs) ws

theorem total_le {P Q : Program} (d : ∀ i j k, Ordered (P i j k) (Q i j k))
    {l r : Grant → Nat} (delay : ∀ g, l g ≤ r g) (o : Oracle) (c : Nat)
    (ws : List (List Grant)) : total P l c o ws ≤ total Q r c o ws := by
  have e : Faster blank blank :=
    ⟨Nat.le_refl _,Nat.le_refl _,fun _ => Nat.le_refl _,
      ⟨fun _ => Nat.le_refl _,fun _ => Nat.le_refl _⟩⟩
  induction ws generalizing P Q o with
  | nil => exact Nat.le_refl _
  | cons gs ws ih =>
    exact Nat.add_le_add (visit_le (d 0) delay o c e gs).2
      (ih (P:=drop P) (Q:=drop Q) (fun i => d (i+1)) (carry o gs))

def fixed (p : Device) : Program := fun _ _ _ => p

theorem many_eq (p : Device) (o : Oracle) (c t : Nat) (x : Memory) (zs : List Access) :
    many (fun _ => p) o c t x zs = request p o c t x zs := by
  induction zs generalizing o x with
  | nil => rfl
  | cons z zs ih => simp only [many,request,drop_const,ih]

theorem one_eq (p : Device) (o : Oracle) (c t : Nat) (x : Clock) (g : Grant) :
    one (fun _ => p) o c x g t = issue p o c x g t := by
  simp only [one,issue,many_eq]

theorem visit_eq (p : Device) (delay : Grant → Nat) (o : Oracle) (c : Nat)
    (x : Clock) (gs : List Grant) :
    visit (fun _ _ => p) delay c o x gs = ServiceOrder.wave p delay c o x gs := by
  induction gs generalizing o x with
  | nil => rfl
  | cons g gs ih => simp only [visit,ServiceOrder.wave,drop_const,one_eq,ih]

theorem total_eq (p : Device) (delay : Grant → Nat) (o : Oracle) (c : Nat)
    (ws : List (List Grant)) :
    total (fixed p) delay c o ws = ServiceOrder.time p delay c o ws := by
  unfold fixed
  induction ws generalizing o with
  | nil => rfl
  | cons gs ws ih => simp only [total,ServiceOrder.time,drop_const,visit_eq,ih]

#print axioms total_le
#print axioms total_eq
end ServiceOrder.Vary

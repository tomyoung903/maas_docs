import LayerTraffic

/-! A timing law shared by isolated deterministic machines. Index I denotes
a target sector never written on this execution. Every promotion of a
different sector (including a store) appears in its projected history.
A step may ask about one sector and can append any number of promotions.
The visible state S includes the clock, dependencies and work queues.
Old cache state influences the next visible step only through the hit bit.
All reads from before the target have completed. The price of a hit can
depend on the entire visible state. The schedule can adapt after misses. -/
namespace SectorLife
open StackLaw LRU
namespace WarmClock
variable {S I : Type}

structure Machine (S I : Type) where
  line : I → Nat
  ask : S → Option I
  next : S → Bool → S
  events : S → I → Events

abbrev Hist (I : Type) := I → Events
def push (m : Machine S I) (s : S) (h : Hist I) : Hist I :=
  fun i => h i ++ m.events s i

def reply (m : Machine S I) (c : Nat) (base : I → Sector)
    (s : S) (h : Hist I) : Bool :=
  match m.ask s with
  | none => true
  | some i => (run c (m.line i) (base i) (h i)).valid

def walk (m : Machine S I) (c : Nat) (base : I → Sector)
    (s : S) (h : Hist I) : Nat → S × Hist I
  | 0 => (s,h)
  | n+1 =>
    let p := walk m c base s h n
    (m.next p.1 (reply m c base p.1 p.2),push m p.1 p.2)

def ideal (m : Machine S I) (s : S) : Nat → S
  | 0 => s
  | n+1 => m.next (ideal m s n) true

def accesses (m : Machine S I) (s : S) (h : Hist I) : Nat → Hist I
  | 0 => h
  | n+1 => push m (ideal m s n) (accesses m s h n)

/-- Only the all-hit path needs to be covered. There are no assumptions
about the order that the machine would choose after a miss. -/
def Fits (m : Machine S I) (s : S) (c : Nat) (h : Hist I) (n : Nat) :=
  ∀ i, ∃ pool : Stack, pool.length ≤ c ∧
    tags (m.line i) (accesses m s h n i) ⊆ pool

theorem identical (m : Machine S I) (c : Nat) (base : I → Sector) (s : S) (h : Hist I)
    (valid : ∀ i, Valid c (base i).order) (primed : ∀ i, none ∈ h i)
    (n : Nat) (fits : Fits m s c h n) :
    walk m c base s h n = (ideal m s n,accesses m s h n) ∧
    ∀ i, (run c (m.line i) (base i) (accesses m s h n i)).valid = true := by
  have loaded : ∀ k i, none ∈ accesses m s h k i := by
    intro k
    induction k with
    | zero => exact primed
    | succ k ih => intro i; exact List.mem_append.mpr (.inl (ih i))
  refine ⟨?_,fun i => ?_⟩
  · induction n with
    | zero => rfl
    | succ k ih =>
      have prev : Fits m s c h k := by
        intro i
        obtain ⟨pool,size,hp⟩ := fits i
        refine ⟨pool,size,fun y hy => hp ?_⟩
        simp only [accesses,push,tags,List.map_append,List.mem_append]
        exact .inl hy
      have r : reply m c base (ideal m s k) (accesses m s h k) = true := by
        unfold reply
        cases m.ask (ideal m s k) with
        | none => rfl
        | some i =>
          obtain ⟨pool,size,hp⟩ := prev i
          exact stays (valid i) size hp (loaded k i)
      simp only [walk,ih prev,r,ideal,accesses]
  · obtain ⟨pool,size,hp⟩ := fits i
    exact stays (valid i) size hp (loaded n i)

theorem invariant (m : Machine S I) (c : Nat) (s : S) (n : Nat)
    (a b : I → Sector) (u v : Hist I)
    (va : ∀ i, Valid c (a i).order) (vb : ∀ i, Valid c (b i).order)
    (pu : ∀ i, none ∈ u i) (pv : ∀ i, none ∈ v i)
    (fu : Fits m s c u n) (fv : Fits m s c v n) :
    (walk m c a s u n).1 = (walk m c b s v n).1 := by
  rw [(identical m c a s u va pu n fu).1,(identical m c b s v vb pv n fv).1]

#print axioms identical
#print axioms invariant
end WarmClock
end SectorLife

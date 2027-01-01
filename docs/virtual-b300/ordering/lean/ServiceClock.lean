import ServiceBank
/-!
This clock algebra models legal fixed grant orders, including nonzero
intentional wait. Resource requirements and scoreboard releases are part
of each grant. Events record each individual grant and completion, not
only the final makespan. Wave boundaries drain every pending fill.
-/
namespace ServiceOrder
open OrderTransfer ReadRank

structure Clock where
  last : Nat
  finish : Nat
  table : Board
  mem : Memory

def blank : Clock := ⟨0,0,fun _ => 0,zero⟩

structure Leads (p : Device) (x y : Clock) : Prop where
  last : x.last ≤ y.last
  finish : x.finish ≤ y.finish
  table : Precedes x.table y.table
  pending : Pending p x.last x.mem y.mem

def earliest (x : Clock) (g : Grant) := max x.last (acquire x.table g.requires)
def atTime (delay : Grant → Nat) (x : Clock) (g : Grant) := earliest x g + delay g

def issue (p : Device) (o : Oracle) (cap : Nat) (x : Clock) (g : Grant) (t : Nat) :=
  let u := request p o cap t x.mem g.ops
  let d := max (t+g.localTicks) u.2
  let board := release (release x.table t g.issue) d (g.complete.map (fun k => (k,0)))
  (Clock.mk t (max x.finish d) board u.1,d)

variable {p q : Device} {x y : Clock} {a b s f : Nat}

theorem step (h : Comparison p q) {o : Oracle} (w : Well o)
    (e : Leads p x y) (room : s ≤ f) (g : Grant) (old : x.last ≤ a) (le : a ≤ b) :
    Leads p (issue p o f x g a).1 (issue q o s y g b).1 ∧
    (issue p o f x g a).2 ≤ (issue q o s y g b).2 := by
  have u := packet h w (advance h e.pending old) le room g.ops
  have d := max_mono (Nat.add_le_add_right le g.localTicks) u.2
  exact ⟨⟨le,max_mono e.finish d,release_le (release_le e.table le g.issue) d _,u.1⟩,d⟩

def wave (p : Device) (policy : Grant → Nat) (cap : Nat) (o : Oracle) (x : Clock) :
    List Grant → Outcome
  | [] => ⟨[],x.finish⟩
  | g::gs =>
    let t := atTime policy x g
    let y := issue p o cap x g t
    prepend t y.2 (wave p policy cap (walk o g.ops) y.1 gs)

theorem wave_le (h : Comparison p q) {slow fast : Grant → Nat}
    (delay : ∀ g, fast g ≤ slow g) {o : Oracle} (w : Well o)
    (e : Leads p x y) (room : s ≤ f) (gs : List Grant) :
    Dominates (wave p fast f o x gs) (wave q slow s o y gs) := by
  induction gs generalizing o x y with
  | nil => exact ⟨.nil,e.finish⟩
  | cons g gs ih =>
    have old : x.last ≤ atTime fast x g :=
      Nat.le_trans (Nat.le_max_left _ _) (Nat.le_add_right _ _)
    have early : earliest x g ≤ earliest y g := max_mono e.last (acquire_le e.table g.requires)
    have t : atTime fast x g ≤ atTime slow y g := Nat.add_le_add early (delay g)
    have z := step h w e room g old t
    have u := ih (well_walk w g.ops) z.1
    exact ⟨.cons t z.2 u.1,u.2⟩

def time (p : Device) (policy : Grant → Nat) (cap : Nat) (o : Oracle) :
    List (List Grant) → Nat
  | [] => 0
  | gs::ws =>
    (wave p policy cap o blank gs).duration + time p policy cap (carry o gs) ws

theorem reset (p : Device) : Leads p blank blank :=
  ⟨Nat.le_refl _,Nat.le_refl _,fun _ => Nat.le_refl _,begin_empty p⟩

theorem transfer (h : Comparison p q) {slow fast : Grant → Nat}
    (delay : ∀ g, fast g ≤ slow g) {o : Oracle} (w : Well o)
    (room : s ≤ f) (ws : List (List Grant)) :
    time p fast f o ws ≤ time q slow s o ws := by
  induction ws generalizing o with
  | nil => exact Nat.le_refl _
  | cons gs ws ih =>
    exact Nat.add_le_add (wave_le h delay w (reset p) room gs).2 (ih (well_carry w gs))

theorem free_idle (h : Comparison p q) (delay : Grant → Nat)
    (room : s ≤ f) (ws : List (List Grant)) :
    time p asap f initial ws ≤ time q delay s initial ws :=
  transfer h (fun _ => Nat.zero_le _) start room ws

theorem improves (h : Comparison p q) (delay : Grant → Nat)
    (room : s ≤ f) (native alt : List (List Grant))
    (faster : time q delay s initial alt < time p asap f initial native) :
    time p asap f initial alt < time p asap f initial native :=
  Nat.lt_of_le_of_lt (free_idle h delay room alt) faster

/-- The same certificate can refute optimality for an entire class,
    when the slower upper bound already beats every native order. -/
theorem family {ι : Type} (rules : ι → Device) (native : ι → List (List Grant))
    (h : ∀ i, Comparison (rules i) q) (room : s ≤ f)
    (delay : Grant → Nat) (alt : List (List Grant))
    (faster : ∀ i, time q delay s initial alt < time (rules i) asap f initial (native i)) :
    ∀ i, time (rules i) asap f initial alt < time (rules i) asap f initial (native i) :=
  fun i => improves (h i) delay room _ _ (faster i)

#print axioms wave_le
#print axioms transfer
#print axioms free_idle
#print axioms improves
#print axioms family
end ServiceOrder

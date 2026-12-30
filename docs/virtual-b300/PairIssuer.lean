import Std
/-!
An isolated arithmetic experiment, from opening to first closing clock read.
One warp per issue port or two warps sharing the port. All operands are in
registers. Each warp has a gap of two between multiplies, one between other
instructions. Clock instructions do not reserve the multiply unit. These
are explicit model assumptions. Per-port time is measured in whole ticks.
-/
namespace PairIssuer
structure Warp where
  left : Nat
  ready : Nat
  age : Nat
  deriving Repr, DecidableEq
structure State where
  a : Warp
  b : Warp
  port : Nat
  free : Nat
  deriving Repr, DecidableEq

def earliest (s : State) (w : Warp) :=
  max s.port (max w.ready (if w.left = 0 then 0 else s.free))

def issue (d : Nat) (s : State) (w other : Warp) (atA : Bool) : Sum Nat State :=
  let t := earliest s w
  if w.left = 0 then .inl t else
  let w' : Warp := ⟨w.left-1,t+(if w.left=1 then 1 else 2),t+1⟩
  if atA then .inr ⟨w',other,t+1,t+d⟩ else .inr ⟨other,w',t+1,t+d⟩

def step (d : Nat) (s : State) :=
  let a := earliest s s.a
  let b := earliest s s.b
  if a < b ∨ (a=b ∧ s.a.age ≤ s.b.age)
  then issue d s s.a s.b true else issue d s s.b s.a false

def run (d : Nat) : Nat → State → Option Nat
  | 0,_ => none
  | f+1,s => match step d s with
    | .inl t => some t
    | .inr r => run d f r

/-- Both warps start ready, so the waiting warp wins the tick after
    the first opening read. The two opening reads occupy ticks 0 and 1. -/
def initial (n : Nat) : State := ⟨⟨n,1,1⟩,⟨n,2,2⟩,2,0⟩

def dual (d n : Nat) := run d (2*n+1) (initial n)

def staged (_d n t : Nat) (s : State) :=
  s.a.left = n ∧ s.b.left = n ∧ s.port ≤ t ∧ s.free ≤ t ∧
  (s.port=t ∨ s.free=t) ∧ s.a.ready ≤ t ∧ s.b.ready ≤ t+1 ∧
  s.a.age ≤ s.b.age ∧ s.b.age ≤ t

theorem first {d n t : Nat} {s : State}
    (h : staged d (n+1) t s) :
    step d s = .inr ⟨⟨n,t+(if n=0 then 1 else 2),t+1⟩,s.b,t+1,t+d⟩ := by
  unfold staged at h
  have a : earliest s s.a = t := by
    simp only [earliest,h.1,Nat.succ_ne_zero, ite_false]
    omega
  have b : t ≤ earliest s s.b := by
    simp only [earliest,h.2.1,Nat.succ_ne_zero, ite_false]
    omega
  have ab : t < earliest s s.b ∨ (t = earliest s s.b ∧ s.a.age ≤ s.b.age) := by omega
  simp only [step,a,ite_eq_left ab,issue,h.1,Nat.succ_ne_zero,ite_false,Nat.add_sub_cancel,
    ite_true]
  simp

theorem round {d n t : Nat} {s : State}
    (dlim : d = 1 ∨ d = 2) (h : staged d (n+2) t s) :
    ∃ a b, step d s = .inr a ∧ step d a = .inr b ∧ staged d (n+1) (t+2*d) b := by
  have f := first h
  simp only [Nat.succ_ne_zero,ite_false] at f
  let a : State := ⟨⟨n+1,t+2,t+1⟩,s.b,t+1,t+d⟩
  let b : State := ⟨a.a,⟨n+1,t+d+2,t+d+1⟩,t+d+1,t+d+d⟩
  refine ⟨a,b,f,?_,?_⟩
  · unfold staged at h
    have atA : earliest a a.a = t+2 := by
      simp [earliest,a]; omega
    have atB : earliest a a.b = t+d := by
      simp [earliest,a,h.2.1]; omega
    have second : ¬(t+2<t+d ∨ t+2=t+d ∧ a.a.age≤a.b.age) := by
      simp [a]; omega
    simp only [step,atA,atB,ite_eq_right second,issue]
    simp [a,b,h.2.1]
  · simp [staged,b,a]
    omega

theorem end_one {t : Nat} {s : State} (h : staged 1 1 t s) :
    run 1 3 s = some (t+2) := by
  have f := first (n:=0) h
  let a : State := ⟨⟨0,t+1,t+1⟩,s.b,t+1,t+1⟩
  let b : State := ⟨a.a,⟨0,t+1+1,t+1+1⟩,t+1+1,t+1+1⟩
  have p : step 1 s = .inr a := f
  have m : step 1 a = .inr b := by
    unfold staged at h
    have ta : earliest a a.a = t+1 := by simp [a,earliest]
    have tb : earliest a a.b = t+1 := by simp [a,earliest,h.2.1]; omega
    simp only [step,ta,tb,issue]
    simp [a,b,h.2.1]
    omega
  have c : step 1 b = .inl (t+2) := by
    have ta : earliest b b.a = t+2 := by simp [earliest,b,a]
    have tb : earliest b b.b = t+2 := by simp [earliest,b]
    simp only [step,ta,tb]
    simp [b,a,issue,earliest]
  simp [run,p,m,c]

theorem end_two {t : Nat} {s : State} (h : staged 2 1 t s) :
    run 2 3 s = some (t+1) := by
  let a : State := ⟨⟨0,t+1,t+1⟩,s.b,t+1,t+2⟩
  have p : step 2 s = .inr a := first (n:=0) h
  have c : step 2 a = .inl (t+1) := by
    unfold staged at h
    have ta : earliest a a.a = t+1 := by simp [earliest,a]
    have tb : earliest a a.b = t+2 := by simp [a,earliest,h.2.1]; omega
    simp only [step,ta,tb]
    have v : t+1 < t+2 := by omega
    simp [v,issue,earliest,a]
  simp [run,p,c]

/-- From any staged pair, every two ordinary issues advance the arithmetic
    reservation by 2d ticks. The terminal clock observation uses a different
    resource. It must be treated separately. -/
theorem all_lengths (d n t : Nat) (s : State)
    (ok : d = 1 ∨ d = 2) (h : staged d (n+1) t s) :
    run d (2*n+3) s = some (t + (2*d)*n + (3-d)) := by
  induction n generalizing s t with
  | zero =>
    rcases ok with rfl|rfl
    · simpa using end_one h
    · simpa using end_two h
  | succ n ih =>
    obtain ⟨a,b,r,u,v⟩ := round ok h
    rw [show 2*(n+1)+3 = (2*n+3)+1+1 by omega,run,r]
    change run d (2*n+3+1) a = _
    rw [run,u]
    change run d (2*n+3) b = _
    rw [ih _ _ v,Nat.mul_succ]
    congr 1
    omega

theorem two_owners (n : Nat) (positive : 0 < n) :
    dual 1 n = some (2*n+2) ∧ dual 2 n = some (4*n-1) := by
  cases n with
  | zero => omega
  | succ m =>
    have q (d : Nat) : staged d (m+1) 2 (initial (m+1)) := by simp [staged, initial]
    unfold dual
    rw [show 2*(m+1)+1=2*m+3 by omega,all_lengths _ _ _ _ (Or.inl rfl) (q 1),
      all_lengths _ _ _ _ (Or.inr rfl) (q 2)]
    simp;omega

/-- In the one-warp control, the closing clock instruction needs only the
    issue port. The gap after the last multiply is one. -/
def solo (d : Nat) : Nat → Nat → Nat → Nat
  | 0,p,_ => p
  | n+1,p,f =>
    let t := max p f
    solo d n (t+(if n=0 then 1 else 2)) (t+d)

theorem solo_length {d : Nat} (k : d ≤ 2) (n p f : Nat) (ok : f ≤ p) :
    solo d (n+1) p f = p+2*n+1 := by
  induction n generalizing p f with
  | zero => simp [solo,Nat.max_eq_left ok]
  | succ n ih =>
    rw [solo,Nat.max_eq_left ok]
    simp only [Nat.succ_ne_zero,ite_false]
    rw [ih _ _ (by omega)]
    omega

theorem control {d n : Nat} (k : d ≤ 2) (positive : 0<n) :
    solo d n 1 0 = 2*n := by
  cases n with
  | zero => omega
  | succ n => rw [solo_length k _ _ _ (by omega)];omega

/-- Two readings at lengths n and n+gap. Allow each hypothesis its own
    arbitrary constant offset. Each reading has independent residual error. -/
def compatible (a b p q offset radius : Int) : Prop :=
  p+offset-radius ≤ a ∧ a ≤ p+offset+radius ∧
  q+offset-radius ≤ b ∧ b ≤ q+offset+radius

theorem varying_offset (a b p q radius : Int) (h : 0 ≤ radius) :
    (∃ offset, compatible a b p q offset radius) ↔
    (q-p)-2*radius ≤ b-a ∧ b-a ≤ (q-p)+2*radius := by
  constructor
  · rintro ⟨o,x⟩
    unfold compatible at x
    omega
  · intro x
    refine ⟨max (a-p-radius) (b-q-radius),?_⟩
    unfold compatible
    omega

theorem separation {a b n gap radius u v : Int}
    (a1 : compatible a b (2*n+2) (2*(n+gap)+2) u radius)
    (a2 : compatible a b (4*n-1) (4*(n+gap)-1) v radius) :
    gap ≤ 2*radius := by
  unfold compatible at *
  omega

/-- The lower limit is attained. The three readings at 64, 192, 320 can
    coincide if errors can be as large as 128 ticks per point. -/
theorem boundary :
    compatible 384 1152 130 642 382 128 ∧ compatible 384 1152 255 1279 1 128 ∧
    768=386+(382:Int) ∧ 768=767+(1:Int) := by
  unfold compatible
  omega

theorem sharp_endpoints (radius : Int) :
    (∃ a b u v, compatible a b 130 642 u radius ∧ compatible a b 255 1279 v radius)
      ↔ 128 ≤ radius := by
  constructor
  · rintro ⟨a,b,u,v,h1,h2⟩
    exact Int.le_of_mul_le_mul_left (separation (n:=64) (gap:=256) h1 h2) (by decide)
  · intro h
    refine ⟨384,1152,382,1,?_⟩
    unfold compatible
    omega

/-- With arbitrary offsets a single isolated length provides no separation. -/
theorem one_measurement (reading prediction : Int) :
    compatible reading reading prediction prediction (reading-prediction) 0 := by
  unfold compatible
  omega

#print axioms control
#print axioms two_owners
#print axioms varying_offset
#print axioms separation
#print axioms boundary
#print axioms sharp_endpoints
#print axioms one_measurement
end PairIssuer

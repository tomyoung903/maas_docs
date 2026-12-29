import Std
/-!
  Two destination queues. Local packets take one port. A multicast takes
  both simultaneously. When grants precede both service fronts, the only
  idle periods inside a busy interval are waits for the opposite front.
  The transition below is the two-destination restriction of that rule.
-/
namespace Receive
set_option maxHeartbeats 2000000

inductive Use where
  | left (n : Nat) | right (n : Nat) | both (n : Nat)
  deriving Repr, Inhabited, DecidableEq
open Use

abbrev Pair := Nat × Nat
def finish (p : Pair) := max p.1 p.2
def skew (p : Pair) := max p.1 p.2 - min p.1 p.2
def slot (p : Pair) (u : Use) : Pair :=
  match u with
  | left n => (p.1+n,p.2)
  | right n => (p.1,p.2+n)
  | both n => (finish p+n,finish p+n)
def serve (p : Pair) (jobs : List Use) := jobs.foldl slot p

def requested : List Use → Nat × Nat × Nat
  | [] => (0,0,0)
  | j::js =>
    let (x,y,b) := requested js
    match j with
    | left n => (x+n,y,b)
    | right n => (x,y+n,b)
    | both n => (x,y,b+n)

def idle : Pair → List Use → Nat
  | p,[] => skew p
  | p,j::js =>
    (match j with | both _ => skew p | _ => 0) + idle (slot p j) js

/-- The full duration equals port work plus the exact capacity lost
    at synchronization points and the final tail, divided by two. -/
theorem conservation (p : Pair) (jobs : List Use) :
    2*finish (serve p jobs) =
      p.1+p.2+(requested jobs).1+(requested jobs).2.1+2*(requested jobs).2.2+idle p jobs := by
  induction jobs generalizing p with
  | nil => simp [serve,finish,idle,skew,requested];omega
  | cons x xs ih =>
    change 2*finish (serve (slot p x) xs) = _
    rw [ih]
    obtain ⟨a,b,c,facts⟩ : ∃ a b c, requested xs = (a,b,c) := ⟨_,_,_,rfl⟩
    cases x <;> simp [slot,requested,idle,finish,skew,facts] <;> omega

/-- A schedule cannot complete before either destination finishes
    all its packets. Serializing every packet gives an upper bound. -/
theorem bounds (p : Pair) (jobs : List Use) :
    p.1+(requested jobs).1+(requested jobs).2.2 ≤ (serve p jobs).1 ∧
    p.2+(requested jobs).2.1+(requested jobs).2.2 ≤ (serve p jobs).2 ∧
    finish (serve p jobs) ≤ finish p + (requested jobs).1+(requested jobs).2.1+(requested jobs).2.2 := by
  induction jobs generalizing p with
  | nil => simp [serve,requested]
  | cons x xs ih =>
    have h := ih (slot p x)
    change _ ≤ (serve (slot p x) xs).1 ∧ _ ≤ (serve (slot p x) xs).2 ∧ finish (serve (slot p x) xs) ≤ _
    obtain ⟨a,b,c,facts⟩ : ∃ a b c, requested xs = (a,b,c) := ⟨_,_,_,rfl⟩
    cases x <;> simp [slot,requested,finish,facts] at h ⊢ <;> omega

/-- When two consecutive packets for each side last u ticks and
    all four multicast fragments last v ticks, both extremes occur. -/
def parallelOrder (u v : Nat) :=
  [left u,right u,left u,right u,both v,both v,both v,both v]
def splitOrder (u v : Nat) :=
  [left u,left u,both v,both v,right u,right u,both v,both v]

theorem equal_work (u v : Nat) :
    requested (parallelOrder u v) = (2*u,2*u,4*v) ∧
    requested (splitOrder u v) = (2*u,2*u,4*v) := by
  simp [requested,parallelOrder,splitOrder]
  omega

theorem sharp (t u v : Nat) (jobs : List Use) (h : requested jobs = (2*u,2*u,4*v)) :
    t+2*u+4*v ≤ finish (serve (t,t) jobs) ∧
    finish (serve (t,t) jobs) ≤ t+4*u+4*v := by
  have b := bounds (t,t) jobs
  simp [h,finish] at *
  omega

theorem attain (t u v : Nat) :
    serve (t,t) (parallelOrder u v) = (t+2*u+4*v,t+2*u+4*v) ∧
    serve (t,t) (splitOrder u v) = (t+4*u+4*v,t+4*u+4*v) := by
  simp [serve,parallelOrder,splitOrder,slot,finish]
  omega

theorem shift (t u v : Nat) (tail : List Use) :
    finish (serve (t,t) (splitOrder u v ++ tail)) =
    finish (serve (t,t) (parallelOrder u v ++ tail)) + 2*u := by
  have translate (d : Nat) (p : Pair) (xs : List Use) :
      finish (serve (p.1+d,p.2+d) xs) = finish (serve p xs)+d := by
    induction xs generalizing p with
    | nil => simp [serve,finish]
    | cons j js ih =>
      have s : slot (p.1+d,p.2+d) j = ((slot p j).1+d,(slot p j).2+d) := by
        cases j <;> simp [slot,finish] <;> omega
      change finish (serve (slot (p.1+d,p.2+d) j) js) = finish (serve (slot p j) js)+d
      rw [s,ih]
  have app (a b : List Use) (p : Pair) : serve p (a++b) = serve (serve p a) b := by
    simp only [serve,List.foldl_append]
  rw [app,app,(attain t u v).1,(attain t u v).2]
  have h : t+4*u+4*v = (t+2*u+4*v)+2*u := by omega
  rw [h]
  exact translate (2*u) (t+2*u+4*v,t+2*u+4*v) tail

theorem observed :
    serve (3780,3780) (parallelOrder 64 16) = (3972,3972) ∧
    serve (3780,3780) (splitOrder 64 16) = (4100,4100) ∧
    idle (3780,3780) (parallelOrder 64 16) = 0 ∧
    idle (3780,3780) (splitOrder 64 16) = 256 := by decide

#print axioms conservation
#print axioms bounds
#print axioms equal_work
#print axioms sharp
#print axioms attain
#print axioms shift
#print axioms observed
end Receive

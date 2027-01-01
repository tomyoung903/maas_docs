import ShiftGrid
import Possible

/-! The rows carry two checked timing bounds used by the proof. They
are not inputs to the warp interpreter. We keep the requests and all
reservation ages/grants of the original record and run the same bids
and instruction sequence, substituting just the three result delays. -/
namespace RankStudy
open SmallGrid SmallGrid.Warp
set_option maxHeartbeats 1800000
set_option maxRecDepth 32000

def warps (src : Record) (d : Delays) (p : Nat) :=
  src.rows.map (fun a => run (src.q.map (updateOp d)) (stream a (same (294+p))))

def Implements (src : Record) (fn : Curve) : Prop :=
  ∀ d, ∃ r : Record, directly r = true ∧ front r = true ∧
    r.start = time d fn ∧ r.shape = src.shape ∧ r.q = src.q.map (updateOp d) ∧
    tickets r = tickets src ∧ ∀ p, uniform r (294+p) = warps src d p

def raw (a : Plan) : Record :=
  { model a original with q := a.q }

theorem dynamicCase {a : Plan} (h : checkRun a = true)
    (f : front (model a zero) = true) : Implements (raw a) a.fn := by
  intro d
  exact ⟨model a d,acts h d,protocol f d,rfl,rfl,rfl,rfl,fun _ => rfl⟩

def fixedTime (j : Op) :=
  j.unit != 4 || (j.delay != 38 && j.delay != 42 && j.delay != 40)

theorem fixedOp {j : Op} (h : fixedTime j = true) (d : Delays) : updateOp d j = j := by
  have k : latency j = fixed j.delay := by
    simp only [fixedTime,Bool.or_eq_true,Bool.and_eq_true,bne_iff_ne] at h
    rcases h with h|⟨⟨x,y⟩,z⟩
    · simp [latency,h]
    · simp [latency,x,y,z]
  unfold updateOp opTime
  rw [k,fixedAt]

theorem fixedList {q : List Op} (h : q.all fixedTime = true) (d : Delays) :
    q.map (updateOp d) = q := by
  apply List.map_congr_left (g := id) (fun j hj => fixedOp (List.all_eq_true.mp h j hj) d)
    |>.trans
  simp

def flat (v : Nat) : Curve := [⟨v,0,0,0⟩]

@[simp] theorem flatTime (d : Delays) (v : Nat) : time d (flat v) = v := by
  simp [time,flat,price]

theorem staticCase {r : Record} (h : r.q.all fixedTime = true)
    (w : directly r = true) (f : front r = true) :
    Implements r (flat r.start) := by
  intro d
  refine ⟨r,w,f,(flatTime d r.start).symm,rfl,(fixedList h d).symm,rfl,?_⟩
  intro p
  rw [warps,fixedList h]
  rfl

def Runs (src : Record) (d : Delays) (n p : Nat) (r : Record) : Prop :=
  directly r = true ∧ front r = true ∧ r.shape = src.shape ∧
    r.q = src.q.map (updateOp d) ∧ tickets r = tickets src ∧
    scheduleA r n = scheduleA src n ∧ uniform r (294+p) = warps src d p

def Duration (src : Record) (fn : Curve) : Prop :=
  ∀ d n p, ticksOK n → p ≤ 140 →
    ∃ r, Runs src d n p r ∧
      (∀ route, ∃ w : Invocation r n, (∀ j, j < n → w.block j = warps src d p) ∧
        w.reads = placed (scheduleA src n) route) ∧
      (∀ w : Invocation r n, (∀ j, j < n → w.block j = warps src d p) →
        w.clock = time d fn + p + shortClock src.shape n)

theorem fullClock {src : Record} {fn : Curve} (b : Implements src fn) :
    Duration src fn := by
  intro d n p sz delay
  obtain ⟨r,g,f,v,k,i,j,x⟩ := b d
  have cert : certified r = true := by simp [certified,f,g]
  have schedule : scheduleA r n = scheduleA src n := by rw [scheduleA,scheduleA,j]
  have live : validBlock r (warps src d p) := by
    rw [← x p]
    exact Or.inl ⟨g,liveDirect _ (by omega) (by omega)⟩
  have endp : Endpoint r (warps src d p) (r.start+p) := by
    rw [← x p]
    have a := directValue (d := 294+p) g (by omega) (by omega)
    rwa [show 294+p-294=p by omega] at a
  refine ⟨r,⟨g,f,k,i,j,schedule,x p⟩,?_,?_⟩
  · intro route
    exact ⟨realize n _ route live,fun _ _ => rfl,by rw [← schedule];rfl⟩
  · intro w u
    have done := (loaded cert sz w.starts w.first w.extra).2.2
    rw [← v,← k]
    exact exactEnd sz w.order (fun y hy => by rw [u y hy];exact endp)
      (Nat.le_trans done (Nat.add_le_add_right
        (Nat.mul_le_mul_right _ (Nat.le_add_right _ _)) _))

#print axioms fullClock
#print axioms dynamicCase
#print axioms staticCase
end RankStudy

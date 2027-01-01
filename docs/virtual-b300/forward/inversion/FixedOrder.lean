import InversionService
/-!
A fixed causal order is a list of events. Their inputs are clock names.
Names can track a warp dependency, port, pipe, admission front, memory
grant, outstanding read position, block or retirement. Outputs publish
their issue, local, data or return time plus a fixed offset. Fresh names
can encode new versions and fixed predecessor edges without overwriting
old times. The queue clocks are carried separately in fractional ticks.

This is a theorem about the order after all discrete choices have been
supplied. A different order may have a different optimum. -/
namespace FixedOrder
open Inversion

structure Law where
  waitData : Nat
  returnAfter : Nat
  useHbm : Bool
  deriving DecidableEq
def easier (a b : Law) :=
  a.waitData ≤ b.waitData ∧ a.returnAfter ≤ b.returnAfter ∧
  (a.useHbm = true → b.useHbm = true)

inductive Route | alu | load | store deriving DecidableEq,Repr
inductive Field | issue | localEnd | data | position deriving DecidableEq,Repr
structure Mark where
  source : Field
  key : Nat
  add : Nat

structure Job where
  deps : List Nat
  path : Route
  work : Nat
  publish : List Mark

abbrev Book := Nat → Nat
structure State where
  book : Book
  server : Queues

def noLater (v w : State) := (∀ i, v.book i ≤ w.book i) ∧
  v.server.front ≤ w.server.front ∧ v.server.back ≤ w.server.back

def beginAt (v : State) : List Nat → Nat
  | [] => 0
  | k::ks => max (v.book k) (beginAt v ks)

def through (r : Law) (s : Queues) (t : Nat) : Route → Queues
  | .alu => s
  | .load => issue (t*den) s (if r.useHbm then .miss else .hit)
  | .store => issue (t*den) s .write

def service (r : Law) (s : Queues) : Route → Nat
  | .alu => 0
  | .load => round (if r.useHbm then s.back else s.front)
  | .store => round s.back

def atTime (r : Law) (s : Queues) (j : Job) (t : Nat) (f : Field) :=
  let endAt := t+j.work
  let complete := max endAt (service r s j.path)
  match f with
  | .issue => t
  | .localEnd => endAt
  | .data => if j.path = Route.load then max complete (t+r.waitData) else complete
  | .position => if j.path = Route.load then max complete (t+r.returnAfter) else complete

def put (b : Book) (f : Field → Nat) : List Mark → Book
  | [] => b
  | m::ms =>
    let rest := put b f ms
    fun i => if i = m.key then max (rest i) (f m.source + m.add) else rest i

def grant (r : Law) (v : State) (j : Job) (t : Nat) : State :=
  let s := through r v.server t j.path
  ⟨put v.book (atTime r s j t) j.publish,s⟩

def greedy (r : Law) (v : State) : List Job → State
  | [] => v
  | j::js => greedy r (grant r v j (beginAt v j.deps)) js

/-- A planner may deliberately leave a ready event idle. -/
inductive Plan (r : Law) : State → List Job → State → Prop
  | nil (v : State) : Plan r v [] v
  | cons (v : State) (j : Job) (js : List Job) (w : State) (t : Nat)
    (h : beginAt v j.deps ≤ t) (p : Plan r (grant r v j t) js w) :
    Plan r v (j::js) w

theorem mx {a b x y : Nat} (p : a ≤ b) (q : x ≤ y) : max a x ≤ max b y := by omega

theorem links (a b : Law) (s z : Queues) (t u : Nat)
    (r : easier a b) (f : s.front ≤ z.front) (h : s.back ≤ z.back) (e : t ≤ u) :
    (through a s t .load).front ≤ (through b z u .load).front ∧
    (through a s t .load).back ≤ (through b z u .load).back ∧
    service a (through a s t .load) .load ≤ service b (through b z u .load) .load := by
  have d := Nat.mul_le_mul_right den e
  have F := Nat.add_le_add_right (mx d f) L
  have B := Nat.add_le_add_right (mx h F) H
  have M := Nat.le_trans (Nat.le_max_left z.back (max (u*den) z.front + L)) (Nat.le_add_right _ H)
  have G := Nat.le_trans (Nat.le_max_right z.back (max (u*den) z.front + L)) (Nat.le_add_right _ H)
  have y := r.2.2
  cases g : a.useHbm <;> cases l : b.useHbm <;>
    simp [g,l,issue,through,service] at y ⊢
  · exact ⟨mx d f,h,rounding F⟩
  · exact ⟨mx d f,Nat.le_trans h M,rounding (Nat.le_trans F G)⟩
  · exact ⟨mx d f,mx h F,rounding B⟩

theorem done (a b : Law) (s z : Queues) (t u : Nat) (i : Route)
    (r : easier a b) (f : s.front ≤ z.front) (h : s.back ≤ z.back) (e : t ≤ u) :
    let left := through a s t i
    let right := through b z u i
    left.front ≤ right.front ∧ left.back ≤ right.back ∧ service a left i ≤ service b right i := by
  cases i with
  | alu => exact ⟨f,h,Nat.le_refl _⟩
  | store =>
    have F := Nat.add_le_add_right (mx (Nat.mul_le_mul_right den e) f) L
    have B := Nat.add_le_add_right (mx h F) H
    exact ⟨F,B,rounding B⟩
  | load => exact links a b s z t u r f h e

theorem written {b c : Book} {f g : Field → Nat} (ms : List Mark)
    (h : ∀ i, b i ≤ c i) (q : ∀ i, f i ≤ g i) :
    ∀ i, put b f ms i ≤ put c g ms i := by
  induction ms with
  | nil => exact h
  | cons m ms ih =>
    intro i
    have := q m.source
    have hi := ih i
    simp only [put]
    split <;> omega

theorem grantMono {a b : Law} {v w : State} (j : Job) {t u : Nat}
    (r : easier a b) (h : noLater v w) (e : t ≤ u) :
    noLater (grant a v j t) (grant b w j u) := by
  obtain ⟨f,hb,serv⟩ := done a b _ _ _ _ j.path r h.2.1 h.2.2 e
  refine ⟨written j.publish h.1 ?_,f,hb⟩
  intro field
  have data := r.1
  have token := r.2.1
  have loc := Nat.add_le_add_right e j.work
  have endAt := mx loc serv
  cases field with
  | issue => exact e
  | localEnd => exact loc
  | data =>
    simp only [atTime]
    split
    · exact mx endAt (Nat.add_le_add e data)
    · exact endAt
  | position =>
    simp only [atTime]
    split
    · exact mx endAt (Nat.add_le_add e token)
    · exact endAt

theorem ready {v w : State} (h : noLater v w) (is : List Nat) :
    beginAt v is ≤ beginAt w is := by
  induction is with
  | nil => exact Nat.le_refl _
  | cons i is ih =>
    have := h.1 i
    simp only [beginAt]
    omega

theorem permitted (a : Law) (v : State) (js : List Job) : Plan a v js (greedy a v js) := by
  induction js generalizing v with
  | nil => exact .nil v
  | cons j js ih => exact .cons v j js _ _ (Nat.le_refl _) (ih _)

/-- The earlier system has a valid plan no later than every slower-system
plan on this very order, even with voluntary stalls in the latter. -/
theorem dominates {a b : Law} {v w z : State} {js : List Job}
    (r : easier a b) (h : noLater v w) (run : Plan b w js z) :
    noLater (greedy a v js) z := by
  induction run generalizing v with
  | nil => exact h
  | cons s j js endState t reach tail ih =>
    exact ih (grantMono j r h (Nat.le_trans (ready h _) reach))

theorem selfState (v : State) : noLater v v := ⟨fun _ => Nat.le_refl _,Nat.le_refl _,Nat.le_refl _⟩

theorem earliest (a : Law) (v z : State) (js : List Job) (p : Plan a v js z) :
    noLater (greedy a v js) z :=
  dominates ⟨Nat.le_refl _,Nat.le_refl _,id⟩ (selfState v) p

def hot : Law := ⟨294,294,false⟩
def cold : Law := ⟨434,434,true⟩

theorem noReversal (v : State) (js : List Job) :
    noLater (greedy hot v js) (greedy cold v js) :=
  dominates (by unfold easier hot cold;decide) (selfState v) (permitted cold v js)

theorem cheaperMinimum (plans : List Job → Prop) (start : State) (key bound : Nat)
    (has : ∃ js final, plans js ∧ Plan cold start js final ∧ final.book key ≤ bound) :
    ∃ js final, plans js ∧ Plan hot start js final ∧ final.book key ≤ bound := by
  obtain ⟨js,final,ok,p,le⟩ := has
  refine ⟨js,greedy hot start js,ok,permitted _ _ _,?_⟩
  exact Nat.le_trans ((noReversal _ _).1 _) (Nat.le_trans ((earliest _ _ _ _ p).1 _) le)

#print axioms earliest
#print axioms dominates
#print axioms noReversal
#print axioms cheaperMinimum
end FixedOrder

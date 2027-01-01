import DirectFlat
/-!
One step at a time, consuming a grant and forgetting its timing record.
The theorem below identifies the completion time with the unbounded
functional model while requiring only the current arrays at runtime.
-/
namespace Direct
open OrderTransfer ServiceOrder ReadRank

structure Now where
  last : Nat
  finish : Nat
  table : Table
  mem : Flat

def project (v : Fabric) (x : Now) : Clock :=
  ⟨x.last,x.finish,view x.table,norm v x.mem⟩

def Valid (limit : Nat) (g : Grant) := ∀ z ∈ g.ops, Legal limit z
def ValidList (limit : Nat) (gs : List Grant) := ∀ g ∈ gs, Valid limit g

def tick (x : Now) (g : Grant) := max x.last (readMany x.table g.requires)

def fire (v : Fabric) (x : Now) (g : Grant) : Now :=
  let t := tick x g
  let u := runPacket v t x.mem (t+g.localTicks) g.ops
  let clocks := writeAll (writeMany x.table t g.issue) u.2 g.complete
  ⟨t,max x.finish u.2,clocks,u.1⟩

variable {o : Oracle} {c limit : Nat} {x : Now} {g : Grant}

theorem tick_eq (v : Fabric) (x : Now) (g : Grant) :
    tick x g = atTime asap (project v x) g := by
  simp only [tick,read_many,atTime,asap,Nat.add_zero,ServiceOrder.earliest,project]

theorem fire_eq (v : Fabric) (h : Good limit c o x.mem) (a : Valid limit g) :
    project v (fire v x g) =
      (issue (machine v) o c (project v x) g (atTime asap (project v x) g)).1 := by
  rw [← tick_eq]
  have e := packet_eq v (tick x g) (tick x g+g.localTicks) h a
  have u := congrArg Prod.fst e
  have d := congrArg Prod.snd e
  simp only [expose] at u d
  simp only [project,fire,issue,write_all,write_many,u,d]

theorem fire_good (v : Fabric) (h : Good limit c o x.mem) (a : Valid limit g) :
    Good limit c (walk o g.ops) (fire v x g).mem :=
  packet_good v _ _ h a

def run (v : Fabric) (x : Now) (gs : List Grant) := gs.foldl (fire v) x

theorem run_eq (v : Fabric) (h : Good limit c o x.mem) {gs : List Grant}
    (a : ValidList limit gs) :
    (run v x gs).finish = (ServiceOrder.wave (machine v) asap c o (project v x) gs).duration ∧
    Good limit c (carry o gs) (run v x gs).mem := by
  induction gs generalizing o x with
  | nil => exact ⟨rfl,h⟩
  | cons g gs ih =>
    obtain ⟨z,r⟩ := List.forall_mem_cons.mp a
    have e := ih (fire_good v h z) r
    rw [fire_eq v h z] at e
    exact e

def startWave (slots lanes stamps : Nat) (bits : Table) : Now :=
  ⟨0,0,zeros slots,⟨zeros lanes,zeros stamps,bits⟩⟩

theorem reboot (v : Fabric) (slots lanes stamps : Nat) (bits : Table) :
    project v (startWave slots lanes stamps bits) = blank := by
  simp only [project,startWave,norm,blank,zero,empty_table]
  rfl

/-- Each wave retains only its input validity. All resources were
    drained by the end time of the preceding wave. -/
def cost (v : Fabric) (slots lanes stamps : Nat) (bits : Table) : List (List Grant) → Nat
  | [] => 0
  | gs::ws =>
    let z := run v (startWave slots lanes stamps bits) gs
    z.finish + cost v slots lanes stamps z.mem.valid ws

theorem cost_eq (v : Fabric) (slots lanes stamps : Nat) {bits : Table}
    (h : Fits limit c o) (b : Bits o bits) {ws : List (List Grant)}
    (a : ∀ gs ∈ ws, ValidList limit gs) :
    cost v slots lanes stamps bits ws = ServiceOrder.time (machine v) asap c o ws := by
  induction ws generalizing o bits with
  | nil => rfl
  | cons gs ws ih =>
    obtain ⟨u,r⟩ := List.forall_mem_cons.mp a
    have e := run_eq v (x:=startWave slots lanes stamps bits) (c:=c) (o:=o) ⟨h,b⟩ u
    rw [reboot] at e
    simp only [cost,ServiceOrder.time,e.1,ih e.2.fits e.2.bits r]

theorem duration (v : Fabric) (slots lanes stamps init : Nat)
    (space : limit ≤ c) (ws : List (List Grant)) (a : ∀ gs ∈ ws, ValidList limit gs) :
    cost v slots lanes stamps (zeros init) ws = ServiceOrder.time (machine v) asap c initial ws := by
  apply cost_eq v _ _ _ (empty_fits space) _ a
  intro k
  rw [empty_table]
  rfl

#print axioms fire_eq
#print axioms run_eq
#print axioms duration
end Direct

import BudgetData
/-!
A competitor can choose its own distribution across SMs and its own issue
order. Blocks stay on their assigned SM. We use only the capacity of the
four integer pipes (or four issue ports) and the total streaming traffic.

The FlashInfer column for RMSNorm and RoPE is a replay result. The column
for SwiGLU is replaced by the witnessed exact streaming bound. All arithmetic
below is in ticks, before any conversion to ns or comparison with silicon.
-/
namespace Budget

def load (c : Code) (f : Path → Nat) : Nat :=
  let (x,y,n) := layout c
  f x + n*f y

def demand (c : Code) :=
  load c (if c == .swiglu then Path.grants else fun p => p.integer.sum)
def volume (c : Code) := load c (fun p => p.link.sum)
def share : Code → Nat
  | .rope => 2300 | .rms16 => 1084 | .rms8 => 758 | .swiglu => 988
def bytes : Code → Nat
  | .rope => 41472 | .rms16 => 32768 | .rms8 => 32768 | .swiglu => 24576

set_option maxRecDepth 10000
set_option maxHeartbeats 8000000

theorem paths (c : Code) : demand c = share c * 4 ∧ volume c = bytes c := by
  cases c <;> decide +kernel

/-- A list of 148 nonnegative block counts is a placement. A block consumes
    four times the stated share, across any distribution on the four lanes. -/
structure Resources (r : Row) (stop : Nat) where
  placed : List Nat
  count : placed.length = 148
  grid : placed.sum = r.blocks
  lanes : ∀ n ∈ placed, n * demand r.code ≤ stop * 4
  traffic : r.blocks * volume r.code * 2032 ≤ stop * 7672320

theorem sumLimit {l : List Nat} {n : Nat} (h : ∀ m ∈ l, m ≤ n) :
    l.sum ≤ l.length * n := by
  induction l with
  | nil => simp
  | cons x l ih =>
    have a := h x (by simp)
    have b := ih (by intro m hm; exact h m (by simp [hm]))
    rw [List.sum_cons,List.length_cons,Nat.succ_mul]
    omega

def waves (m : Nat) := (m+147)/148

theorem pigeon {r : Row} {stop : Nat} (h : Resources r stop) :
    ∃ k ∈ h.placed, waves r.blocks ≤ k := by
  by_cases e : waves r.blocks = 0
  · have live : h.placed ≠ [] := by
      intro z
      have c := h.count
      rw [z] at c
      contradiction
    obtain ⟨x,xs,hx⟩ := List.exists_cons_of_ne_nil live
    exact ⟨x,by rw [hx];simp,by rw [e];omega⟩
  apply Classical.byContradiction
  intro bad
  have l : ∀ k ∈ h.placed, k ≤ waves r.blocks-1 := by
    intro k hk
    apply Classical.byContradiction
    intro lt
    exact bad ⟨k,hk,by omega⟩
  have k := sumLimit l
  rw [h.grid,h.count] at k
  unfold waves at *
  omega

def lower (r : Row) :=
  max (waves r.blocks * share r.code)
    ((r.blocks*bytes r.code*2032+7672319)/7672320)

theorem bound {r : Row} {stop : Nat} (h : Resources r stop) :
    lower r ≤ stop := by
  obtain ⟨k,hk,b⟩ := pigeon h
  have p := h.lanes k hk
  have q := h.traffic
  rw [(paths r.code).1,← Nat.mul_assoc] at p
  rw [(paths r.code).2] at q
  have g := Nat.mul_le_mul_right (share r.code) b
  unfold lower
  omega

def target (r : Row) :=
  if r.code == .swiglu then Swi.floorTicks r.blocks else r.fifo

def closer (r : Row) : Bool := target r + 46 ≤ lower r

theorem size : book.length = 95 ∧ (book.filter fun r => r.code == .rope).length = 32 ∧
    (book.filter fun r => r.code == .swiglu).length = 31 := by decide +kernel
theorem before : (book.filter fun r => r.fifo < lower r).length = 81 := by decide +kernel
theorem after : book.all closer = true := by decide +kernel
theorem tight : (book.filter (fun r => target r + 46 == lower r)).map Row.blocks = [736] := by
  decide +kernel

theorem separation {r : Row} (inBook : r ∈ book) {stop : Nat} (h : Resources r stop) :
    target r + 46 ≤ stop := by
  have t := List.all_eq_true.mp after r inBook
  unfold closer at t
  exact Nat.le_trans (of_decide_eq_true t) (bound h)

#print axioms paths
#print axioms bound
#print axioms before
#print axioms after
#print axioms separation
end Budget
